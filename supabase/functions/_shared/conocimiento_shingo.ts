// Base de conocimiento permanente del agente Shingo de Lensys.
//
// Sale de tres referencias que el consultor NO vuelve a cargar y que NO se
// reanalizan en cada diagnóstico. Es independiente de los documentos de las
// empresas: aquí nunca va información de un cliente.
//
// Para actualizarla (por ejemplo, con una nueva edición de las Guidelines) se
// cambia este archivo y se sube VERSION_CONOCIMIENTO: los documentos ya
// analizados se vuelven a leer con la versión nueva en el siguiente análisis.
//
// Las páginas citadas son las del archivo PDF (no la numeración impresa).

export const VERSION_CONOCIMIENTO = "shingo-v16.0-2026.1";

export const REFERENCIAS = [
  { clave: "guidelines", titulo: "Shingo Challenge Guidelines (Shingo Model v16.0, mayo de 2026)",
    archivo: "shingo_guidelines.pdf", sha256: "3ca1684c042987684b57d70ddbc26ed6ba0e22514aa971923da46789144a9306",
    uso: "Principios, dimensiones, benchmarks, sistemas clave, medidas de resultados, escalas de evaluación y requisitos." },
  { clave: "lentes_resultados", titulo: "Escala de evaluación de resultados (lentes de madurez)",
    archivo: "lentes_madurez_resultados.jpeg", sha256: "23d894273d739c3cf23642034dd3634e4a615cfbe64db5333d164b3006a70392",
    uso: "Lentes de estabilidad, tendencia/nivel, alineación y mejora para leer los resultados." },
  { clave: "solicitud", titulo: "Solicitud de información previa (Lensys)",
    archivo: "SOLICITUD_INFORMACION_PREVIA.pdf", sha256: "90423f7d9d4e40456c3d855da1abc2b137db82b9b15f3e404ca0ff9e9ac52e60",
    uso: "Matriz de requisitos con la que se arma el checklist documental." },
] as const;

/**
 * Huellas de las copias conocidas de las referencias. Si alguien sube una como
 * documento de una empresa, se reconoce y no se lee como evidencia.
 */
export const HUELLAS_REFERENCIA: ReadonlySet<string> = new Set([
  ...REFERENCIAS.map((r) => r.sha256),
  // Shingo Challenge Guidelines v11.2026: original y dos copias traducidas.
  "08c16d0fd4eb66ea24651ed42005de0e3cc3d8944efc1284f12bf34f7835d478",
  "cd2c11e2d67eba5d7f2d15f8d7de7ef55e6f6488b8e89c723385b9181ce19ea9",
  "98aa2b2f42f7f17665c22ae6cd9b8765dfe6d3c5abab36ae1ea432dbbdf5d501",
]);
/** Cómo se muestra en la app un documento que es una de las referencias. */
export const LEIDO_REFERENCIA = "guía de referencia: ya está en la base del asistente, no hace falta subirla";

/** Puntos que las referencias no resuelven: el agente los marca, no los completa. */
export const AMBIGUEDADES = [
  "La escala de resultados no trae descriptores para los niveles 2 (21–40%) y 4 (61–80%): cualquier lectura intermedia requiere validación del consultor.",
  "Las Guidelines nombran los comportamientos ideales como ejemplos, no como lista de verificación: que falte uno no es por sí solo una brecha.",
  "Las definiciones completas de cada principio están en el Shingo Model Booklet, que no forma parte de las referencias.",
  "La solicitud de información no asigna clave a la logística de la visita (sección 5): las claves L1–L5 son internas de Lensys.",
];

// ================================================================ modelo
export const DIMENSIONES = {
  D1: { nombre: "Habilitadores culturales", puntos: 250, pesos: { ejecutivos: 0.35, gerentes: 0.40, miembros: 0.25 } },
  D2: { nombre: "Mejora continua", puntos: 350, pesos: { ejecutivos: 0.33, gerentes: 0.33, miembros: 0.34 } },
  D3: { nombre: "Alineación empresarial", puntos: 200, pesos: { ejecutivos: 0.40, gerentes: 0.35, miembros: 0.25 } },
} as const; // Guidelines, pág. 53 (hoja de puntaje); Resultados = 200.
export type DimId = keyof typeof DIMENSIONES;
export const ROLES = ["ejecutivos", "gerentes", "miembros"] as const;
export type Rol = (typeof ROLES)[number];

