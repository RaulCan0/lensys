/// Prerreporte documental que arma el agente Shingo con los documentos de la
/// empresa. Es preliminar: no tiene puntuaciones ni se mezcla con la
/// evaluación oficial.
///
/// Lee también los prerreportes de la versión anterior (sin `version`). De
/// esos se omiten el pre-score y todo lo que tenía puntaje, y lo que no
/// existía queda vacío.
class Prerreporte {
  Prerreporte(this.datos);

  final Map<String, dynamic> datos;

  static List<Map<String, dynamic>> _lista(Object? x) => [
    for (final e in (x is List ? x : const []))
      if (e is Map) e.cast<String, dynamic>(),
  ];
  static List<String> _textos(Object? x) => [
    for (final e in (x is List ? x : const []))
      if ('$e'.trim().isNotEmpty) '$e',
  ];
  static Map<String, dynamic> _mapa(Object? x) =>
      x is Map ? x.cast<String, dynamic>() : const {};

  /// true si lo generó la versión anterior del análisis.
  bool get anterior => ((datos['version'] as num?) ?? 1) < 2;

  DateTime? get generado => DateTime.tryParse('${datos['generado']}');
  String get aviso =>
      anterior ? _avisoGeneral : '${datos['aviso'] ?? _avisoGeneral}';
  static const _avisoGeneral =
      'Prerreporte preliminar basado solo en documentos. No es la evaluación '
      'oficial Shingo ni asigna puntuaciones. Todo debe validarse en la '
      'visita presencial.';

  /// Documentos leídos, con su tipo, claves de la solicitud y si se usaron.
  late final List<Map<String, dynamic>> documentos =
      anterior
          ? [
            for (final d in _lista(datos['documentos_analizados']))
              if (d['nombre'] != 'Aviso') d,
          ]
          : _lista(datos['documentos']);
  late final List<String> avisos =
      anterior
          ? [
            for (final d in _lista(datos['documentos_analizados']))
              if (d['nombre'] == 'Aviso') '${d['leido']}',
          ]
          : _textos(datos['avisos']);

  late final List<Map<String, dynamic>> checklist = [
    for (final c in _lista(datos['checklist']))
      {
        ...c,
        'estado': switch (c['estado']) {
          'Entregado' => 'Completo',
          'Parcial' => 'Incompleto',
          final e => e,
        },
        'requisito': c['requisito'] ?? _requisitos['${c['clave']}'],
        'motivo': c['motivo'] ?? c['evidencia'] ?? '',
      },
  ];

  late final List<Map<String, dynamic>> sistemas = [
    for (final s in _lista(datos['sistemas']))
      {
        ...s,
        'proposito': s['proposito'] ?? s['objetivo'] ?? '',
        'funcionamiento':
            s['funcionamiento'] ??
            [
              s['estandares'],
              s['informes'],
              s['retroalimentacion'],
              s['cadencia'],
            ].where((x) => '${x ?? ''}'.trim().isNotEmpty).join('. '),
        'falta': s['falta'] ?? s['gap'] ?? '',
        'kpi': _indicadoresDe(s['kpi']),
        'kbi': _indicadoresDe(s['kbi']),
      },
  ];

  /// KPI o KBI de un sistema: lista de {nombre, descripcion}, o el texto
  /// suelto de la versión anterior.
  static List<Map<String, dynamic>> _indicadoresDe(Object? x) =>
      x is String
          ? [
            if (x.trim().isNotEmpty) {'nombre': x, 'descripcion': ''},
          ]
          : _lista(x);

  /// Nombres de los KPI o KBI ([tipo]) de un sistema: los de su ficha y los
  /// que otros documentos relacionan con él.
  List<String> indicadoresDe(Map<String, dynamic> sistema, String tipo) {
    final nombre = _clave(sistema['nombre']);
    final vistos = <String>{};
    final r =
        [
          for (final i in _lista(sistema[tipo.toLowerCase()])) '${i['nombre']}',
          for (final i in _lista(datos['indicadores']))
            if (nombre.isNotEmpty &&
                i['tipo'] == tipo &&
                _clave(i['sistema']) == nombre)
              '${i['indicador']}',
        ].where((x) => _clave(x).isNotEmpty && vistos.add(_clave(x))).toList();
    // La versión anterior solo guardaba si había KBI, no cuáles.
    if (r.isEmpty && tipo == 'KBI' && sistema['kbi_declarados'] == true) {
      return const ['Declarados, sin detalle'];
    }
    return r;
  }

