// Lo que el asistente toma de las Shingo Guidelines. Los descriptores salen de la
// base de conocimiento compartida: aquí no se vuelven a escribir.
import { LENTES_COMPORTAMIENTO, ROLES, TEXTO_CONOCIMIENTO } from "../_shared/conocimiento_shingo.ts";
import type { Rol } from "../_shared/conocimiento_shingo.ts";

/**
 * Calificación 0-5 → fracción del peso. La guía puntúa en el tope del rango a lo
 * que cumple los descriptores (nivel 3 = 60%), igual que la app (valor / 5).
 */
export const ESCALA_PCT = [0, 0.2, 0.4, 0.6, 0.8, 1];

const RANGOS = ["0–20%", "21–40%", "41–60%", "61–80%", "81–100%"];

/** Escala de comportamientos (Guidelines v11.2026, pág. 45) con los cinco lentes para un rol. */
export function escalaTexto(rol: Rol): string {
  const { Rol: porRol, ...lentes } = LENTES_COMPORTAMIENTO;
  const niveles = RANGOS.map((rango, i) =>
    `${i + 1} (${rango}) = rol: ${porRol[i].split("; ")[ROLES.indexOf(rol)]}; ` +
    Object.entries(lentes).map(([k, v]) => `${k.toLowerCase()}: ${v[i]}`).join("; ") + ".");
  return `ESCALA DE COMPORTAMIENTOS PARA ${rol.toUpperCase()} (Guidelines v11.2026, pág. 45):
0 = no se observó (nivel propio de la app; la guía empieza en 1).
${niveles.join("\n")}
Lo que cumple los descriptores de un nivel puntúa en el tope de su rango.`;
}

export const REGLAS_GUIDELINES = `APEGO A LAS SHINGO GUIDELINES
- La base de conocimiento es tu única fuente sobre el modelo. No agregues requisitos, definiciones, niveles ni criterios que no estén en ella.
- Si te preguntan algo que la base no cubre, dilo y pide revisarlo en las Guidelines originales. No lo completes de memoria.
- La base sirve para interpretar; no es evidencia de esta empresa.
- Evalúas conductas y resultados, no la presencia de herramientas. Las conductas ideales son ejemplos: que falte una no es por sí solo una brecha.
- Usa los cinco lentes: rol, frecuencia, duración, intensidad y alcance.
- Una sola entrevista no demuestra alcance ni duración: si las notas no lo sustentan, dilo.
- No digas que la empresa obtendrá, merece o perderá un reconocimiento: eso lo deciden los examinadores.
- Lo que marca la base como ambiguo se responde con "requiere validación".`;

/** Primer bloque de sistema de todas las consultas: igual siempre, para que se reutilice en caché. */
export const BLOQUE_CONOCIMIENTO = {
  type: "text" as const,
  text: `${TEXTO_CONOCIMIENTO}\n\n${REGLAS_GUIDELINES}`,
  cache_control: { type: "ephemeral" as const, ttl: "1h" as const },
};