export const PRINCIPIOS: Record<string, [string, DimId]> = {
  P01: ["Respetar a cada individuo", "D1"], P02: ["Liderar con humildad", "D1"],
  P03: ["Buscar la perfección", "D2"], P04: ["Abrazar el pensamiento científico", "D2"],
  P05: ["Enfocarse en el proceso", "D2"], P06: ["Asegurar la calidad en la fuente", "D2"],
  P07: ["Mejorar el flujo y jalón de valor", "D2"], P08: ["Pensar sistémicamente", "D3"],
  P09: ["Crear constancia de propósito", "D3"], P10: ["Crear valor para el cliente", "D3"],
};

// Ejemplos de conductas ideales por principio, resumidos (Guidelines, págs. 46–49).
export const CONDUCTAS_IDEALES: Record<string, string> = {
  P01: "se invierte en el crecimiento de todos; el reconocimiento es oportuno y justo; los riesgos se corrigen antes del accidente; se puede hablar con la dirección sin temor; se reduce el daño ambiental",
  P02: "los líderes apoyan y dan herramientas; se piden ideas a la gente; hay capacitación para decidir bien y confianza para decidir en el propio rol",
  P03: "se mejora incluso lo ya mejorado; el error es aprendizaje; se actúa antes del problema; se revisa el trabajo con un método estructurado",
  P04: "todos usan solución de problemas a diario, paso a paso y hasta la causa raíz; las ideas se prueban con datos; participa quien hace el trabajo",
  P05: "se entiende el trabajo con datos y observación directa; lo anormal y el desperdicio se ven; se estudia la variación; se revisa el proceso y el estándar antes que a la persona",
  P06: "los procesos previenen errores y se detienen para hallar la causa; la calidad es tarea de todos; se sabe qué es buena calidad y cómo afecta a otros",
  P07: "el trabajo fluye y se programa según la demanda; se mide el tiempo de entrega y se acorta eliminando desperdicio a diario",
  P08: "se conoce la restricción del proceso; se considera el efecto de las mejoras en otras áreas; están documentadas las interacciones",
  P09: "las metas se conectan con el propósito y se sostienen en el cambio; todos saben cómo aporta su trabajo; los líderes comunican metas y problemas del día",
  P10: "hay contacto con clientes y se conoce lo que esperan; la retroalimentación llega rápido; se mide lo que más les importa",
};

