// Agente Shingo de Lensys: análisis documental (prerreporte) de una empresa.
//
// La app sube los documentos a Storage (bucket privado `documentos_evaluacion`, carpeta
// `documentos/<empresaId>/`) y llama a esta función, que:
//   1. Lee cada documento (PDF, Word, PowerPoint, Excel, imágenes, texto), lo clasifica
//      contra la solicitud de información previa y extrae lo que contiene.
//   2. Con lo extraído arma, por pasos: checklist, hallazgos y resultados por rol, logros con
//      los lentes de madurez, recomendaciones para Gemba y la guía de la visita presencial.
//   3. Guarda el prerreporte en la tabla `prediagnosticos` y una copia para el asistente en
//      `documentos_evaluacion/preassessment/<empresaId>.json`.
//
// Reglas de diseño:
//   - El prerreporte NO tiene puntuaciones: la calificación oficial (1,000 puntos) la da el
//     consultor en la evaluación. Los esquemas no tienen campos de puntaje.
//   - Trazabilidad: el código numera la evidencia (E1, E2...) con documento y ubicación. La IA
//     solo puede citar esos ids; lo que no existe se descarta y lo que queda sin fuente se marca
//     como evidencia insuficiente.
//   - Una empresa a la vez: solo se leen los documentos de su carpeta y los que son de otra
//     organización se excluyen con un aviso.
//   - Las referencias Shingo viven en `_shared/conocimiento_shingo.ts`; no se vuelven a cargar.
//
// Secretos: ANTHROPIC_API_KEY. SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los
// inyecta Supabase.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { strFromU8, unzipSync } from "npm:fflate@0.8.2";
import * as XLSX from "npm:xlsx@0.18.5";
import { HUELLAS_REFERENCIA, LEIDO_REFERENCIA, VERSION_CONOCIMIENTO } from "../_shared/conocimiento_shingo.ts";
import type { DimId } from "../_shared/conocimiento_shingo.ts";
import {
  ESQUEMA_CHECKLIST, ESQUEMA_DOC, ESQUEMA_GEMBA, ESQUEMA_GUIA, ESQUEMA_HALLAZGOS, ESQUEMA_LOGROS, ESQUEMA_SISTEMAS, esquemaIndicadores, GRUPOS_INDICADORES,
  esquemaComportamientos, SISTEMA, TAREA_CHECKLIST, TAREA_GEMBA, TAREA_GUIA, TAREA_HALLAZGOS, TAREA_LOGROS,
  tareaComportamientos, tareaDoc, tareaIndicadores, tareaSistemas, VERSION_LECTURA,
} from "./agente.ts";
import { construirPrereporte, copiaParaAsistente, numerarHallazgos, textoEvidencia, unirLecturas } from "./prerreporte.ts";
import type { Any, Lectura } from "./prerreporte.ts";

const MODELO = "claude-haiku-5-5";
// Bucket privado: los documentos de la empresa son confidenciales.
const BUCKET = "documentos_evaluacion";
const MAX_IMAGENES = 15; // por documento
const MAX_BYTES_IMAGEN = 3_500_000;
const MAX_BYTES_PDF = 15_000_000;
const MAX_CARACTERES_TEXTO = 300_000; // por documento

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const anthropic = new Anthropic();
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

/**
 * Descarga la versión actual de un archivo. Con `download()` Storage puede
 * devolver por un momento la copia anterior de un archivo recién reemplazado;
 * el parámetro distinto en cada lectura lo evita.
 */
async function descargar(ruta: string): Promise<{ data: Blob | null; error: Error | null }> {
  const clave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const url = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/authenticated/${BUCKET}/` +
    `${ruta.split("/").map(encodeURIComponent).join("/")}?v=${crypto.randomUUID()}`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${clave}`, apikey: clave } });
  if (!r.ok) {
    await r.body?.cancel();
    return { data: null, error: new Error(`Storage respondió ${r.status}`) };
  }
  return { data: await r.blob(), error: null };
}

// ================================================================ lectura de documentos
type Bloque =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
  | { type: "document"; source: { type: "base64"; media_type: "application/pdf"; data: string }; title?: string };

