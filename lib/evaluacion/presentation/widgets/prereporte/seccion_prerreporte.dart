import 'package:flutter/material.dart';
import 'package:lensys/evaluacion/data/prediagnostico_repository.dart';
import 'package:lensys/evaluacion/domain/models/empresa.dart';
import 'package:lensys/evaluacion/domain/prerreporte.dart';
import 'package:lensys/evaluacion/presentation/screens/documentos_evaluacion_screen.dart';
import 'package:lensys/evaluacion/presentation/screens/prereporte_anterior_screen.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/hallazgos_pre.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';

const _colorEstado = {
  'Completo': Color(0xFF2E7D32),
  'Incompleto': Color(0xFFB26A00),
  'No entregado': Color(0xFFC0392B),
};
const _fondoSituacion = {
  'Evidencia disponible': Color(0xFFC8E6C9),
  'Solo declarado': Color(0xFFFFF3C4),
  'Requiere validación presencial': Color(0xFFFFE0B2),
  'Sin información': Color(0xFFECEFF1),
};

String _t(Object? x) => '${x ?? ''}'.trim();
String _o(Object? x, String vacio) => _t(x).isEmpty ? vacio : _t(x);

/// Dona de la información que entregó la empresa: completo, incompleto y no
/// entregado suman 100%.
class DonaEntrega extends StatelessWidget {
  const DonaEntrega({super.key, required this.pre});

  /// Null si la empresa todavía no tiene prerreporte.
  final Prerreporte? pre;

  @override
  Widget build(BuildContext context) {
    final checklist = pre?.checklist ?? const [];
    return Panel(
      titulo: 'Información entregada',
      child:
          checklist.isEmpty
              ? const Text(
                'Sin prerreporte todavía.',
                style: TextStyle(fontSize: 12),
              )
              : donaPre(
                datos: {
                  for (final e in _colorEstado.keys)
                    e: checklist.where((c) => c['estado'] == e).length,
                },
                colores: _colorEstado,
                alto: 190,
                centro: '${checklist.length}\nrequisitos',
              ),
    );
  }
}

/// Tablas del prerreporte documental. Las celdas muestran
/// lo esencial; al tocar una fila se ve completa, con sus fuentes.
///
/// Es documental y preliminar: no muestra puntuaciones ni cambia el score.
class SeccionPrerreporte extends StatefulWidget {
  const SeccionPrerreporte({
    super.key,
    required this.empresa,
    required this.estado,
    required this.pre,
    required this.error,
    required this.onRecargar,
  });

  final Empresa empresa;
  final EstadoPrediagnostico? estado;
  final Prerreporte? pre;
  final String? error;
  final Future<void> Function() onRecargar;

  @override
  State<SeccionPrerreporte> createState() => _SeccionPrerreporteState();
}

class _SeccionPrerreporteState extends State<SeccionPrerreporte> {
  EstadoPrediagnostico? get _estado => widget.estado;
  String? get _error => widget.error;