// id, nombre en la app, principio, definición corta
export const BENCHMARKS: [number, string, string, string][] = [
  [1, "Soporte", "P01", "La organización invierte en que cada persona crezca y desarrolle su potencial."],
  [2, "Reconocimiento", "P01", "Se agradece y reconoce a tiempo el aporte de cada persona."],
  [3, "Comunidad", "P01", "Lugar de trabajo física y emocionalmente seguro, y cuidado del entorno y del medio ambiente."],
  [4, "Liderazgo de Servidor", "P02", "El líder pone primero las necesidades de su equipo y lo apoya para que tenga éxito."],
  [5, "Valorar", "P02", "Admitir errores y debilidades propias y aprender de los demás sin miedo."],
  [6, "Empoderar", "P02", "Delegar decisiones al nivel adecuado y confiar en quien hace el trabajo."],
  [7, "Mentalidad", "P03", "Cuestionar el 'siempre se ha hecho así' y seguir mejorando lo ya mejorado."],
  [8, "Estructura", "P03", "Mejorar con un método (PDCA, A3, Kaizen), no de forma improvisada."],
  [9, "Reflexionar", "P04", "Decidir después de analizar a fondo el problema y aprender de lo ocurrido."],
  [10, "Análisis", "P04", "Probar ideas y decidir con datos y hechos, no con opiniones."],
  [11, "Colaborar", "P04", "Pedir y usar las ideas de quienes están más cerca del trabajo."],
  [12, "Comprender", "P05", "Ir al gemba a observar el proceso real antes de opinar o decidir."],
  [13, "Diseño", "P05", "Diseñar los procesos para que el desperdicio no ocurra o se haga visible."],
  [14, "Atribución", "P05", "Ante un problema, revisar primero el proceso y el estándar, no culpar a la persona."],
  [15, "A Prueba de Errores", "P06", "Procesos que evitan el error o lo detectan y detienen al instante."],
  [16, "Propiedad", "P06", "Cada persona se siente dueña de la calidad de su trabajo."],
  [17, "Conectar", "P06", "Cada persona entiende cómo su trabajo afecta al siguiente proceso."],
  [18, "Ininterrumpido", "P07", "El trabajo fluye sin esperas ni paros entre pasos."],
  [19, "Demanda", "P07", "Producir solo lo que el cliente pide, cuando lo pide."],
  [20, "Eliminar", "P07", "Buscar y quitar desperdicios como parte del trabajo diario."],
  [21, "Optimizar", "P08", "Mejorar mi área sin perjudicar a otras; pensar en el sistema completo."],
  [22, "Impacto", "P08", "Saber cómo mi trabajo y mis cambios afectan a otras áreas."],
  [23, "Alinear", "P09", "El propósito guía las decisiones y las metas de todos."],
  [24, "Aclarar", "P09", "Todos entienden para qué existe la empresa y qué aporta a la sociedad."],
  [25, "Comunicar", "P09", "El propósito y las metas se comunican y se notan en el día a día."],
  [26, "Relación", "P10", "Mantener relación cercana con clientes para anticipar sus necesidades."],
  [27, "Valor", "P10", "Saber qué valora realmente el cliente y compartirlo con toda la organización."],
  [28, "Medida", "P10", "Medir el avance contra los objetivos para saber dónde estamos."],
];

export const CATEGORIAS_SISTEMA = [
  "Seguridad y salud", "Trabajo estandarizado del líder", "Desarrollo de personas", "Reconocimiento",
  "Reclutamiento e incorporación", "Sociedad y medio ambiente", "Generación e implementación de ideas", "Innovación",
  "Automatización inteligente", "Solución de problemas", "Gestión visual", "Evaluación (auditorías)", "Comunicación",
  "Medición y reportes", "Despliegue de la estrategia", "Desarrollo de proveedores", "Voz del cliente",
];

// Lo que las Guidelines piden explicar de cada sistema (pág. 32).
export const PREGUNTAS_SISTEMA = [
  "propósito y prioridades que apoya", "dueño, participantes y dónde está desplegado", "comportamientos que crea o refuerza",
  "diseño: estándares, rutinas y ciclos de retroalimentación", "KPI y KBI que muestran si logra lo que busca",
  "cómo aprende y mejora", "evidencia de su maduración en el tiempo",
];

export const CATEGORIAS_RESULTADO = [
  "Seguridad, ambiente y moral", "Finanzas, costo y productividad", "Entrega", "Calidad", "Satisfacción del cliente",
];
// Medidas fuertemente recomendadas / de apoyo (Guidelines, pág. 50).
export const MEDIDAS_RESULTADO: Record<string, { recomendadas: string; apoyo: string }> = {
  "Seguridad, ambiente y moral": { recomendadas: "ideas por colaborador y su implementación, casi accidentes, encuesta de confianza, rotación",
    apoyo: "accidentes registrables, residuos, reciclaje, emisiones, energía, uso de talento de alto potencial, sucesión" },
  "Finanzas, costo y productividad": { recomendadas: "productividad del efectivo (flujo de caja), márgenes por flujo de valor, vueltas de inventario",
    apoyo: "costo y horas por unidad, productividad laboral, de activos y de energía, estructura de costos, uso de recursos, ROI, ingreso por hora, mantenimiento preventivo" },
  "Entrega": { recomendadas: "entregas completas y a tiempo a la fecha pedida, tiempo total de entrega, tiempo de ciclo del proceso",
    apoyo: "tiempo de proveedor, fletes urgentes, embarques perdidos, pedidos atrasados, disponibilidad, respuesta en garantía" },
  "Calidad": { recomendadas: "calidad al cliente (entregas sin defecto), rendimiento a la primera o retrabajo",
    apoyo: "calidad interna, scrap, costo de la calidad, variación del proceso, devoluciones, calidad de proveedores, garantías" },
  "Satisfacción del cliente": { recomendadas: "participación de mercado, encuestas a clientes",
    apoyo: "éxito de productos nuevos, contratos nuevos, retención, NPS, participación en programas, intención de compra" },
};