function b64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const decodificarXml = (t: string) =>
  t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Color de relleno de celda → marca de semáforo. */
function semaforo(hex: string): string {
  const h = hex.replace("#", "").toUpperCase();
  if (h.length !== 6 || h === "AUTO" || h === "FFFFFF") return "";
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (g > 150 && r < 200 && b < 150 && g > r) return "[VERDE]";
  if (r > 200 && g > 180 && b < 120) return "[AMARILLO]";
  if (r > 180 && g < 120 && b < 120) return "[ROJO]";
  return "";
}

/** Texto de un document.xml de Word, con tablas en filas "a | b | c" y semáforos. */
function textoDocx(xml: string): string {
  const out: string[] = [];
  let celda = "", fila: string[] = [], enCelda = false, linea = "", color = "";
  const re = /<w:pStyle [^>]*w:val="([^"]+)"|<w:tc>|<w:tc |<\/w:tc>|<w:tr[ >]|<\/w:tr>|<w:shd [^>]*w:fill="([0-9A-Fa-f]{6}|auto)"[^>]*\/>|<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<\/w:p>|<w:tab\/>|<w:br\/>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const t = m[0];
    // Los títulos se marcan para que la IA pueda citar la sección.
    if (m[1]) { if (!enCelda && /^(heading|t[ií]?tulo|title)/i.test(m[1])) linea = "## " + linea; }
    else if (t.startsWith("<w:tc")) { enCelda = true; celda = ""; color = ""; }
    else if (t === "</w:tc>") { fila.push((color ? color + " " : "") + celda.trim()); enCelda = false; }
    else if (t.startsWith("<w:tr")) fila = [];
    else if (t === "</w:tr>") out.push(fila.join(" | "));
    else if (t.startsWith("<w:shd")) { if (enCelda && m[2]) color = semaforo(m[2]) || color; }
    else if (m[3] !== undefined) { if (enCelda) celda += decodificarXml(m[3]); else linea += decodificarXml(m[3]); }
    else if (t === "</w:p>") { if (enCelda) celda += " "; else { if (linea.replace("##", "").trim()) out.push(linea.trim()); linea = ""; } }
    else if (t === "<w:tab/>" || t === "<w:br/>") { if (enCelda) celda += " "; else linea += " "; }
  }
  return out.join("\n");
}

function textoPptx(archivos: Record<string, Uint8Array>): string {
  return Object.keys(archivos)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => +a.match(/\d+/)![0] - +b.match(/\d+/)![0])
    .map((k, i) => {
      const xml = strFromU8(archivos[k]);
      const textos = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((x) => decodificarXml(x[1]));
      return `--- Diapositiva ${i + 1} ---\n${textos.join(" ")}`;
    })
    .join("\n");
}

function textoXlsx(bytes: Uint8Array): string {
  const wb = XLSX.read(bytes, { type: "array" });
  return wb.SheetNames.map((n: string) => {
    const csv = XLSX.utils.sheet_to_csv(wb.Sheets[n], { blankrows: false });
    return `--- Hoja: ${n} ---\n${csv.slice(0, 40_000)}`;
  }).join("\n");
}

const MIME_IMAGEN: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };

/** Un documento leído: su contenido (texto o PDF) y sus imágenes. */
interface Documento { nombre: string; contenido: Bloque[]; imagenes: Bloque[]; leido: string }

const esImagen = (nombre: string) => !!MIME_IMAGEN[nombre.split(".").pop()!.toLowerCase()];

/** Un archivo de la carpeta de la empresa; `version` cambia si se reemplaza. */
interface Archivo { nombre: string; version: string }

async function listarDocumentos(empresaId: string): Promise<Archivo[]> {
  const { data, error } = await supabase.storage.from(BUCKET).list(`documentos/${empresaId}`, { limit: 100 });
  if (error) throw new Error("No pude listar los documentos: " + error.message);
  return (data ?? []).filter((f: Any) => f.name && !f.name.startsWith("."))
    .map((f: Any) => ({ nombre: f.name, version: `${f.metadata?.eTag ?? f.updated_at}|${f.metadata?.size ?? ""}` }))
    .sort((a: Archivo, b: Archivo) => (a.nombre < b.nombre ? -1 : 1));
}

