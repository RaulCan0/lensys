// Arma el prerreporte con lo que la IA extrajo. Solo código, sin IA ni acceso a datos:
// une los documentos, numera la evidencia y comprueba cada cita.
//
// Aquí se garantiza que el resultado no tenga puntuaciones, que cada afirmación diga de qué
// documento sale y que no entre información de otra organización.
import {
  AMBIGUEDADES, BENCHMARKS, CATEGORIAS_RESULTADO, CATEGORIAS_SISTEMA, DIMENSIONES, LEIDO_REFERENCIA, LENTES, PRINCIPIOS, REQUISITOS, ROLES,
  VERSION_CONOCIMIENTO,
} from "../_shared/conocimiento_shingo.ts";
import type { DimId, Rol } from "../_shared/conocimiento_shingo.ts";

// deno-lint-ignore no-explicit-any
export type Any = any;

/** Lo que se leyó de un documento (los pasos doc, sis y comp juntos). */
export interface Lectura { documento: string; leido: string; avisos: string[]; doc?: Any; sis?: Any; comps: Any[] }
export interface Evidencia { id: string; documento: string; ubicacion: string; tipo: string; texto: string }
export interface Unido {
  perfil: Any; sedes: Any[]; poblacion: Any[]; sistemas: Any[]; indicadores: Any[]; encuesta: Any[]; cultura: string;
  evidencias: Evidencia[]; comportamientos: Any[]; documentos: Any[]; avisos: string[]; hechos: string[];
}

export const AVISO =
  "Prerreporte preliminar basado solo en documentos. No es la evaluación oficial Shingo, no asigna puntuaciones y no determina si la organización está lista para el reconocimiento. Todo debe validarse en la visita presencial.";

export const norm = (t = "") => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
/** Clave para reconocer el mismo sistema aunque cada documento lo escriba distinto. */
export const claveSistema = (nombre: string) =>
  norm(nombre).replace(/…/g, "...").replace(/\(.*?\)/g, " ").replace(/^(sub)?sistemas? (de |del )?(gestion (de |del )?)?/, "")
    .replace(/[^a-z0-9ñ. ]/g, " ").split(/\s+/).filter(Boolean).map((p) => p.replace(/s$/, "")).join(" ") || norm(nombre);
const mismoSistema = (a: string, b: string) => {
  const x = claveSistema(a), y = claveSistema(b);
  // Un nombre cortado en una imagen ("Sistema de Gestión de Calid...").
  const cortado = (c: string, n: string) => /\.{3}$/.test(c) && c.length > 7 && n.startsWith(c.replace(/\.+$/, ""));
  return x === y || cortado(x, y) || cortado(y, x);
};
const junta = (...t: (string | undefined)[]) => t.map((x) => (x ?? "").trim()).filter(Boolean).join(". ");
const guion = (x: string) => (x === "-" || !x ? null : x);
const dosCifras = (n: number) => String(n).padStart(2, "0");

/** Dimensión de una categoría de sistema (págs. 46–49 de las Guidelines). */
const dimensionDeSistema = (categoria: string): DimId => {
  const i = CATEGORIAS_SISTEMA.indexOf(categoria);
  return i < 6 ? "D1" : i < 11 ? "D2" : "D3";
};