  Future<void> _abrir(Widget pantalla) async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => pantalla));
    if (mounted) await widget.onRecargar();
  }

  void _verDocumentos() =>
      _abrir(DocumentosEvaluacionScreen(empresa: widget.empresa));

  @override
  Widget build(BuildContext context) {
    final pre = widget.pre;
    if (pre == null) {
      if (_error == null && _estado == null) {
        return const Center(child: CircularProgressIndicator());
      }
      return Panel(
        titulo: 'Prerreporte',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _error != null
                  ? 'No se pudo leer el prerreporte: $_error'
                  : 'Todavía no hay prerreporte. Carga los documentos de la '
                      'empresa y la IA lo llena automáticamente.',
            ),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              icon: Icon(_error != null ? Icons.refresh : Icons.upload_file),
              label: Text(_error != null ? 'Reintentar' : 'Cargar documentos'),
              onPressed: _error != null ? widget.onRecargar : _verDocumentos,
            ),
          ],
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ..._avisos(pre),
        _sistemas(pre),
        _logros(pre),
        _roles(pre),
        _gemba(pre),
        _hallazgos(pre),
        _preguntas(pre),
      ],
    );
  }

  /// Solo lo que cambia cómo se debe leer el prerreporte, en una línea.
  List<Widget> _avisos(Prerreporte pre) => [
    if (_error != null)
      const _Aviso('No se pudo actualizar; se muestra lo último leído.'),
    if (_estado?.listo == false)
      _Aviso(
        'Hay un análisis sin terminar. Se muestra el prerreporte anterior.',
        boton: 'Ver documentos',
        onBoton: _verDocumentos,
      ),
    if (pre.anterior)
      _Aviso(
        'Análisis de la versión anterior: faltan logros, roles y Gemba.',
        boton: 'Ver el anterior',
        onBoton:
            () => _abrir(PrereporteAnteriorScreen(empresa: widget.empresa)),
      ),
    if (pre.avisos.isNotEmpty)
      _Aviso(
        pre.avisos.length == 1
            ? '1 aviso al leer los documentos.'
            : '${pre.avisos.length} avisos al leer los documentos.',
        boton: 'Ver',
        onBoton:
            () => detallePre(context, 'Avisos de la lectura', [
              for (final (i, a) in pre.avisos.indexed) ('${i + 1}', a),
            ]),
      ),
  ];

  /// Tabla de una sección. Los prerreportes anteriores no traen todas.
  Widget _tabla(
    Prerreporte pre, {
    required String titulo,
    String? sub,
    required List<(String, double)> columnas,
    required List<List<String>> filas,
    List<List<Color?>>? colores,
    required void Function(int fila) onToque,
    int maxLineas = 3,
  }) {
    if (filas.isEmpty && pre.anterior) return const SizedBox.shrink();
    return Panel(
      titulo: titulo,
      sub: sub,
      child: TablaPre(
        llenar: true,
        maxLineas: maxLineas,
        encabezados: [for (final c in columnas) c.$1],
        anchos: [for (final c in columnas) c.$2],
        filas: filas,
        colores: colores,
        onToqueFila: onToque,
      ),
    );
  }

  Widget _sistemas(Prerreporte pre) {
    final ss = pre.sistemas;
    String lista(Map<String, dynamic> s, String tipo) =>
        _o(pre.indicadoresDe(s, tipo).join('\n'), 'No declarado');
    String resumen(Map<String, dynamic> s) => _o(
      [
        _o(s['proposito'], _t(s['descripcion'])),
        if (_t(s['falta']).isNotEmpty) 'Falta: ${s['falta']}',
      ].where((x) => x.isNotEmpty).join('\n'),
      'Los documentos solo lo mencionan',
    );
    return _tabla(
      pre,
      titulo: 'Sistemas declarados y sus KBI y KPI',
      sub: 'Toca una fila para ver el detalle',
      maxLineas: 6,
      columnas: const [
        ('Sistema', 160),
        ('KBI', 190),
        ('KPI', 190),
        ('Resumen', 340),
      ],
      filas: [
        for (final s in ss)
          [_t(s['nombre']), lista(s, 'KBI'), lista(s, 'KPI'), resumen(s)],
      ],
      onToque: (i) {
        final s = ss[i];
        detallePre(context, _t(s['nombre']), [
          ('Categoría', _t(s['categoria'])),
          ('Propósito', _t(s['proposito'])),
          ('Descripción', _t(s['descripcion'])),
          ('Funcionamiento', _t(s['funcionamiento'])),
          ('Responsable', _t(s['responsable'])),
          ('KBI', lista(s, 'KBI')),
          ('KPI', lista(s, 'KPI')),
          ('Falta', _t(s['falta'])),
          ('Fuente', Prerreporte.fuentes(s)),
        ]);
      },
    );
  }

  /// Lectura de una categoría para el consultor, armada con sus lentes.
  static String _resumenLentes(List<Map<String, dynamic>> lentes) {
    List<String> con(String situacion) => [
      for (final l in lentes)
        if (_o(l['situacion'], 'Sin información') == situacion) _t(l['lente']),
    ];
    final sin = con('Sin información');
    if (sin.length == lentes.length) {
      return 'Los documentos no traen información. Hay que pedirla.';
    }
    final validar = {
      for (final l in lentes)
        if (_t(l['por_validar']).isNotEmpty) _t(l['por_validar']),
    };
    return [
      'Hay evidencia en ${con('Evidencia disponible').length} de '
          '${lentes.length} lentes.',
      for (final (situacion, texto) in const [
        ('Solo declarado', 'Solo se afirma'),
        ('Requiere validación presencial', 'Con dudas'),
        ('Sin información', 'Falta'),
      ])
        if (con(situacion).isNotEmpty) '$texto: ${con(situacion).join(', ')}.',
      if (validar.isNotEmpty) 'Validar: ${validar.join(' ')}',
    ].join('\n');
  }

  /// Una fila por categoría: sus logros y el sustento en cada lente.
  Widget _logros(Prerreporte pre) {
    final categorias =
        {
          for (final l in pre.lentes) _t(l['categoria']),
          for (final l in pre.logros) _t(l['categoria']),
        }.toList();
    final lentes = {for (final l in pre.lentes) _t(l['lente'])}.toList();
    Map<String, dynamic>? celda(String categoria, String lente) {
      for (final l in pre.lentes) {
        if (l['categoria'] == categoria && l['lente'] == lente) return l;
      }
      return null;
    }

    String situacion(String c, String l) =>
        _o(celda(c, l)?['situacion'], 'Sin información');
    List<Map<String, dynamic>> de(String c) => [
      for (final l in pre.logros)
        if (l['categoria'] == c) l,
    ];
    return _tabla(
      pre,
      titulo: 'Reporte de logros: resultados según los lentes de madurez',
      maxLineas: 8,
      sub:
          'Los lentes indican qué sustento hay, no un nivel alcanzado. Toca '
          'una fila para ver el detalle',
      columnas: [
        ('Categoría', 120),
        ('Logros y resultados', 220),
        for (final l in lentes) (l, 90),
        ('Resumen', 270),
      ],
      filas: [
        for (final c in categorias)
          [
            c,
            _o(
              [
                for (final l in de(c))
                  _t(l['resultado']).isEmpty
                      ? _t(l['logro'])
                      : '${l['logro']}: ${l['resultado']}',
              ].join('\n'),
              'Sin evidencia documental',
            ),
            for (final l in lentes) situacion(c, l),
            _resumenLentes([
              for (final l in pre.lentes)
                if (l['categoria'] == c) l,
            ]),
          ],
      ],
      colores: [
        for (final c in categorias)
          [
            null,
            null,
            for (final l in lentes) _fondoSituacion[situacion(c, l)],
            null,
          ],
      ],
      onToque: (i) {
        final c = categorias[i];
        detallePre(context, c, [
          for (final l in de(c))
            (
              _t(l['logro']),
              [
                _t(l['resultado']),
                _t(l['texto']),
                Prerreporte.fuentes(l),
              ].where((x) => x.isNotEmpty).join('\n'),
            ),
          for (final l in lentes)
            if (celda(c, l) case final x?)
              (
                l,
                [
                  situacion(c, l),
                  _t(x['evidencia']),
                  if (_t(x['por_validar']).isNotEmpty)
                    'Por validar: ${x['por_validar']}',
                  Prerreporte.fuentes(x),
                ].where((x) => x.isNotEmpty).join('\n'),
              ),
        ]);
      },
    );
  }

  Widget _roles(Prerreporte pre) {
    // Tipo guardado y cómo se llama en la tabla.
    const tipos = {
      'Hallazgo': 'Hallazgo',
      'Fortaleza': 'Fortaleza',
      'Oportunidad': 'Debilidad',
    };
    List<Map<String, dynamic>> de(Map<String, dynamic> r, String tipo) => [
      for (final a in listaPre(r['aspectos']))
        if (a['tipo'] == tipo) a,
    ];
    final rs = pre.roles;
    return _tabla(
      pre,
      titulo: 'Reporte de encuesta previa: resultados por nivel',
      sub: 'Toca una fila para ver las fuentes',
      maxLineas: 8,
      columnas: const [
        ('Nivel', 90),
        ('Hallazgos', 200),
        ('Fortalezas', 200),
        ('Debilidades', 200),
        ('Descripción', 220),
      ],
      filas: [
        for (final r in rs)
          [
            rolTextoPre[r['rol']] ?? _t(r['rol']),
            for (final t in tipos.keys)
              _o(
                [for (final a in de(r, t)) _t(a['texto'])].join('\n'),
                'Sin evidencia documental',
              ),
            _t(r['texto']),
          ],
      ],
      onToque: (i) {
        final r = rs[i];
        detallePre(context, rolTextoPre[r['rol']] ?? _t(r['rol']), [
          ('Descripción', _t(r['texto'])),
          for (final t in tipos.entries)
            for (final a in de(r, t.key))
              (
                [
                  t.value,
                  _t(a['area_o_cargo']),
                ].where((x) => x.isNotEmpty).join(' · '),
                [
                  _t(a['texto']),
                  _o(Prerreporte.fuentes(a), 'Requiere validación'),
                ].join('\n'),
              ),
        ]);
      },
    );
  }

  static String _principio(Prerreporte pre, Object? id) {
    if (id == null) return '';
    for (final c in listaPre(pre.datos['comportamientos'])) {
      if (c['principio_id'] == id) return _t(c['principio']);
    }
    return '$id';
  }

  Widget _hallazgos(Prerreporte pre) {
    final hs = pre.hallazgos;
    return _tabla(
      pre,
      titulo: 'Hallazgos preliminares',
      sub: 'Documentales: distintos de los que se confirmen en Gemba',
      columnas: const [
        ('#', 40),
        ('Hallazgo', 180),
        ('Tipo', 95),
        ('Evidencia documental', 220),
        ('Sistema o dimensión', 130),
        ('Recomendación', 200),
      ],
      filas: [
        for (final h in hs)
          [
            _t(h['id']),
            _t(h['titulo']),
            _t(h['tipo']),
            _o(h['evidencia'], _o(h['sustento'], _t(h['descripcion']))),
            _o(h['sistema'], dimHallazgoTexto(h['dimension_id'])),
            _t(h['recomendacion']),
          ],
      ],
      colores: [
        for (final h in hs)
          [
            null,
            null,
            colorTipoHallazgo[h['tipo']]?.withAlpha(50),
            null,
            null,
            null,
          ],
      ],
      onToque:
          (i) => detalleHallazgo(
            context,
            hs[i],
            (h) => [
              ('Principio', _principio(pre, h['principio_id'])),
              ('Observaciones', _t(h['observaciones'])),
              ('Recomendación', _t(h['recomendacion'])),
              ('Fuente', Prerreporte.fuentes(h)),
            ],
          ),
    );
  }

  Widget _gemba(Prerreporte pre) {
    final gs = [
      ...pre.gemba,
      for (final r in pre.recomendacionesVisita)
        {'tema': 'Conducción de la visita', 'titulo': r},
    ];
    String ids(Map<String, dynamic> g) => [
      for (final id in (g['hallazgos'] as List? ?? const [])) '$id',
    ].join(', ');
    return _tabla(
      pre,
      titulo: 'Recomendaciones para Gemba',
      sub: _o(
        pre.guiaPresencial['objetivo'],
        'Guía de trabajo, no conclusiones',
      ),
      columnas: const [
        ('Tipo', 130),
        ('Qué revisar', 300),
        ('Lugar', 130),
        ('Hallazgo', 70),
      ],
      filas: [
        for (final g in gs)
          [_t(g['tema']), _t(g['titulo']), _t(g['lugar']), ids(g)],
      ],
      onToque: (i) {
        final g = gs[i];
        detallePre(context, _t(g['titulo']), [
          ('Tipo', _t(g['tema'])),
          ('Detalle', _t(g['detalle'])),
          ('Sistema', _t(g['sistema'])),
          ('Lugar', _t(g['lugar'])),
          for (final id in (g['hallazgos'] as List? ?? const []))
            if (pre.hallazgo('$id') case final h?) ('$id', _t(h['titulo'])),
          ('Fuente', Prerreporte.fuentes(g)),
        ]);
      },
    );
  }

  Widget _preguntas(Prerreporte pre) {
    final qs = [
      for (final rol in rolesPre)
        for (final q in pre.preguntas)
          if (q['rol'] == rol) q,
    ];
    return _tabla(
      pre,
      titulo: 'Preguntas para las entrevistas',
      columnas: const [
        ('Rol', 80),
        ('Pregunta', 300),
        ('Qué observar', 210),
        ('Lugar', 110),
        ('Valida', 60),
      ],
      filas: [
        for (final q in qs)
          [
            rolTextoPre[q['rol']] ?? _t(q['rol']),
            _t(q['pregunta']),
            _t(q['observar']),
            _t(q['lugar']),
            _t(q['valida']),
          ],
      ],
      onToque: (i) {
        final q = qs[i];
        detallePre(context, _t(q['pregunta']), [
          ('Rol', rolTextoPre[q['rol']] ?? _t(q['rol'])),
          ('Qué observar', _t(q['observar'])),
          ('Lugar', _t(q['lugar'])),
          ('Lente', _t(q['lente'])),
          ('Valida', _t(q['valida'])),
        ]);
      },
    );
  }
}

/// Aviso de una línea con una acción opcional.
class _Aviso extends StatelessWidget {
  const _Aviso(this.texto, {this.boton, this.onBoton});

  final String texto;
  final String? boton;
  final VoidCallback? onBoton;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12, left: 4),
    child: Row(
      children: [
        const Icon(Icons.info_outline, size: 16, color: doradoPre),
        const SizedBox(width: 8),
        Flexible(child: Text(texto, style: const TextStyle(fontSize: 12))),
        if (boton != null) TextButton(onPressed: onBoton, child: Text(boton!)),
      ],
    ),
  );
}