/** Descarga y lee un documento. Devuelve null si no se puede usar. */
async function leerDocumento(empresaId: string, nombre: string): Promise<Documento> {
  const ext = nombre.split(".").pop()!.toLowerCase();
  const { data: blob, error } = await descargar(`documentos/${empresaId}/${nombre}`);
  if (error || !blob) return { nombre, contenido: [], imagenes: [], leido: "no se pudo descargar" };
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const huella = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((x) => x.toString(16).padStart(2, "0")).join("");
  if (HUELLAS_REFERENCIA.has(huella)) return { nombre, contenido: [], imagenes: [], leido: LEIDO_REFERENCIA };
  const imagen = (ext2: string, b: Uint8Array): Bloque[] => {
    const mime = MIME_IMAGEN[ext2];
    if (!mime || b.length > MAX_BYTES_IMAGEN || b.length < 3000) return [];
    return [
      { type: "text", text: `Imagen (gráfica o figura) de ${nombre}:` },
      { type: "image", source: { type: "base64", media_type: mime, data: b64(b) } },
    ];
  };
  try {
    if (ext === "pdf") {
      if (bytes.length > MAX_BYTES_PDF) return { nombre, contenido: [], imagenes: [], leido: "no se leyó: el PDF pesa más de 15 MB, divídelo en partes" };
      return { nombre, imagenes: [], leido: "PDF completo", contenido: [
        { type: "document", title: nombre, source: { type: "base64", media_type: "application/pdf", data: b64(bytes) } },
      ] };
    }
    if (MIME_IMAGEN[ext]) {
      const img = imagen(ext, bytes);
      return { nombre, contenido: [], imagenes: img, leido: img.length ? "imagen" : "imagen omitida (tamaño)" };
    }
    let texto = "";
    const imagenes: Bloque[] = [];
    if (ext === "docx" || ext === "pptx" || ext === "xlsx") {
      const zip = unzipSync(bytes);
      if (ext === "docx" && zip["word/document.xml"]) texto = textoDocx(strFromU8(zip["word/document.xml"]));
      if (ext === "pptx") texto = textoPptx(zip);
      if (ext === "xlsx") texto = textoXlsx(bytes);
      // Las gráficas suelen venir como imágenes dentro del archivo.
      for (const [ruta, contenido] of Object.entries(zip) as [string, Uint8Array][]) {
        const m = ruta.match(/\/media\/[^/]+\.(png|jpe?g|gif|webp)$/i);
        if (m && imagenes.length < MAX_IMAGENES * 2) imagenes.push(...imagen(m[1].toLowerCase(), contenido));
      }
    } else if (["txt", "csv", "md", "json"].includes(ext)) {
      texto = new TextDecoder().decode(bytes);
    } else {
      return { nombre, contenido: [], imagenes: [], leido: `formato .${ext} no soportado` };
    }
    const recorte = texto.slice(0, MAX_CARACTERES_TEXTO);
    return {
      nombre, imagenes,
      contenido: [{ type: "text", text: `===== DOCUMENTO: ${nombre} =====\n${recorte}` }],
      leido: `texto${recorte.length < texto.length ? " (recortado)" : ""}${imagenes.length ? ` + ${imagenes.length / 2} imágenes` : ""}`,
    };
  } catch (err) {
    return { nombre, contenido: [], imagenes: [], leido: "error al leer: " + (err as Error).message };
  }
}