// ================================================================ lentes
// Escala de comportamientos (Guidelines, pág. 51).
export const LENTES_COMPORTAMIENTO: Record<string, string[]> = {
  Frecuencia: ["infrecuente, raro", "por evento, irregular", "frecuente, común", "consistente, predominante", "constante, uniforme"],
  Duración: ["iniciado, sin desarrollar", "experimental, formativo", "repetible, predecible", "establecido, estable", "arraigado en la cultura, maduro"],
  Intensidad: ["apático, indiferente", "aparente, compromiso individual", "moderado, compromiso local", "persistente, compromiso amplio", "tenaz, compromiso total"],
  Alcance: ["aislado, solución puntual", "en silos, flujo de valor interno", "sobre todo operaciones, flujo funcional", "varios procesos de negocio, flujo integrado", "toda la empresa, flujo extendido"],
  Rol: ["líderes apagando incendios; gerentes a resultados a toda costa; miembros solo hacen su trabajo",
    "líderes enterados pero no involucrados; gerentes delegan en especialistas; miembros invitados a veces",
    "líderes dan dirección y apoyan; gerentes desarrollan sistemas; miembros capacitados y en proyectos",
    "líderes participan y alinean principios y sistemas; gerentes diseñan sistemas para impulsar conductas; miembros mejoran a diario su área",
    "líderes arraigan los principios y los revisan; gerentes mejoran sistemas para acercar conductas a los principios; miembros entienden el porqué y lideran mejoras"],
};

// Escala de resultados (imagen de lentes; igual a Guidelines, pág. 52).
// null = la referencia deja la celda vacía: no se completa con suposiciones.
export const LENTES = ["Estabilidad", "Tendencia y nivel", "Alineación", "Mejora"] as const;
export const LENTES_RESULTADO: Record<(typeof LENTES)[number], (string | null)[]> = {
  "Estabilidad": [
    "poca o nula evidencia de estabilidad y predictibilidad; se empieza a implementar", null,
    "ha empezado a estabilizarse y a ser predecible; madurez en construcción; todos los niveles se sienten cómodos con las medidas", null,
    "estable, predecible, de largo plazo y maduro"],
  "Tendencia y nivel": [
    "nivel bajo y tendencia pobre; poca o nula evidencia de metas y de comparación externa", null,
    "mejora moderada del nivel; comparación contra la industria; tendencias de positivas a planas con algunos retrocesos", null,
    "nivel de clase mundial; la comparación eleva siempre la vara y es por proceso, no por industria; tendencia positiva con muy pocas anomalías y sobre lo esperado"],
  "Alineación": [
    "medidas aisladas y de uso inconsistente; poca alineación; silos fuertes", null,
    "medidas alineadas en operaciones y en algunas otras áreas; los silos empiezan a caer; se trabaja hacia toda la empresa", null,
    "todas las medidas se alinean con las metas corporativas hasta el nivel más bajo; flujo de valor extendido; sin silos"],
  "Mejora": [
    "poca o nula retroalimentación sistemática; es esporádica; poca evidencia de metas (algo en operaciones)", null,
    "retroalimentación regular en algunas áreas; muchas áreas fuera de operaciones tienen proceso para fijar metas", null,
    "retroalimentación rutinaria a quien corresponde y en todas las áreas; casi todas tienen metas realistas y retadoras"],
};

// ================================================================ matriz de requisitos
export interface Requisito { clave: string; grupo: string; nombre: string; detalle: string; prioridad: "A" | "B" }
const g = (grupo: string, filas: [string, string, string, "A" | "B"][]): Requisito[] =>
  filas.map(([clave, nombre, detalle, prioridad]) => ({ clave, grupo, nombre, detalle, prioridad }));