// ================================================================ unir documentos
export function unirLecturas(empresaNombre: string, lecturas: Lectura[]): Unido {
  const u: Unido = {
    perfil: { nombre: empresaNombre, sector: "", descripcion: "", colaboradores_total: 0, proposito_y_principios: "" },
    sedes: [], poblacion: [], sistemas: [], indicadores: [], encuesta: [], cultura: "", evidencias: [], comportamientos: [],
    documentos: [], avisos: [], hechos: [],
  };
  const parrafo = (a: string, b?: string) => (b?.trim() ? (a ? a + "\n" : "") + b.trim() : a);

  for (const l of lecturas) {
    for (const a of l.avisos) u.avisos.push(`${l.documento}: ${a}`);
    const org = l.doc?.organizacion;
    const deOtra = org?.relacion === "otra";
    u.documentos.push({
      nombre: l.documento, leido: l.leido, tipo: l.doc?.tipo_documento ?? "", resumen: l.doc?.resumen ?? "",
      claves: deOtra ? [] : [...new Set((l.doc?.requisitos ?? []).map((r: Any) => r.clave))],
      pertenece: org?.relacion ?? "no identificada", organizacion: org?.nombre ?? "", usado: !deOtra && !!(l.doc || l.sis),
    });
    if (!l.doc && !l.sis) {
      if (!l.avisos.length && l.leido !== LEIDO_REFERENCIA) u.avisos.push(`${l.documento}: no se analizó (${l.leido}).`);
      continue;
    }
    if (deOtra) {
      u.avisos.push(`${l.documento}: se excluyó porque parece de otra organización${org.nombre ? ` (${org.nombre})` : ""}. ${org.motivo ?? ""}`.trim());
      continue;
    }
    if (org?.relacion === "no identificada") u.avisos.push(`${l.documento}: no se pudo confirmar que sea de la empresa. Verifícalo.`);
    const evidencia = (tipo: string, texto: string, ubicacion?: string): string => {
      const id = `E${u.evidencias.length + 1}`;
      u.evidencias.push({ id, documento: l.documento, ubicacion: (ubicacion ?? "").trim(), tipo, texto });
      return id;
    };

    const d = l.doc ?? {};
    const e = d.empresa ?? {};
    if (!u.perfil.sector) u.perfil.sector = e.sector ?? "";
    if ((e.descripcion ?? "").length > u.perfil.descripcion.length) u.perfil.descripcion = e.descripcion;
    u.perfil.colaboradores_total = Math.max(u.perfil.colaboradores_total, e.colaboradores_total ?? 0);
    u.perfil.proposito_y_principios = parrafo(u.perfil.proposito_y_principios, e.proposito_y_principios);
    if ((d.sedes ?? []).length > u.sedes.length) u.sedes = d.sedes;
    if ((d.poblacion ?? []).length > u.poblacion.length) u.poblacion = d.poblacion;
    for (const r of d.requisitos ?? []) {
      evidencia("requisito", `${r.clave} (${r.cobertura}): ${junta(r.contiene, r.falta && `Falta: ${r.falta}`)}`, r.ubicacion);
    }
    for (const x of d.logros ?? []) {
      evidencia("logro", `${x.categoria}: ${junta(x.logro, x.resultado, x.periodo && `Periodo: ${x.periodo}`)}`, x.ubicacion);
    }
    for (const h of d.hechos ?? []) {
      const quien = junta(h.rol === "general" ? "" : h.rol, h.sistema);
      evidencia(h.tipo, `${h.hecho}${quien ? ` (${quien})` : ""}`, h.ubicacion);
      u.hechos.push(`[${l.documento}] ${h.hecho}`);
    }

    for (const x of l.sis?.sistemas ?? []) {
      const kpis = (x.kpi ?? []).map((i: Any) => i.nombre).join(", "), kbis = (x.kbi ?? []).map((i: Any) => i.nombre).join(", ");
      const id = evidencia("sistema", `Sistema ${x.nombre} [${x.categoria}]: ${junta(x.descripcion, x.proposito && `Propósito: ${x.proposito}`,
        x.funcionamiento, x.comportamientos_esperados && `Comportamientos: ${x.comportamientos_esperados}`, x.mejora && `Mejora: ${x.mejora}`,
        `KPI: ${kpis || "no declarados"}`, `KBI: ${kbis || "no declarados"}`, x.falta && `Falta: ${x.falta}`)}`, x.ubicacion);
      const previo = u.sistemas.find((y) => mismoSistema(y.nombre, x.nombre));
      if (!previo) {
        u.sistemas.push({ ...x, kpi: [...(x.kpi ?? [])], kbi: [...(x.kbi ?? [])], dimension: dimensionDeSistema(x.categoria), fuentes: [id] });
        continue;
      }
      // Mismo sistema en otro documento: se completa lo que faltaba, sin borrar.
      if (/(\.{3}|…)$/.test(previo.nombre.trim())) previo.nombre = x.nombre;
      for (const c of ["descripcion", "proposito", "responsable", "alcance", "funcionamiento", "comportamientos_esperados", "mejora"]) {
        if (!previo[c]?.trim()) previo[c] = x[c] ?? "";
      }
      for (const c of ["kpi", "kbi"]) {
        for (const i of x[c] ?? []) if (!previo[c].some((y: Any) => norm(y.nombre) === norm(i.nombre))) previo[c].push(i);
      }
      previo.fuentes.push(id);
    }
    for (const x of l.sis?.indicadores ?? []) {
      const serie: Any[] = x.serie ?? [];
      const datos = serie.map((p) => `${p.periodo}: ${p.valor}${p.meta == null ? "" : ` (meta ${p.meta})`}`).join("; ");
      const id = evidencia("indicador", `${x.tipo} ${x.indicador} [${x.categoria}, ${x.alcance}]: ${junta(x.descripcion, x.lectura,
        x.unidad && `Unidad: ${x.unidad}`, x.meta && `Meta: ${x.meta}`, datos && `Datos: ${datos}`)}`, x.ubicacion);
      const previo = u.indicadores.find((y) => norm(y.indicador) === norm(x.indicador) && y.alcance === x.alcance && y.categoria === x.categoria);
      if (!previo) { u.indicadores.push({ ...x, serie, fuentes: [id] }); continue; }
      if (serie.length > previo.serie.length) previo.serie = serie;
      for (const c of ["descripcion", "sistema", "unidad", "sentido", "meta", "lectura"]) if (!previo[c]) previo[c] = x[c];
      previo.fuentes.push(id);
    }
    if (l.sis?.cultura?.trim()) {
      evidencia("cultura", l.sis.cultura);
      u.cultura = parrafo(u.cultura, l.sis.cultura);
    }
    for (const q of l.sis?.encuesta ?? []) {
      if (!u.encuesta.some((y) => norm(y.pregunta) === norm(q.pregunta) && y.anio === q.anio)) u.encuesta.push(q);
    }
    for (const c of l.comps) u.comportamientos.push({ ...c, documento: l.documento });
  }
  return u;
}