// ================================================================ llamadas a Claude
async function extraer(contenido: Bloque[], tarea: string, esquema: Record<string, unknown>) {
  const stream = anthropic.messages.stream({
    model: MODELO,
    max_tokens: 64000,
    output_config: { effort: "medium", format: { type: "json_schema", schema: esquema } },
    // La base de conocimiento es igual en todas las llamadas: se reutiliza de la caché.
    system: [{ type: "text", text: SISTEMA, cache_control: { type: "ephemeral" } }],
    // deno-lint-ignore no-explicit-any
    messages: [{ role: "user", content: [...contenido, { type: "text", text: tarea }] as any }],
  });
  const resp = await stream.finalMessage();
  if (resp.stop_reason === "refusal") throw new Error("La IA no pudo procesar este contenido.");
  if (resp.stop_reason === "max_tokens") throw new Error("respuesta incompleta");
  const texto = resp.content.flatMap((b: { type: string; text?: string }) => (b.type === "text" ? [b.text ?? ""] : [])).join("");
  return JSON.parse(texto);
}

// ================================================================ proceso por pasos
// Supabase corta una función que trabaja demasiado tiempo. Por eso la app
// pide el análisis en pasos cortos: cada llamada hace una sola parte y la
// guarda en Storage. Si algo se interrumpe, se continúa desde donde quedó.
//
// Lo leído de cada documento se guarda aparte (`lecturas/`): al agregar documentos solo se
// leen los nuevos y la síntesis se rehace con todos.
type TipoPaso = "doc" | "sis" | "ind" | "comp" | "checklist" | "hallazgos" | "logros" | "gemba" | "guia" | "consolidar";
interface Paso {
  k: number; tipo: TipoPaso; etiqueta: string;
  /** true = no depende de otros pasos de lectura y se puede correr al mismo tiempo. */
  paralelo: boolean;
  doc?: string; dim?: DimId;
  /** Grupo de categorías de indicadores (pasos "ind"). */
  grupo?: number;
  /** Archivo de `lecturas/` donde queda lo leído de esta versión del documento. */
  lectura?: string;
}
interface Plan { version: string; huella: string; pasos: Paso[] }
const VERSION_PLAN = `${VERSION_LECTURA}|${VERSION_CONOCIMIENTO}`;

const carpetaTrabajo = (empresaId: string) => `trabajo/${empresaId}`;
const carpetaLecturas = (empresaId: string) => `lecturas/${empresaId}`;
const rutaPaso = (empresaId: string, k: number) => `${carpetaTrabajo(empresaId)}/p${k}.json`;