  static String _clave(Object? x) => '${x ?? ''}'.trim().toLowerCase();

  late final List<Map<String, dynamic>> logros = _lista(datos['logros']);
  late final List<Map<String, dynamic>> lentes = _lista(datos['lentes']);
  late final List<Map<String, dynamic>> roles = [
    for (final r in _lista(datos['roles']))
      {...r, 'aspectos': _lista(r['aspectos'])},
  ];

  late final List<Map<String, dynamic>> hallazgos = [
    for (final h in _lista(datos['hallazgos']))
      {...h, 'dimension_id': h['dimension_id'] ?? 'D1-D3'},
  ];
  Map<String, dynamic>? hallazgo(String id) {
    for (final h in hallazgos) {
      if (h['id'] == id) return h;
    }
    return null;
  }

  /// Recomendaciones para la visita, por tema.
  late final List<Map<String, dynamic>> gemba = _lista(datos['gemba']);

  /// Objetivo, contexto y recomendaciones de la visita.
  Map<String, dynamic> get guiaPresencial => _mapa(datos['guia_presencial']);
  List<String> get recomendacionesVisita =>
      _textos(guiaPresencial['recomendaciones']);

  /// Preguntas de entrevista.
  late final List<Map<String, dynamic>> preguntas = _lista(datos['guia']);

  /// Documentos en los que se apoya un elemento: "a.pdf (pág. 3); b.docx".
  static String fuentes(Map<String, dynamic> x) => {
    for (final f in _lista(x['fuentes']))
      '${f['ubicacion'] ?? ''}'.trim().isEmpty
          ? '${f['documento']}'
          : '${f['documento']} (${f['ubicacion']})',
  }.join('; ');
}

/// Nombre de cada clave de la solicitud: los prerreportes anteriores solo
/// guardaron la clave.
const _requisitos = {
  'G1': 'Propósito, misión, visión, valores y comportamientos esperados',
  'G2': 'Plan estratégico y su despliegue',
  'G3': 'Organigrama con personas por director y gerente',
  'G4': 'Historia de la transformación',
  'G5': 'Tablero de resultados o Balanced Scorecard',
  'G6': 'Inventario de sistemas corporativos',
  'G7': 'Encuesta de cultura, clima o compromiso',
  'G8': 'Políticas de gestión de personas',
  'G9': 'Seguridad, salud y sostenibilidad',
  'G10': 'Comunicación interna',
  'G11': 'Voz del cliente y desarrollo de proveedores',
  'G12': 'Auditorías, certificaciones y diagnósticos previos',
  'G13': 'Contactos',
  'RC1': 'Seguridad, ambiente y moral (corporativo)',
  'RC2': 'Finanzas, costo y productividad (corporativo)',
  'RC3': 'Entrega (corporativo)',
  'RC4': 'Calidad (corporativo)',
  'RC5': 'Satisfacción del cliente (corporativo)',
  'U1': 'Perfil de la unidad',
  'U2': 'Plantilla por nivel, área y turno',
  'U3': 'Organigrama de la unidad',
  'U4': 'Mapa de procesos o VSM',
  'U5': 'Inventario de sistemas locales con ficha',
  'U6': 'Iniciativas de mejora de los últimos 3 años',
  'U7': 'Ejemplos de estándares y rutinas',
  'U8': 'Ideas recibidas e implementadas',
  'RU1': 'Seguridad, ambiente y moral (unidad)',
  'RU2': 'Finanzas, costo y productividad (unidad)',
  'RU3': 'Entrega (unidad)',
  'RU4': 'Calidad (unidad)',
  'RU5': 'Satisfacción del cliente (unidad)',
};