/** Evidencia numerada, tal como la lee la IA en los pasos de síntesis. */
export function textoEvidencia(u: Unido): string {
  const conteo: Record<string, Record<string, number>> = {};
  for (const c of u.comportamientos) {
    const k = `${BENCHMARKS[c.benchmark_id - 1]?.[1]} · ${c.rol}`;
    conteo[k] ??= {};
    conteo[k][c.autoevaluacion] = (conteo[k][c.autoevaluacion] ?? 0) + 1;
  }
  return `EMPRESA DEL DIAGNÓSTICO: ${u.perfil.nombre}
PERFIL: ${JSON.stringify({ ...u.perfil, sedes: u.sedes, poblacion: u.poblacion })}
DOCUMENTOS: ${u.documentos.filter((d) => d.usado).map((d) => `${d.nombre} (${d.tipo || "sin clasificar"}${d.pertenece === "relacionada" ? ", de un tercero relacionado" : ""})`).join("; ")}
COMPORTAMIENTOS DECLARADOS (autoevaluación de la empresa, no es calificación): ${JSON.stringify(conteo)}
EVIDENCIA (id [documento · ubicación] tipo: texto):
${u.evidencias.map((e) => `${e.id} [${e.documento}${e.ubicacion ? ` · ${e.ubicacion}` : ""}] ${e.tipo}: ${e.texto}`).join("\n")}`;
}

/** Numera los hallazgos (H01...) para que las citas de los pasos siguientes sean estables. */
export const numerarHallazgos = (analisis: Any): Any => ({
  ...analisis, hallazgos: (analisis.hallazgos ?? []).map((h: Any, i: number) => ({ ...h, id: `H${dosCifras(i + 1)}` })),
});

// ================================================================ resultado final
export interface Partes { checklist?: Any; analisis?: Any; logros?: Any; gemba?: Any; guia?: Any }

