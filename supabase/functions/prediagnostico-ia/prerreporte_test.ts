// deno test supabase/functions/prediagnostico-ia/prerreporte_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { CATEGORIAS_RESULTADO, DIMENSIONES, BENCHMARKS, REQUISITOS } from "../_shared/conocimiento_shingo.ts";
import * as agente from "./agente.ts";
import { claveSistema, construirPrereporte, copiaParaAsistente, numerarHallazgos, unirLecturas } from "./prerreporte.ts";
import type { Any, Lectura } from "./prerreporte.ts";

const doc = (relacion: string, extra: Any = {}) => ({
  organizacion: { nombre: "Acme", relacion, motivo: "membrete" }, tipo_documento: "Informe", resumen: "",
  requisitos: [], empresa: {}, sedes: [], poblacion: [], logros: [], hechos: [], ...extra,
});
const sistema = (extra: Any) => ({ nombre: "Ideas", categoria: "Generación e implementación de ideas", descripcion: "", proposito: "",
  responsable: "", alcance: "", funcionamiento: "", comportamientos_esperados: "", mejora: "", kpi: [], kbi: [], falta: "", ubicacion: "", ...extra });
const lectura = (documento: string, extra: Partial<Lectura>): Lectura => ({ documento, leido: "texto", avisos: [], comps: [], ...extra });

const lecturas = [
  lectura("a.docx", {
    doc: doc("misma", { requisitos: [{ clave: "G1", cobertura: "Completa", contiene: "Misión", falta: "", ubicacion: "pág. 2" }] }),
    sis: { sistemas: [sistema({ descripcion: "Buzón", kpi: [{ nombre: "Ideas/mes", descripcion: "" }] })], indicadores: [], cultura: "", encuesta: [] },
    comps: [{ benchmark_id: 1, rol: "gerentes", sistema: "Ideas", comportamiento: "Escucha", autoevaluacion: "Verde", frecuencia: "Diaria", observacion: "" }],
  }),
  lectura("b.docx", {
    doc: doc("misma"),
    sis: { sistemas: [sistema({ nombre: "IDEAS", proposito: "Mejorar", kbi: [{ nombre: "Líderes que responden", descripcion: "" }] })], indicadores: [], cultura: "", encuesta: [] },
  }),
  lectura("ajeno.pdf", { doc: doc("otra", { hechos: [{ hecho: "Dato ajeno", tipo: "Dato", rol: "general", sistema: "", ubicacion: "" }] }),
    comps: [{ benchmark_id: 2, rol: "miembros", autoevaluacion: "Verde", frecuencia: "Diaria" }] }),
];
const partes = {
  checklist: { checklist: [
    { clave: "G1", estado: "Completo", motivo: "ok", falta: "", fuentes: ["E1"] },
    { clave: "G2", estado: "Completo", motivo: "inventado", falta: "", fuentes: ["E99"] },
  ] },
  analisis: numerarHallazgos({ resumen: null, roles: [], hallazgos: [
    { id: "x", tipo: "Fortaleza", titulo: "Con fuente", dimension_id: "D2", principio_id: "-", prioridad: "Alta", fuentes: ["E1", "E1", "E50"] },
    { id: "y", tipo: "Oportunidad", titulo: "Sin fuente", dimension_id: "-", principio_id: "P01", prioridad: "Media", fuentes: ["E77"] },
  ] }),
  logros: { logros: [], lentes: [{ categoria: "Calidad", lente: "Mejora", situacion: "Evidencia disponible", declarado: "", evidencia: "", por_validar: "", fuentes: [] }] },
  gemba: { recomendaciones: [{ tema: "Aspecto a observar", titulo: "t", detalle: "", sistema: "", lugar: "", hallazgos: ["H01", "H40"], fuentes: [] }] },
  guia: { objetivo: "o", contexto: "c", recomendaciones: [], preguntas: [{ id: "z", rol: "miembros", principio_id: "-", hallazgos: ["H02", "H9"] }] },
};
const u = unirLecturas("Acme", lecturas);
const pre = construirPrereporte("e1", u, partes);

Deno.test("excluye documentos de otra organización y lo avisa", () => {
  assert(!JSON.stringify(u.evidencias).includes("ajeno"));
  assertEquals(u.comportamientos.length, 1);
  assertEquals(pre.documentos[2].usado, false);
  assert(pre.avisos.some((a) => a.includes("ajeno.pdf") && a.includes("otra organización")));
});