export const REQUISITOS: Requisito[] = [
  ...g("Información global", [
    ["G1", "Propósito, misión, visión, valores y comportamientos esperados", "Documento vigente y cómo se comunica.", "A"],
    ["G2", "Plan estratégico y su despliegue", "Objetivos, iniciativas y cómo bajan a áreas y niveles.", "A"],
    ["G3", "Organigrama con personas por director y gerente", "Estructura, responsables y número de personas.", "A"],
    ["G4", "Historia de la transformación", "Inicio, etapas, logros y situación actual de la mejora.", "A"],
    ["G5", "Tablero de resultados o Balanced Scorecard", "KPI con meta e historia.", "A"],
    ["G6", "Inventario de sistemas corporativos", "Una ficha por sistema.", "A"],
    ["G7", "Encuesta de cultura, clima o compromiso", "Metodología, población, muestra, fecha y resultados.", "A"],
    ["G8", "Políticas de gestión de personas", "Reclutamiento, inducción, desarrollo y reconocimiento.", "B"],
    ["G9", "Seguridad, salud y sostenibilidad", "Políticas, programas e informes.", "B"],
    ["G10", "Comunicación interna", "Medios, frecuencia y ejemplos.", "B"],
    ["G11", "Voz del cliente y desarrollo de proveedores", "Cómo se escucha y se desarrolla.", "B"],
    ["G12", "Auditorías, certificaciones y diagnósticos previos", "Informes y planes de acción.", "B"],
    ["G13", "Contactos", "Responsables de la información y de la visita.", "A"],
  ]),
  ...g("Resultados corporativos", [
    ["RC1", "Seguridad, ambiente y moral (corporativo)", "Serie de 3 años con meta, unidad y sentido.", "A"],
    ["RC2", "Finanzas, costo y productividad (corporativo)", "Serie de 3 años con meta, unidad y sentido.", "A"],
    ["RC3", "Entrega (corporativo)", "Serie de 3 años con meta, unidad y sentido.", "B"],
    ["RC4", "Calidad (corporativo)", "Serie de 3 años con meta, unidad y sentido.", "B"],
    ["RC5", "Satisfacción del cliente (corporativo)", "Serie de 3 años con meta, unidad y sentido.", "A"],
  ]),
  ...g("Información por unidad", [
    ["U1", "Perfil de la unidad", "Productos, procesos, turnos y clientes.", "A"],
    ["U2", "Plantilla por nivel, área y turno", "Base para la muestra de entrevistas.", "A"],
    ["U3", "Organigrama de la unidad", "Líderes, gerentes y personas a cargo.", "A"],
    ["U4", "Mapa de procesos o VSM", "Flujo de valor de la unidad.", "A"],
    ["U5", "Inventario de sistemas locales con ficha", "Propósito, responsable, comportamientos, funcionamiento, KPI/KBI, mejora y soporte.", "A"],
    ["U6", "Iniciativas de mejora de los últimos 3 años", "Qué se hizo, resultado y sostenimiento.", "B"],
    ["U7", "Ejemplos de estándares y rutinas", "Trabajo estándar, tableros y juntas.", "B"],
    ["U8", "Ideas recibidas e implementadas", "Datos por mes y por persona.", "B"],
  ]),
  ...g("Resultados por unidad", [
    ["RU1", "Seguridad, ambiente y moral (unidad)", "Serie mensual de 3 años con meta, unidad y sentido.", "A"],
    ["RU2", "Finanzas, costo y productividad (unidad)", "Serie mensual de 3 años con meta, unidad y sentido.", "A"],
    ["RU3", "Entrega (unidad)", "Serie mensual de 3 años con meta, unidad y sentido.", "A"],
    ["RU4", "Calidad (unidad)", "Serie mensual de 3 años con meta, unidad y sentido.", "A"],
    ["RU5", "Satisfacción del cliente (unidad)", "Serie mensual de 3 años con meta, unidad y sentido.", "B"],
  ]),
  // Sección 5 de la solicitud. Las claves L son internas (la solicitud no las numera).
  ...g("Logística de la visita", [
    ["L1", "Coordinador local", "Persona de enlace para la visita.", "A"],
    ["L2", "Lista de personas para entrevistas", "Por nivel, área y turno.", "A"],
    ["L3", "Requisitos de acceso y seguridad", "Equipo, permisos e inducción.", "A"],
    ["L4", "Sala, turnos y reuniones diarias", "Horarios de juntas y cambios de turno.", "A"],
    ["L5", "Transporte", "Traslados entre sedes.", "B"],
  ]),
];
export const CRITERIOS_SOLICITUD = `Criterios de la solicitud: los resultados se piden mensuales de 3 años (trimestral sirve si no hay mensual), con meta, unidad y sentido de la mejora. Si la empresa declara que algo no existe, es un dato útil, pero no una entrega: el requisito queda No entregado y se anota "la empresa indica que no existe". Prioridad A = indispensable antes de la visita; B = deseable. Lo corporativo (RC) no sustituye lo de la unidad (RU).`;

