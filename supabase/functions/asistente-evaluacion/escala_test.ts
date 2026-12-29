// deno test supabase/functions/asistente-evaluacion/escala_test.ts
import { assert, assertEquals } from "jsr:@std/assert@1";
import { BENCHMARKS, LENTES_COMPORTAMIENTO, ROLES } from "../_shared/conocimiento_shingo.ts";
import { BLOQUE_CONOCIMIENTO, ESCALA_PCT, escalaTexto } from "./escala.ts";

Deno.test("la escala trae los cinco lentes y los cinco niveles de la guía para cada rol", () => {
  for (const filas of Object.values(LENTES_COMPORTAMIENTO)) assertEquals(filas.length, 5);
  for (const [r, rol] of ROLES.entries()) {
    const texto = escalaTexto(rol);
    LENTES_COMPORTAMIENTO.Rol.forEach((fila) => {
      const partes = fila.split("; ");
      assertEquals(partes.length, 3);
      ["líderes", "gerentes", "miembros"].forEach((nombre, i) => assert(partes[i].startsWith(nombre)));
      assert(texto.includes(partes[r]));
      partes.forEach((parte, i) => { if (i !== r) assert(!texto.includes(parte)); });
    });
    for (const k of ["Frecuencia", "Duración", "Intensidad", "Alcance"]) {
      for (const d of LENTES_COMPORTAMIENTO[k]) assert(texto.includes(d));
    }
    for (const rango of ["0–20%", "21–40%", "41–60%", "61–80%", "81–100%"]) assert(texto.includes(rango));
  }
});

Deno.test("cada nivel puntúa en el tope de su rango, igual que la app", () => {
  assertEquals(ESCALA_PCT, [0, 1, 2, 3, 4, 5].map((v) => v / 5));
});

Deno.test("todas las consultas a la IA llevan la base de conocimiento", async () => {
  for (const b of BENCHMARKS) assert(BLOQUE_CONOCIMIENTO.text.includes(b[3]));
  const codigo = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const llamadas = codigo.match(/messages\.create\(/g)!.length;
  const conBase = codigo.match(/system: (\[BLOQUE_CONOCIMIENTO|sistemaConPrediagnostico\()/g)!.length;
  assertEquals(conBase, llamadas);
});
