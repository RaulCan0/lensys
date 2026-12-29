// Lo que las Shingo Challenge Guidelines dicen del proceso, más allá de los
// criterios que ya están en conocimiento_shingo.ts. Resumen en palabras propias.
//
// Páginas: numeración impresa de la edición v11.2026 (60 páginas; coincide con
// la del PDF). OJO: conocimiento_shingo.ts cita las páginas de otra copia
// (66 páginas), donde la misma tabla puede aparecer unas 6 páginas después.

export const EDICION = {
  titulo: "Shingo Challenge Guidelines, v11.2026 (Shingo Model v16.0, mayo de 2026)",
  modificada: "4 de noviembre de 2026", paginas: 60,
  sha256: "08c16d0fd4eb66ea24651ed42005de0e3cc3d8944efc1284f12bf34f7835d478",
  uso: "La página 2 exige permiso previo por escrito de Utah State University para reproducir, almacenar o usar la guía con IA. Este resumen no sustituye al original.",
};

/** Un dato de la guía y la página donde está. */
export interface Dato { tema: string; dato: string; pag: string }
const d = (tema: string, dato: string, pag: string): Dato => ({ tema, dato, pag });

export const PROCESO: Record<string, Dato[]> = {
  "Reconocimientos": [
    d("Niveles", "Hay tres: Shingo Bronze, Shingo Silver y Shingo Prize. No todas las organizaciones que participan obtienen uno; todas reciben un informe de retroalimentación.", "8"),
    d("Bronze", "Etapa de desarrollo: las herramientas son el motor principal, se empieza a entender la conducta según los principios, se busca estabilizar conductas y resultados, y los sistemas suelen ser informales e incompletos.", "9"),
    d("Silver", "Avance significativo: muchos sistemas ya son formales y se entienden sus conexiones, el esfuerzo sigue un propósito claro, la mejora es parte del trabajo diario y los resultados siguen mejorando.", "10"),
    d("Prize", "Etapa madura: sistemas clave robustos, conectados y formales, con KPI y KBI documentados; conductas alineadas a los principios en todos los roles; resultados cercanos a lo ideal.", "11"),
    d("Quién decide", "El equipo examinador recomienda el nivel y envía su decisión al Shingo Institute. La guía no publica puntos mínimos por nivel.", "13, 47"),
    d("Vigencia", "El reconocimiento no vence, pero debe decir qué parte de la organización lo obtuvo y en qué año. El Instituto lo difunde 5 años.", "50, 56"),
    d("Confidencialidad del anuncio", "No se anuncia nada, dentro ni fuera, antes del anuncio oficial del Instituto.", "50"),
  ],
  "Etapas y tiempos (aproximados)": [
    d("1. Reunión inicial", "Con el equipo de evaluación del Instituto, para confirmar que la organización está lista.", "12"),
    d("2. Solicitud", "En línea, con perfil de la empresa, resultados y organigrama. La revisión de elegibilidad tarda unas 2 semanas. Se reciben solicitudes todo el año.", "12, 21"),
    d("3. Encuesta Shingo Insight", "Obligatoria; el proceso toma unas 6 semanas.", "12, 31"),
    d("4. Paquete de logros", "Se completa con el Informe de Transformación Cultural, máximo un año después de la solicitud.", "12, 19, 21"),
    d("5. Evaluación del paquete (APA)", "Unos 45 días en total. El periodo de 30 días empieza cuando todos los examinadores tienen el material; el aviso llega unas 2 semanas después de concluir.", "12, 34-35"),
    d("6. Revisión virtual con líderes", "Unas 3 semanas después de iniciar la APA; máximo 2 horas. Trata de sistemas clave, conductas y resultados.", "12, 35"),
    d("7. Visita en sitio (SVA)", "Solo si califica; calificar garantiza al menos Bronze. Dura 3 o 4 días seguidos.", "12-13, 35-36"),
    d("8. Aviso del nivel", "Unos 30 días después de la visita.", "13, 50"),
    d("9. Difusión y gala", "Material de difusión, por lo menos 6 semanas antes del Shingo Connect donde se quiera el reconocimiento; la entrega formal es en la gala.", "13, 50-51"),
  ],
  "Elegibilidad": [
    d("Industria", "Se aceptan servicios, manufactura, salud, minería, petróleo y gas, sector público y otras. Algunas actividades pueden ser conflicto de interés: se consulta con el Instituto.", "16"),
    d("Propiedad", "Un mismo dueño para toda la entidad; si no, cada una solicita por separado.", "16"),
    d("Tiempo de transformación", "Al menos 3 años en el camino de transformación, con 3 años completos de datos.", "16"),
    d("Situación legal", "Sin investigaciones por mala conducta, de gobierno o de privados.", "16"),
    d("Situación financiera", "Sin quiebra en curso ni en consideración.", "16"),
    d("Estabilidad", "Sin reestructuras importantes en curso o planeadas.", "16"),
    d("Sociedad y ambiente", "No causar daño; si es inevitable, tener una estrategia completa para mitigarlo, repararlo o eliminarlo.", "16"),
    d("Métricas propias", "Los datos deben ser de la entidad que solicita; los corporativos o de división no bastan.", "16"),
    d("Efecto financiero", "Debe demostrar que la excelencia mejora sus resultados financieros.", "16"),
    d("Evaluable", "Las entidades muy grandes o complejas pueden tener que dividirse.", "16-17"),
    d("Acceso", "Dar a los examinadores acceso abierto a personas de todos los niveles.", "17"),
    d("Encuesta", "Aceptar participar en Shingo Insight.", "17"),
  ],
  "Alcance de la entidad": [
    d("Tamaño", "Grande: más de 250 personas. Pequeña: 250 o menos, contando liderazgo, operación y soporte. Los criterios son iguales para ambas.", "17"),
    d("Áreas de soporte", "Se evalúa la entidad completa, incluidas las funciones de soporte.", "17"),
    d("Contratistas", "Se incluyen si participan en los sistemas clave o en la mejora: identificarlos, describir cómo se integran y dar acceso a ellos en la visita.", "17"),
    d("Identificador único", "Nombre que distingue a la entidad de otras sedes, por ejemplo con ciudad o país.", "21, 55"),
  ],
  "Cuotas (USD)": [
    d("APA", "Pequeña: 4,500. Grande: 8,500. Gobierno de EE. UU. o educación: 4,500. Se factura al terminar Shingo Insight, o al confirmar la elegibilidad si ya hay un informe vigente.", "18"),
    d("SVA", "Pequeña: 4,500 más viajes. Grande: 8,500 más viajes. Gobierno de EE. UU. o educación: 4,500 más viajes. Se factura unos 30 días después de la visita.", "18"),
    d("Pago", "Al recibir la factura. Los gastos extra de viaje exigidos por la empresa o el país los paga la organización.", "18"),
  ],
  "Paquete de logros": [
    d("Contenido", "Seis partes: solicitud en línea, perfil de la empresa, resultados, organigrama, informe Shingo Insight e Informe de Transformación Cultural.", "20"),
    d("Regla general", "Todo debe ser de la entidad que participa. Si depende demasiado de información corporativa, lo devuelven.", "20"),
    d("Perfil de la empresa", "Máximo 2 páginas: productos o servicios, camino de transformación y logros en las cinco categorías. Sin información confidencial, porque se publica si hay reconocimiento.", "22"),
    d("Resultados: contenido", "Mínimo 3 años de datos de la entidad, en este orden: seguridad/ambiente/moral, finanzas/costo/productividad, entrega, calidad y satisfacción del cliente. Deben ligarse a mejoras concretas y mostrar causa y efecto entre conductas y resultados.", "22-23"),
    d("Resultados: presentación", "Datos semanales o mensuales (trimestrales si hace falta), con título, meta, referencia, dirección de la mejora y leyenda. Se explican las desviaciones importantes.", "23"),
    d("Organigrama", "Estructura, roles y reportes claros. Se recomienda el número de personas por líder y gerente; las fotos son opcionales.", "24"),
    d("Revisión de elegibilidad", "Revisa que el material esté completo y alineado; no es la APA. Se puede corregir y reenviar sin costo durante un año.", "24"),
    d("Idioma", "El informe y sus gráficas van en inglés. Las fotos de letreros no se traducen, salvo que no se entiendan.", "26, 56"),
    d("Confidencialidad", "Evitar datos confidenciales. Los examinadores firman un acuerdo; se puede pedir otro, solo a nombre de cada examinador y sin incluir al Instituto ni a la universidad.", "28"),
  ],
  "Informe de Transformación Cultural": [
    d("Formato", "PDF, inglés, máximo 50 páginas, 8.5 × 11 pulgadas, letra con serifa de 11 puntos, espacio sencillo e imágenes legibles.", "26"),
    d("a. Historia", "Origen, cómo se conocieron los principios, evolución de la cultura, visión, conductas ideales deseadas y rumbo estratégico.", "26"),
    d("b. Propósito y alineación", "Para qué existe la organización, cómo se alinean sistemas y acciones, cómo conectan los líderes a la gente con el propósito y cómo influye en las decisiones.", "27"),
    d("c. Revisión de Shingo Insight", "Fortalezas, oportunidades y acciones para responder a la encuesta.", "27"),
    d("d. Sistemas y conductas", "Describir el sistema de gestión y cada categoría de sistema clave: propósito, dueño y despliegue, conductas deseadas, diseño, KPI y KBI, aprendizaje y mejora, y maduración. Máximo 1 página por sistema, por dimensión y en orden alfabético.", "27"),
    d("Cuándo entregarlo", "Después de revisar y atender los resultados de Shingo Insight.", "31-32"),
  ],
  "Encuesta Shingo Insight": [
    d("Qué es", "Encuesta en línea, anónima y obligatoria sobre conductas y cultura según el Modelo Shingo.", "25, 30"),
    d("Formato", "Unas 65 afirmaciones y 15 minutos; disponible en muchos idiomas y dispositivos.", "31"),
    d("Muestra", "Se calcula por líderes, gerentes y miembros para un nivel de confianza de 95%, con participación de todas las áreas.", "31"),
    d("Vigencia", "Sirve si se hizo dentro del año anterior; el informe se considera vigente 12 meses.", "18, 30-31"),
    d("Resultados", "El informe tarda unas 2 semanas y se revisa en una reunión.", "31"),
    d("Cómo leerla", "Buscar patrones, comparar roles, atender muchos \"no sé\" o \"no aplica\", leer los comentarios y contrastar con otras fuentes.", "32"),
    d("Repetición", "Una aplicación gratuita al año durante 5 años.", "32"),
  ],
  "Examinadores y visita en sitio": [
    d("Conflicto de interés", "La organización revisa la lista de posibles examinadores. No participan proveedores, competidores, clientes ni exempleados.", "34"),
    d("Fechas", "Proponer 3 fechas en semanas distintas, por lo general entre 45 y 60 días después del aviso.", "36"),
    d("Logística", "El Instituto reserva los vuelos. La organización paga el hotel y, fuera de EE. UU., organiza el transporte terrestre.", "37"),
    d("Qué hacen", "Observan procesos y hablan con líderes, gerentes y miembros con preguntas abiertas y observación directa.", "37"),
    d("Qué evalúan", "Conductas y resultados que producen los sistemas, no solo las herramientas. En conductas: frecuencia, intensidad, duración, alcance y rol. En resultados: estabilidad, tendencia/nivel, alineación y mejora.", "37"),
    d("Intérpretes", "Uno externo por cada examinador que no hable el idioma, en la revisión virtual y en toda la visita. No pueden ser empleados.", "35, 54, 56"),
  ],
  "Cómo se evalúa y califica": [
    d("No es lista de verificación", "Los criterios son ejemplos. Una organización puede no tenerlos todos o mostrar conductas y sistemas que no aparecen.", "38"),
    d("Consenso", "Los examinadores acuerdan el nivel comparando lo observado con las conductas ideales y los cinco lentes.", "47"),
    d("Tope del rango", "Lo que cumple los descriptores de un nivel puntúa en el tope de su rango.", "45-46"),
    d("Preguntas por lente", "Frecuencia: qué tan seguido se ve. Duración: si es nueva o lleva años. Intensidad: qué tan arraigada e importante es. Alcance: cuántas personas y áreas la muestran. Rol: quién la muestra y cómo.", "47"),
    d("Informe de retroalimentación", "Describe las brechas frente a lo ideal; llega unos 30 días después de la visita.", "48"),
    d("Puntaje entregado", "Se entrega un rango dentro del nivel (por ejemplo, nivel 3 alto). No se dan puntajes exactos.", "48"),
  ],
  "Volver a participar y addendum": [
    d("Quién puede", "Quien no obtuvo reconocimiento, tras un año como mínimo; o quien tiene Bronze o Silver y quiere mostrar mejoras.", "53"),
    d("Espera recomendada", "2 años entre participaciones.", "35, 53"),
    d("Qué se entrega", "Solicitud marcada como nueva participación, resultados nuevos e informe actualizado.", "53-54"),
    d("Addendum", "Solo después de una APA sin visita y con el informe recibido. Máximo 20 páginas en PDF, dentro del año del paquete original, con lo omitido o mal explicado. No garantiza la visita.", "54"),
  ],
  "Preparación y responsabilidades": [
    d("Talleres", "Hay seis: Discover Excellence, Systems Design, Cultural Enablers, Continuous Improvement, Enterprise Alignment y Build Excellence. Los imparten afiliados con licencia; se recomiendan al menos los dos primeros.", "15"),
    d("Afiliados", "Un afiliado con licencia puede ayudar a valorar la madurez antes de solicitar.", "16"),
    d("Material complementario", "El Shingo Model Booklet define cada principio y da ejemplos de conductas.", "28"),
    d("Después del reconocimiento", "Recibir visitas, organizar talleres, enviar un video de 3 a 5 minutos de un sistema ejemplar, promover examinadores y participar en redes con aprobación.", "51"),
    d("Beneficios reportados", "La guía reúne resultados de participantes en las cinco categorías. Son casos de otras empresas: no sirven como meta ni como promesa.", "4-5"),
    d("Contacto", "Los datos del equipo de evaluación y de Shingo Insight están en la guía.", "57"),
  ],
};