// ================================================================ texto para el agente
export const TEXTO_CONOCIMIENTO = `BASE DE CONOCIMIENTO SHINGO (${VERSION_CONOCIMIENTO})

Fundamento: los resultados sostenibles dependen de cuánto se alinea la cultura con los principios. Los principios guían la conducta ideal; los sistemas impulsan las conductas; las herramientas habilitan a los sistemas; las conductas producen los resultados, y los resultados confirman o ajustan lo anterior. Se evalúan conductas y resultados, no la presencia de herramientas. Las relaciones entre principios, conductas y sistemas se traslapan y es normal.

Dimensiones y principios: ${Object.entries(PRINCIPIOS).map(([k, v]) => `${k} ${v[0]} (${v[1]} ${DIMENSIONES[v[1]].nombre})`).join("; ")}. D4 = Resultados.
Conductas ideales (ejemplos, no lista de verificación):
${Object.entries(CONDUCTAS_IDEALES).map(([k, v]) => `${k}: ${v}`).join("\n")}
Comportamientos benchmark (id, nombre, principio, definición):
${BENCHMARKS.map((b) => `${b[0]}. ${b[1]} (${b[2]}): ${b[3]}`).join("\n")}

Sistemas clave: D1 ${CATEGORIAS_SISTEMA.slice(0, 6).join(", ")}; D2 ${CATEGORIAS_SISTEMA.slice(6, 11).join(", ")}; D3 ${CATEGORIAS_SISTEMA.slice(11).join(", ")}.
De cada sistema importa: ${PREGUNTAS_SISTEMA.join("; ")}. KPI = indicador de resultado; KBI = indicador de comportamiento (mide si la conducta deseada ocurre).

Roles: ejecutivos (líderes y directivos), gerentes (mandos medios), miembros (miembros del equipo y operativos).

Resultados (en este orden) con medidas fuertemente recomendadas y de apoyo:
${CATEGORIAS_RESULTADO.map((c) => `- ${c}: ${MEDIDAS_RESULTADO[c].recomendadas}. Apoyo: ${MEDIDAS_RESULTADO[c].apoyo}.`).join("\n")}
Se esperan 3 años o más de datos propios de la entidad evaluada, con metas, desviaciones explicadas y relación causa-efecto entre conductas, sistemas y resultados.

Lentes de comportamiento (niveles 1 a 5):
${Object.entries(LENTES_COMPORTAMIENTO).map(([k, v]) => `- ${k}: ${v.map((t, i) => `${i + 1}) ${t}`).join("; ")}`).join("\n")}
Lentes de resultados (la referencia solo describe los niveles 1, 3 y 5):
${LENTES.map((k) => `- ${k}: ${LENTES_RESULTADO[k].map((t, i) => t && `${i + 1}) ${t}`).filter(Boolean).join("; ")}`).join("\n")}

Metodología: fortaleza = práctica con evidencia de que acerca conductas o resultados a lo ideal; oportunidad o debilidad = distancia entre lo existente y lo ideal; inconsistencia = documentos o datos que se contradicen; brecha de información = falta lo necesario para concluir.

Puntos ambiguos (márcalos como "requiere validación", no los resuelvas):
${AMBIGUEDADES.map((a) => `- ${a}`).join("\n")}`;