Deno.test("une el mismo sistema de dos documentos y conserva sus fuentes", () => {
  assertEquals(pre.sistemas.length, 1);
  const s = pre.sistemas[0];
  assertEquals([s.descripcion, s.proposito, s.kpi.length, s.kbi.length], ["Buzón", "Mejorar", 1, 1]);
  assertEquals(s.fuentes.map((f: Any) => f.documento), ["a.docx", "b.docx"]);
});

Deno.test("reconoce el mismo sistema escrito de otra forma, sin juntar los distintos", () => {
  const nombres = ["Sistema de Gestión de Calid...", "Sistema de gestión de calidad", "GEHS (seguridad)", "Sistema de gestión GEHS (seguridad, salud)",
    "Reconocimiento", "Sistema de Reconocimientos", "Sistema de mejora calidad procesos", "Solución de problemas", "Sistema de manufactura", "Manufactura esbelta"];
  const r = unirLecturas("Acme", [lectura("a.docx", { doc: doc("misma"),
    sis: { sistemas: nombres.map((nombre) => sistema({ nombre })), indicadores: [], cultura: "", encuesta: [] } })]);
  assertEquals(r.sistemas.map((s) => s.nombre), ["Sistema de gestión de calidad", "GEHS (seguridad)", "Reconocimiento",
    "Sistema de mejora calidad procesos", "Solución de problemas", "Sistema de manufactura", "Manufactura esbelta"]);
  assertEquals(claveSistema("Sistema"), "sistema");
});

Deno.test("el checklist trae todos los requisitos y no acepta citas inexistentes", () => {
  assertEquals(pre.checklist.length, REQUISITOS.length);
  const de = (c: string) => pre.checklist.find((x) => x.clave === c)!;
  assertEquals([de("G1").estado, de("G2").estado, de("U5").estado], ["Completo", "No entregado", "No entregado"]);
  assertEquals(de("G1").fuentes, [{ id: "E1", documento: "a.docx", ubicacion: "pág. 2" }]);
});

Deno.test("hallazgos, lentes y guía sin sustento quedan marcados", () => {
  assertEquals(pre.hallazgos.map((h) => [h.id, h.fuentes.length, h.sustento]), [
    ["H01", 1, "Con evidencia documental"], ["H02", 0, "Evidencia insuficiente: requiere validación"]]);
  assertEquals(pre.lentes.length, CATEGORIAS_RESULTADO.length * 4);
  assertEquals(pre.lentes.find((l) => l.categoria === "Calidad" && l.lente === "Mejora")!.situacion, "Requiere validación presencial");
  assertEquals(pre.gemba[0].hallazgos, ["H01"]);
  assertEquals([pre.guia[0].id, pre.guia[0].valida], ["Q01", "H02"]);
});

Deno.test("el prerreporte no tiene puntuaciones", () => {
  const claves = new Set<string>();
  const recorre = (x: Any) => {
    if (Array.isArray(x)) x.forEach(recorre);
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { claves.add(k); recorre(v); }
  };
  recorre(pre);
  for (const e of Object.values(agente)) if (e && typeof e === "object") recorre(e);
  recorre(agente.esquemaComportamientos("D1"));
  const prohibidas = [...claves].filter((k) => /punt(os|aje|uac)|score|calific|^nivel_|estimado|pct|porcentaje/i.test(k));
  assertEquals(prohibidas, []);
});

Deno.test("la copia del asistente conserva los campos que usa", () => {
  const c = copiaParaAsistente(pre, u.hechos);
  assertEquals(c.comportamientos.length, 28);
  assertEquals(c.comportamientos[0].por_rol.gerentes.comportamientos_declarados, 1);
  assertEquals(c.comportamientos[0].por_rol.miembros.estimado_documental, null);
  assertEquals(c.gaps.map((g) => g.id), ["H02"]);
});

Deno.test("las dimensiones más Resultados suman 1,000 y los roles 100%", () => {
  const d = Object.values(DIMENSIONES);
  assertEquals(d.reduce((a, x) => a + x.puntos, 200), 1000);
  for (const x of d) assert(Math.abs(Object.values(x.pesos).reduce((a: number, b: number) => a + b, 0) - 1) < 1e-9);
  assertEquals(BENCHMARKS.length, 28);
});
