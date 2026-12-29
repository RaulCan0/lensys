# IA de la evaluación Shingo (Supabase)

Dos funciones:

- `prediagnostico-ia`: lee los documentos que entrega la empresa (PDF, Word, PowerPoint, Excel, imágenes) y arma el prerreporte documental: checklist, sistemas, KPI y KBI, logros con los lentes, resultados por rol, hallazgos, recomendaciones para Gemba y guía presencial, con documento y ubicación de cada dato. No asigna puntuaciones. Corre en segundo plano y deja el resultado en la tabla `prediagnosticos`.
- `asistente-evaluacion`: en cada comportamiento le dice al consultor qué preguntar, qué pedir y qué escuchar; analiza sus notas, sugiere la calificación y guarda los hallazgos; al guardar dice qué sigue.

Las dos usan Claude Haiku 5.5 (el modelo más económico). La clave de la API vive solo en el servidor.

## Puesta en marcha (una sola vez)

1. En la carpeta de la app:
   ```
   supabase login
   supabase link --project-ref hdwbaswbinbjbnziwsyu
   ```
2. Guarda la clave de Anthropic (platform.claude.com → API Keys):
   ```
   supabase secrets set ANTHROPIC_API_KEY=<tu-clave>
   ```
3. En el panel de Supabase → SQL Editor, ejecuta `supabase/migrations/20261221000000_asistente_ia.sql`. Crea el bucket privado `documentos_evaluacion` y las tablas `prediagnosticos`, `asistente_guias`, `asistente_sugerencias` y `hallazgos_evaluacion`. No modifica nada existente.
4. Publica las funciones:
   ```
   supabase functions deploy prediagnostico-ia
   supabase functions deploy asistente-evaluacion
   ```

## Uso

1. Crear la empresa en la app: se abre "Documentos". Sube lo que entregó la empresa; el análisis empieza solo (tarda unos minutos).
2. "Dashboard" muestra todo en una sola página: arriba la dona de lo entregado, luego el diagnóstico (score, resultados y gráficas) y después las tablas del prerreporte; al tocar una fila se ve su detalle y fuente. Al agregar documentos se analiza de nuevo solo; lo ya leído se reutiliza.
3. Dar de alta a los asociados y evaluar: en cada comportamiento el asistente guía al consultor. El score oficial (1,000 puntos) se ve en el mismo "Dashboard" y solo sale de sus calificaciones: el prerreporte no suma.

Costo aproximado (estimado) con Haiku 5.5: menos de 0.50 USD por empresa en el análisis de documentos y alrededor de 1 USD por una evaluación de 84 comportamientos.

## Base de conocimiento Shingo

`functions/_shared/conocimiento_shingo.ts` contiene lo que el agente necesita de los tres documentos de referencia (Shingo Guidelines, Solicitud de información previa y lentes de madurez), con su versión y la huella de cada original. Es la misma para todas las empresas y no se vuelve a cargar. Los niveles 2 y 4 de la escala de resultados vienen en blanco en el original y no se completan.

`referencias/guia_shingo.json` es la guía en consulta rápida: dimensiones, principios, 28 comportamientos, sistemas, medidas, escalas, proceso, requisitos y cuotas, con la página de cada dato (edición v11.2026). Se genera desde la base; no se edita a mano:
```
deno run --allow-write supabase/functions/_shared/generar_guia_json.ts
```
La guía no se sube como documento de una empresa: si se sube una copia conocida, el análisis la reconoce y no la lee.

`referencias/libros_shingo.json` resume los siete libros Shingo como material de apoyo: qué aporta cada uno, con página, un índice por principio y dónde difieren de la guía vigente (manda la guía). No está conectado al asistente. Se edita a mano y lo revisa `functions/_shared/libros_test.ts`.

En `documentos_evaluacion`, cada empresa tiene lo suyo separado: sus documentos en su carpeta, `lecturas/<empresaId>/` (lo leído de cada archivo) e `historial/<empresaId>/` (prerreportes anteriores).

La app y la función se publican juntas: las versiones anteriores de la app no entienden el prerreporte nuevo. La app nueva sí lee los anteriores.

Pruebas: `deno test supabase/functions/prediagnostico-ia/` y `flutter test`.