export function construirPrereporte(empresaId: string, u: Unido, p: Partes) {
  const porId = new Map(u.evidencias.map((e) => [e.id, e]));
  /** Solo quedan las citas que existen. */
  const citas = (ids: string[] | undefined) =>
    [...new Set(ids ?? [])].flatMap((id) => {
      const e = porId.get(id.trim());
      return e ? [{ id: e.id, documento: e.documento, ubicacion: e.ubicacion }] : [];
    });

  const delChecklist = new Map((p.checklist?.checklist ?? []).map((c: Any) => [c.clave, c]));
  const checklist = REQUISITOS.map((r) => {
    const c = delChecklist.get(r.clave) as Any;
    const fuentes = citas(c?.fuentes);
    // Sin un documento que lo respalde no puede figurar como entregado.
    const estado = !c || !fuentes.length ? "No entregado" : c.estado;
    return { clave: r.clave, grupo: r.grupo, requisito: r.nombre, detalle: r.detalle, prioridad: r.prioridad, estado,
      motivo: c?.motivo || "No se encontró en los documentos entregados.", falta: c?.falta || (estado === "Completo" ? "" : r.detalle), fuentes };
  });

  const hallazgos: Any[] = (p.analisis?.hallazgos ?? []).map((h: Any) => {
    const fuentes = citas(h.fuentes);
    return {
      id: h.id, tipo: h.tipo, titulo: h.titulo, descripcion: h.descripcion, evidencia: h.evidencia, sistema: h.sistema,
      dimension_id: guion(h.dimension_id), principio_id: guion(h.principio_id), observaciones: h.observaciones,
      recomendacion: h.recomendacion, prioridad: h.prioridad, origen: "Documental preliminar", fuentes,
      sustento: fuentes.length ? "Con evidencia documental"
        : h.tipo === "Brecha de información" ? "Información no entregada" : "Evidencia insuficiente: requiere validación",
    };
  });
  const idsHallazgo = new Set(hallazgos.map((h) => h.id));
  const relacionados = (ids: string[] | undefined) => [...new Set(ids ?? [])].filter((x) => idsHallazgo.has(x));

  const roles = ROLES.map((rol) => {
    const partes = (p.analisis?.roles ?? []).filter((r: Any) => r.rol === rol);
    const aspectos = partes.flatMap((r: Any) => r.aspectos ?? []).map((x: Any) => ({ ...x, fuentes: citas(x.fuentes) }));
    return { rol, texto: partes.map((r: Any) => r.texto).filter(Boolean).join("\n") || "Sin evidencia documental suficiente para este nivel.", aspectos };
  });

  const lentes = CATEGORIAS_RESULTADO.flatMap((categoria) => LENTES.map((lente) => {
    const x = (p.logros?.lentes ?? []).find((y: Any) => y.categoria === categoria && y.lente === lente);
    const fuentes = citas(x?.fuentes);
    let situacion = x?.situacion ?? "Sin información";
    if (!fuentes.length && situacion === "Evidencia disponible") situacion = "Requiere validación presencial";
    return { categoria, lente, situacion, declarado: x?.declarado ?? "", evidencia: x?.evidencia ?? "", por_validar: x?.por_validar ?? "", fuentes };
  }));

  const comportamientos = BENCHMARKS.map(([id, nombre, pid, def]) => {
    const filas = u.comportamientos.filter((x) => x.benchmark_id === id);
    return {
      id: String(id), nombre, nombre_shingo: nombre, principio_id: pid, principio: PRINCIPIOS[pid][0],
      dimension_id: PRINCIPIOS[pid][1].slice(1), definicion: def,
      declarados_por_la_empresa: filas.map(({ benchmark_id: _b, ...x }) => x),
    };
  });

  const documentos = u.documentos;
  return {
    version: 2,
    tipo: "prerreporte_documental",
    empresa: u.perfil.nombre,
    empresa_id: empresaId,
    generado: new Date().toISOString(),
    base_conocimiento: VERSION_CONOCIMIENTO,
    aviso: AVISO,
    ambiguedades: AMBIGUEDADES,
    documentos,
    avisos: u.avisos,
    perfil: { ...u.perfil, cultura: u.cultura },
    sedes: u.sedes,
    poblacion: u.poblacion,
    resumen: p.analisis?.resumen ?? null,
    checklist,
    sistemas: u.sistemas.map((x) => ({ ...x, fuentes: citas(x.fuentes) })),
    indicadores: u.indicadores.map((x) => ({ ...x, fuentes: citas(x.fuentes) })),
    logros: (p.logros?.logros ?? []).map((x: Any) => ({ ...x, fuentes: citas(x.fuentes) })),
    lentes,
    roles,
    hallazgos,
    gemba: (p.gemba?.recomendaciones ?? []).map((g: Any) => ({ ...g, hallazgos: relacionados(g.hallazgos), fuentes: citas(g.fuentes) })),
    guia_presencial: { objetivo: p.guia?.objetivo ?? "", contexto: p.guia?.contexto ?? "", recomendaciones: p.guia?.recomendaciones ?? [] },
    guia: (p.guia?.preguntas ?? []).map((q: Any, i: number) => {
      const h = relacionados(q.hallazgos);
      return { ...q, id: `Q${dosCifras(i + 1)}`, principio_id: guion(q.principio_id), hallazgos: h, valida: h.join(", ") };
    }),
    comportamientos,
    encuesta: u.encuesta,
    evidencias: u.evidencias,
    documentos_analizados: documentos.map((d) => ({ nombre: d.nombre, leido: d.leido })),
  };
}

