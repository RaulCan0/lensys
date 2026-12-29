// deno test --allow-read supabase/functions/_shared/libros_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { DIMENSIONES, PRINCIPIOS } from "./conocimiento_shingo.ts";

interface Aporte { id: string; pag: string; tema: string; principios: string[]; dato: string }
interface Libro { id: string; aportes: Aporte[] }
const leer = async (n: string) => JSON.parse(await Deno.readTextFile(new URL(`../../referencias/${n}`, import.meta.url)));
const j = await leer("libros_shingo.json");
const aportes = (j.libros as Libro[]).flatMap((l) => l.aportes);

Deno.test("están los siete libros y cada aporte trae página, tema y dato", () => {
  assertEquals(j.libros.length, 7);
  assertEquals(new Set(aportes.map((a) => a.id)).size, aportes.length);
  for (const a of aportes) assert(a.pag && a.tema && a.dato && a.principios.every((p) => p in PRINCIPIOS), a.id);
});
Deno.test("el índice por principio coincide con los aportes", () => {
  assertEquals(Object.keys(j.por_principio).sort(), [...Object.keys(PRINCIPIOS), "general"].sort());
  for (const [k, v] of Object.entries(j.por_principio as Record<string, { aportes: string[] }>)) {
    assertEquals(v.aportes, aportes.filter((a) => k === "general" ? !a.principios.length : a.principios.includes(k)).map((a) => a.id));
    assert(v.aportes.length, k);
  }
});
Deno.test("la comparación de pesos usa los de la guía vigente", () => {
  const d = (j.diferencias_con_la_guia as { tema: string; guia_vigente: string }[]).find((x) => x.tema === "Pesos por rol")!;
  for (const { pesos: p } of Object.values(DIMENSIONES)) {
    assert(d.guia_vigente.includes([p.ejecutivos, p.gerentes, p.miembros].map((x) => Math.round(x * 100)).join("/")));
  }
});