/** Puntos donde la guía da dos datos distintos o deja un caso sin resolver. */
export const POR_CONFIRMAR: Dato[] = [
  d("Entidad de exactamente 250 personas", "La definición la trata como pequeña, pero la tabla de cuotas dice \"menos de 250\" y \"más de 250\".", "17-18"),
  d("Plazo de la visita", "El resumen dice de 45 a 120 días después del aviso; el detalle dice de 45 a 60, ampliable.", "12, 36"),
  d("Puntos por nivel de reconocimiento", "La guía no da puntos mínimos para Bronze, Silver ni Prize.", "8-11, 47-48"),
  d("Niveles 2 y 4 de resultados", "La escala los deja sin descriptores.", "46"),
];

export const PRINCIPIOS_EN: Record<string, string> = {
  P01: "Respect Every Individual", P02: "Lead with Humility", P03: "Seek Perfection", P04: "Embrace Scientific Thinking",
  P05: "Focus on Process", P06: "Assure Quality at the Source", P07: "Flow and Pull Value", P08: "Think Systemically",
  P09: "Create Constancy of Purpose", P10: "Create Value for the Customer",
};
/** Nombre en inglés de los 28 benchmarks, por id. */
export const BENCHMARKS_EN = [
  "Support", "Recognize", "Community", "Servant Leadership", "Courage", "Empower", "Mindset", "Structure", "Reflect", "Analyze",
  "Collaborate", "Understand", "Design", "Attribution", "Mistake-proof", "Ownership", "Connect", "Uninterrupted", "Demand",
  "Eliminate", "Optimize", "Impact", "Align", "Clarify", "Communicate", "Relate", "Value", "Measure",
];
/** Página de los principios en la edición v11.2026. */
export const PAG_PRINCIPIO: Record<string, number> = {
  P01: 40, P02: 40, P03: 41, P04: 41, P05: 41, P06: 42, P07: 42, P08: 43, P09: 43, P10: 43,
};
/** Todos los ejemplos de conductas ideales de la guía, resumidos uno por uno (págs. 40-43). */
export const CONDUCTAS_DETALLE: Record<string, string[]> = {
  P01: ["se invierte en el crecimiento de todos", "importa el desarrollo personal", "se valoran opiniones y esfuerzo", "reconocimiento frecuente y oportuno",
    "recompensas justas", "riesgos corregidos antes del accidente", "trato digno entre todos", "confianza para hablar con la gerencia", "menos daño ambiental"],
  P02: ["los líderes apoyan a su gente", "hay herramientas y apoyo para cumplir", "se aprende unos de otros", "la organización pide ideas para mejorar",
    "los gerentes piden ideas a su gente", "capacitación para decidir bien", "confianza para decidir en el propio rol"],
  P03: ["se mejora lo ya mejorado", "el error enseña", "se mejora antes de que haya un problema", "se revisa el trabajo con regularidad", "se mejora con método"],
  P04: ["solución de problemas a diario", "método paso a paso", "se corrige la causa raíz", "los datos confirman si una idea funciona",
    "quien hace el trabajo participa en toda la mejora", "se usa información interna y externa"],
  P05: ["datos y observación directa", "lo anormal se nota", "procesos que hacen visible el desperdicio", "se estudia la variación",
    "primero se revisa el proceso, no a la persona", "se verifica si había estándar y si se siguió"],
  P06: ["procesos que previenen errores", "se detiene el proceso para hallar la causa", "la calidad es trabajo de todos", "apertura sobre los problemas",
    "se sabe qué es buena calidad", "se sabe cómo la calidad propia afecta a otros"],
  P07: ["sistemas hechos para fluir", "programación con menos desperdicio", "materiales y recursos según la demanda", "se mide el tiempo de entrega",
    "se acorta la entrega quitando desperdicio", "eliminar desperdicio es parte del día"],
  P08: ["se conoce qué limita el ritmo del proceso", "se considera el efecto en otras áreas", "se documentan las interacciones", "se sabe cómo las mejoras afectan al conjunto"],
  P09: ["el propósito guía las acciones", "metas ligadas a las de la organización", "constancia durante el cambio", "se sabe qué representa la organización",
    "los líderes comunican el propósito a todos", "cada quien sabe cómo aporta", "los líderes aclaran metas y problemas del día"],
  P10: ["oportunidades de trato con clientes", "se busca entender qué esperan", "sistemas que aclaran lo que quiere el cliente", "retroalimentación rápida",
    "se conoce el desempeño mientras se trabaja", "se mide lo que más le importa al cliente"],
};

/** Texto compacto para responder dudas del proceso en el chat del asistente. */
export const TEXTO_PROCESO = `PROCESO DEL SHINGO CHALLENGE (Guidelines v11.2026; cita la página al responder)
${Object.entries(PROCESO).map(([k, v]) => `${k}:\n${v.map((x) => `- ${x.tema}: ${x.dato} (pág. ${x.pag})`).join("\n")}`).join("\n")}
Por confirmar con el Shingo Institute (no lo resuelvas):
${POR_CONFIRMAR.map((x) => `- ${x.tema}: ${x.dato} (pág. ${x.pag})`).join("\n")}`;
