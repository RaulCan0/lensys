// deno test --allow-read supabase/functions/_shared/guia_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { BENCHMARKS, HUELLAS_REFERENCIA, LEIDO_REFERENCIA, PRINCIPIOS } from "./conocimiento_shingo.ts";
import { GUIA, RUTA } from "./generar_guia_json.ts";
import { BENCHMARKS_EN, CONDUCTAS_DETALLE, EDICION, PAG_PRINCIPIO, POR_CONFIRMAR, PRINCIPIOS_EN, PROCESO } from "./guia_proceso.ts";
import { unirLecturas } from "../prediagnostico-ia/prerreporte.ts";

Deno.test("el JSON guardado está al día con la base", async () => {
  assertEquals(JSON.parse(await Deno.readTextFile(RUTA)), JSON.parse(JSON.stringify(GUIA)));
});
Deno.test("están los 10 principios y los 28 benchmarks", () => {
  assertEquals(BENCHMARKS_EN.length, BENCHMARKS.length);
  for (const id of Object.keys(PRINCIPIOS)) assert(PRINCIPIOS_EN[id] && PAG_PRINCIPIO[id] && CONDUCTAS_DETALLE[id]?.length);
  assertEquals(GUIA.dimensiones.flatMap((d) => d.principios.flatMap((p) => p.benchmarks)).length, 28);
});
Deno.test("cada dato del proceso trae una página que existe", () => {
  for (const x of [...Object.values(PROCESO).flat(), ...POR_CONFIRMAR]) {
    const pags = x.pag.match(/\d+/g)!.map(Number);
    assert(pags.length && pags.every((n) => n >= 1 && n <= EDICION.paginas), x.tema);
  }
});
Deno.test("la guía subida como documento de una empresa no genera aviso ni evidencia", () => {
  assert(HUELLAS_REFERENCIA.has(EDICION.sha256));
  const u = unirLecturas("Acme", [{ documento: "guia.pdf", leido: LEIDO_REFERENCIA, avisos: [], comps: [] }]);
  assertEquals(u.avisos, []);
  assertEquals(u.documentos[0].usado, false);
});