async function guardarJson(ruta: string, dato: unknown) {
  const { error } = await supabase.storage.from(BUCKET).upload(ruta, new TextEncoder().encode(JSON.stringify(dato)),
    { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw new Error("No pude guardar el avance: " + error.message);
}
async function leerJson(ruta: string): Promise<Any | null> {
  const { data, error } = await descargar(ruta);
  if (error || !data) return null;
  return JSON.parse(await data.text());
}
async function listar(carpeta: string): Promise<string[]> {
  const { data } = await supabase.storage.from(BUCKET).list(carpeta, { limit: 1000 });
  return (data ?? []).map((f: { name: string }) => f.name);
}
async function borrar(carpeta: string, nombres: string[]) {
  if (nombres.length) await supabase.storage.from(BUCKET).remove(nombres.map((n) => `${carpeta}/${n}`));
}
async function pasosHechos(empresaId: string): Promise<number[]> {
  return (await listar(carpetaTrabajo(empresaId))).map((n) => n.match(/^p(\d+)\.json$/)?.[1]).filter(Boolean).map(Number);
}
async function leerPlan(empresaId: string): Promise<Plan | null> {
  const plan = await leerJson(`${carpetaTrabajo(empresaId)}/plan.json`);
  // Un plan de una versión anterior (o una lista, como se guardaba antes) ya no sirve.
  return plan?.version === VERSION_PLAN ? plan : null;
}
const estadoTabla = (empresaId: string, estado: string, extra: Record<string, unknown> = {}) =>
  supabase.from("prediagnosticos").upsert({ empresa_id: empresaId, estado, actualizado: new Date().toISOString(), ...extra });

async function hash(texto: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Nombre de la empresa del diagnóstico según la base de datos (no lo que mande la app). */
async function nombreEmpresa(empresaId: string): Promise<string> {
  const { data, error } = await supabase.from("empresas").select("nombre").eq("id", empresaId).maybeSingle();
  if (error) throw new Error("No pude leer la empresa: " + error.message);
  if (!data) throw new Error("La empresa del diagnóstico no existe.");
  return `${data.nombre}`;
}

async function iniciar(empresaId: string, reiniciar: boolean) {
  const empresa = await nombreEmpresa(empresaId);
  const docs = await listarDocumentos(empresaId);
  if (docs.length === 0) throw new Error("No hay documentos en la evaluación.");
  const huella = await hash(JSON.stringify([empresa, docs]));
  let plan = await leerPlan(empresaId);
  let hechos = plan ? await pasosHechos(empresaId) : [];
  const terminado = !!plan && hechos.length >= plan.pasos.length;
  // Se rehace si lo piden, si cambiaron los documentos o si no hay un plan vigente.
  if (reiniciar || !plan || plan.huella !== huella) {
    const pasos: Paso[] = [];
    const agrega = (p: Omit<Paso, "k">) => pasos.push({ k: pasos.length, ...p });
    for (const d of docs) {
      const id = await hash(JSON.stringify([VERSION_PLAN, empresa, d]));
      const base = { doc: d.nombre, paralelo: true };
      agrega({ ...base, tipo: "doc", etiqueta: `Clasificando ${d.nombre}`, lectura: `${id}-doc.json` });
      agrega({ ...base, tipo: "sis", etiqueta: `Sistemas de ${d.nombre}`, lectura: `${id}-sistemas.json` });
      GRUPOS_INDICADORES.forEach((_, grupo) =>
        agrega({ ...base, tipo: "ind", grupo, etiqueta: `Indicadores de ${d.nombre}`, lectura: `${id}-ind${grupo}.json` }));
      if (!esImagen(d.nombre)) {
        for (const dim of ["D1", "D2", "D3"] as DimId[]) {
          agrega({ ...base, tipo: "comp", dim, etiqueta: `Comportamientos ${dim} de ${d.nombre}`, lectura: `${id}-comp${dim}.json` });
        }
      }
    }
    agrega({ tipo: "checklist", paralelo: false, etiqueta: "Revisando la solicitud de información" });
    agrega({ tipo: "hallazgos", paralelo: false, etiqueta: "Preparando hallazgos y resultados por rol" });
    agrega({ tipo: "logros", paralelo: false, etiqueta: "Revisando logros con los lentes de madurez" });
    agrega({ tipo: "gemba", paralelo: false, etiqueta: "Preparando recomendaciones para Gemba" });
    agrega({ tipo: "guia", paralelo: false, etiqueta: "Preparando la guía de la visita presencial" });
    agrega({ tipo: "consolidar", paralelo: false, etiqueta: "Armando el prerreporte" });

    await borrar(carpetaTrabajo(empresaId), await listar(carpetaTrabajo(empresaId)));
    // Las lecturas de documentos que ya no están (o cambiaron) no se conservan.
    const vigentes = new Set(pasos.map((p) => p.lectura));
    await borrar(carpetaLecturas(empresaId), (await listar(carpetaLecturas(empresaId))).filter((n) => !vigentes.has(n)));
    plan = { version: VERSION_PLAN, huella, pasos };
    await guardarJson(`${carpetaTrabajo(empresaId)}/plan.json`, plan);
    hechos = [];
  } else if (terminado) {
    // Nada nuevo que analizar: el prerreporte guardado sigue vigente.
    await estadoTabla(empresaId, "listo", { progreso: "Prerreporte listo", error: null });
    return { plan: plan.pasos, hechos };
  }
  await estadoTabla(empresaId, "analizando", { progreso: `Paso ${hechos.length} de ${plan.pasos.length}`, error: null });
  return { plan: plan.pasos, hechos };
}

/** Junta las lecturas de cada documento, en el orden del plan. */
async function reunir(empresaId: string, empresa: string, plan: Plan) {
  const pasos = plan.pasos.filter((p) => p.lectura);
  const partes = await Promise.all(pasos.map((p) => leerJson(rutaPaso(empresaId, p.k))));
  const lecturas = new Map<string, Lectura>();
  pasos.forEach((p, i) => {
    const l = lecturas.get(p.doc!) ?? { documento: p.doc!, leido: "", avisos: [], comps: [] };
    lecturas.set(p.doc!, l);
    const x = partes[i];
    if (!x) return;
    if (x.leido) l.leido = x.leido;
    if (x.aviso) l.avisos.push(x.aviso);
    if (!x.r) return;
    if (p.tipo === "doc") l.doc = x.r;
    else if (p.tipo === "sis") l.sis = { ...x.r, indicadores: l.sis?.indicadores ?? [] };
    else if (p.tipo === "ind") {
      l.sis ??= { sistemas: [], cultura: "", encuesta: [], indicadores: [] };
      l.sis.indicadores.push(...(x.r.indicadores ?? []));
    }
    else l.comps.push(...(x.r.comportamientos_declarados ?? []));
  });
  return unirLecturas(empresa, [...lecturas.values()]);
}

/** Lee una parte de un documento, o reutiliza lo leído si el documento no cambió. */
async function pasoLectura(empresaId: string, empresa: string, paso: Paso) {
  const guardada = `${carpetaLecturas(empresaId)}/${paso.lectura}`;
  const previa = await leerJson(guardada);
  if (previa) return previa;
  const d = await leerDocumento(empresaId, paso.doc!);
  const todo = [...d.contenido, ...d.imagenes];
  let r: Any = null, aviso: string | null = null;
  try {
    if (paso.tipo === "doc" && todo.length) r = await extraer(todo, tareaDoc(empresa), ESQUEMA_DOC);
    if (paso.tipo === "sis" && todo.length) r = await extraer(todo, tareaSistemas(empresa), ESQUEMA_SISTEMAS);
    if (paso.tipo === "ind" && todo.length) {
      r = await extraer(todo, tareaIndicadores(empresa, paso.grupo!), esquemaIndicadores(paso.grupo!));
    }
    if (paso.tipo === "comp" && d.contenido.length) {
      r = await extraer(d.contenido, tareaComportamientos(paso.dim!), esquemaComportamientos(paso.dim!));
    }
  } catch (e) {
    console.error(paso.tipo, paso.dim ?? "", e);
    const parte = { doc: "la clasificación", sis: "los sistemas", ind: "los indicadores", comp: `los comportamientos de ${paso.dim}` }[paso.tipo as "doc"];
    aviso = `no se pudo leer ${parte} (${(e as Error).message})`;
  }
  const lectura = { r, aviso, leido: d.leido };
  // Un error puede ser pasajero: solo se guarda para reutilizar lo que se leyó bien.
  if (r) await guardarJson(guardada, lectura);
  return lectura;
}

/** Ejecuta un paso del plan y guarda su resultado. */
async function ejecutarPaso(empresaId: string, k: number) {
  const plan = await leerPlan(empresaId);
  if (!plan) throw new Error("No hay un análisis iniciado.");
  const paso = plan.pasos[k];
  if (!paso) throw new Error("Paso inexistente.");
  const empresa = await nombreEmpresa(empresaId);

  if (paso.lectura) {
    await guardarJson(rutaPaso(empresaId, k), await pasoLectura(empresaId, empresa, paso));
  } else {
    const hechos = await pasosHechos(empresaId);
    const faltan = plan.pasos.filter((p) => p.k < k && !hechos.includes(p.k));
    if (faltan.length) throw new Error(`Faltan pasos anteriores (${faltan.map((p) => p.k).join(", ")}).`);
    const u = await reunir(empresaId, empresa, plan);
    if (!u.documentos.some((d) => d.usado)) {
      throw new Error(`Ningún documento se pudo usar. ${u.avisos.join(" ")}`);
    }
    const deTipo = (tipo: TipoPaso) => leerJson(rutaPaso(empresaId, plan.pasos.find((p) => p.tipo === tipo)!.k));
    const bloque = (titulo: string, dato: unknown): Bloque => ({ type: "text", text: `${titulo}:\n${JSON.stringify(dato)}` });
    const evidencia: Bloque = { type: "text", text: textoEvidencia(u) };
    let r: Any;
    if (paso.tipo === "checklist") r = await extraer([evidencia], TAREA_CHECKLIST, ESQUEMA_CHECKLIST);
    else if (paso.tipo === "hallazgos") r = numerarHallazgos(await extraer([evidencia], TAREA_HALLAZGOS, ESQUEMA_HALLAZGOS));
    else if (paso.tipo === "logros") r = await extraer([evidencia], TAREA_LOGROS, ESQUEMA_LOGROS);
    else if (paso.tipo === "gemba") {
      const a = await deTipo("hallazgos");
      r = await extraer([evidencia, bloque("HALLAZGOS", a?.hallazgos)], TAREA_GEMBA, ESQUEMA_GEMBA);
    } else if (paso.tipo === "guia") {
      const [a, g] = await Promise.all([deTipo("hallazgos"), deTipo("gemba")]);
      r = await extraer([evidencia, bloque("HALLAZGOS", a?.hallazgos), bloque("RECOMENDACIONES", g?.recomendaciones)], TAREA_GUIA, ESQUEMA_GUIA);
    } else {
      const [checklist, analisis, logros, gemba, guia] = await Promise.all([
        deTipo("checklist"), deTipo("hallazgos"), deTipo("logros"), deTipo("gemba"), deTipo("guia")]);
      const pre = construirPrereporte(empresaId, u, { checklist, analisis, logros, gemba, guia });
      await conservarAnterior(empresaId);
      await guardarJson(`preassessment/${empresaId}.json`, copiaParaAsistente(pre, u.hechos));
      const { error } = await estadoTabla(empresaId, "listo",
        { progreso: "Prerreporte listo", resultado: pre, error: null, documentos: pre.documentos });
      if (error) throw new Error("No pude guardar el prerreporte: " + error.message);
      await guardarJson(rutaPaso(empresaId, k), { ok: true });
      return { listo: true };
    }
    await guardarJson(rutaPaso(empresaId, k), r);
  }
  const hechos = await pasosHechos(empresaId);
  await estadoTabla(empresaId, "analizando", { progreso: `${paso.etiqueta} (${hechos.length} de ${plan.pasos.length})` });
  return { listo: false, hechos: hechos.length, total: plan.pasos.length };
}

/** Antes de reemplazar un prerreporte se guarda el anterior en `historial/`. */
async function conservarAnterior(empresaId: string) {
  const { data, error } = await supabase.from("prediagnosticos").select("resultado").eq("empresa_id", empresaId).maybeSingle();
  if (error) throw new Error("No pude leer el prerreporte anterior: " + error.message);
  if (!data?.resultado) return;
  const fecha = `${data.resultado.generado ?? new Date().toISOString()}`.replace(/[^0-9T-]/g, "-");
  await guardarJson(`historial/${empresaId}/${fecha}.json`, data.resultado);
  // La copia del asistente tiene datos que la tabla no guarda.
  const copia = await leerJson(`preassessment/${empresaId}.json`);
  if (copia) await guardarJson(`historial/${empresaId}/${fecha}-asistente.json`, copia);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  let p: { empresaId?: string; accion?: string; paso?: number; reiniciar?: boolean };
  try {
    p = await req.json();
  } catch {
    return json({ error: "Cuerpo inválido" }, 400);
  }
  // El id forma parte de las rutas de Storage: no puede apuntar a otra carpeta.
  if (!p.empresaId || !/^[\w-]+$/.test(p.empresaId)) return json({ error: "Falta empresaId" }, 400);
  try {
    if (p.accion === "paso") {
      if (typeof p.paso !== "number") return json({ error: "Falta el número de paso" }, 400);
      return json(await ejecutarPaso(p.empresaId, p.paso));
    }
    // accion "iniciar" (por defecto)
    return json(await iniciar(p.empresaId, p.reiniciar === true));
  } catch (e) {
    console.error(e);
    const mensaje = (e as Error).message ?? String(e);
    await estadoTabla(p.empresaId, "error", { progreso: "Error", error: mensaje });
    return json({ error: mensaje }, 500);
  }
});