// ================================================================ copia para el asistente
// El asistente de la evaluación en sitio usa una estimación interna por comportamiento para
// decidir qué conviene revisar primero. Sale de la autoevaluación de la empresa con una regla
// fija (no de la IA), no se muestra en el prerreporte y no califica.
const REGLA_BASE: Record<string, number> = { Verde: 0.55, Amarillo: 0.40, Rojo: 0.25, "Sin calificar": 0.45 };
const FREQ_AJUSTE: Record<string, number> = {
  Diaria: 0, Semanal: 0, Mensual: -0.03, Bimestral: -0.03, Trimestral: -0.05, Semestral: -0.05, Anual: -0.08,
  "No declarada": -0.05, "Por evento": -0.05,
};
function estimar(auto: string, freq: string, rol: Rol) {
  let v = (REGLA_BASE[auto] ?? 0.45) + (FREQ_AJUSTE[freq] ?? -0.05);
  if (rol === "miembros" && ["Anual", "Semestral", "No declarada", "Por evento"].includes(freq)) v -= 0.03;
  return Math.max(0.15, Math.min(0.6, v));
}
const SEVERIDAD: Record<string, number> = { Crítica: 5, Alta: 4, Media: 3, Baja: 2 };

export function copiaParaAsistente(pre: ReturnType<typeof construirPrereporte>, hechos: string[]) {
  const nPorDim = (dim: DimId) => BENCHMARKS.filter((b) => PRINCIPIOS[b[2]][1] === dim).length;
  return {
    ...pre,
    comportamientos: pre.comportamientos.map((c) => {
      const dim = `D${c.dimension_id}` as DimId;
      return { ...c, por_rol: Object.fromEntries(ROLES.map((rol) => {
        const filas = c.declarados_por_la_empresa.filter((x: Any) => x.rol === rol) as Any[];
        const autoevaluacion: Record<string, number> = {};
        for (const x of filas) autoevaluacion[x.autoevaluacion] = (autoevaluacion[x.autoevaluacion] ?? 0) + 1;
        const suma = filas.reduce((a, x) => a + estimar(x.autoevaluacion, x.frecuencia, rol), 0);
        return [rol, {
          estimado_documental: filas.length ? Math.round((suma / filas.length) * 1000) / 1000 : null,
          comportamientos_declarados: filas.length, autoevaluacion,
          puntos_maximos: Math.round((DIMENSIONES[dim].puntos * DIMENSIONES[dim].pesos[rol] * 100) / nPorDim(dim)) / 100,
        }];
      })) };
    }),
    gaps: pre.hallazgos.filter((h) => h.tipo !== "Fortaleza").map((h) => ({
      id: h.id, gap: h.titulo, dimension_id: h.dimension_id ?? "D1-D3", severidad: SEVERIDAD[h.prioridad] ?? 3,
      accion: h.recomendacion, evidencia: h.evidencia,
    })),
    hechos_clave: hechos,
  };
}
