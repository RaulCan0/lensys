// Crea la guía de consulta rápida a partir de la base del asistente, para que
// no haya dos versiones que mantener:
//   deno run --allow-write supabase/functions/_shared/generar_guia_json.ts
import * as c from "./conocimiento_shingo.ts";
import * as p from "./guia_proceso.ts";

const RANGOS = ["0-20%", "21-40%", "41-60%", "61-80%", "81-100%"];
const niveles = (filas: (string | null)[]) => Object.fromEntries(RANGOS.map((r, i) => [`${i + 1} (${r})`, filas[i]]));
const PAG_DIM: Record<string, number> = { D1: 40, D2: 42, D3: 43 };
const sistemas = { D1: c.CATEGORIAS_SISTEMA.slice(0, 6), D2: c.CATEGORIAS_SISTEMA.slice(6, 11), D3: c.CATEGORIAS_SISTEMA.slice(11) };

export const GUIA = {
  edicion: p.EDICION,
  version_conocimiento: c.VERSION_CONOCIMIENTO,
  indice: ["dimensiones", "resultados", "escala_comportamientos", "escala_resultados", "proceso", "por_confirmar"],
  dimensiones: Object.entries(c.DIMENSIONES).map(([id, d]) => ({
    id, nombre: d.nombre, puntos: d.puntos, pesos_oficiales: d.pesos, pag_pesos: 47,
    sistemas_clave: sistemas[id as c.DimId], pag_sistemas: PAG_DIM[id],
    principios: Object.entries(c.PRINCIPIOS).filter(([, v]) => v[1] === id).map(([pid, v]) => ({
      id: pid, nombre: v[0], nombre_en: p.PRINCIPIOS_EN[pid], pag: p.PAG_PRINCIPIO[pid],
      benchmarks: c.BENCHMARKS.filter((b) => b[2] === pid).map((b) => ({ id: b[0], nombre: b[1], nombre_en: p.BENCHMARKS_EN[b[0] - 1], definicion: b[3] })),
      conductas_ideales: p.CONDUCTAS_DETALLE[pid],
    })),
  })),
  preguntas_por_sistema: { pag: 27, preguntas: c.PREGUNTAS_SISTEMA },
  resultados: { puntos: 200, peso_por_categoria: 0.2, pag_pesos: 47, pag_medidas: 44, categorias: c.MEDIDAS_RESULTADO },
  escala_comportamientos: { pag: 45, lentes: Object.fromEntries(Object.entries(c.LENTES_COMPORTAMIENTO).map(([k, v]) => [k, niveles(v)])) },
  escala_resultados: { pag: 46, nota: "La guía deja vacíos los niveles 2 y 4.", lentes: Object.fromEntries(c.LENTES.map((k) => [k, niveles(c.LENTES_RESULTADO[k])])) },
  proceso: p.PROCESO,
  por_confirmar: p.POR_CONFIRMAR,
};
export const RUTA = new URL("../../referencias/guia_shingo.json", import.meta.url);

if (import.meta.main) {
  await Deno.mkdir(new URL("./", RUTA), { recursive: true });
  await Deno.writeTextFile(RUTA, JSON.stringify(GUIA, null, 2) + "\n");
}
