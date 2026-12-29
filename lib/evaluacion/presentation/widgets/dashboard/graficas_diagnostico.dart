import 'package:flutter/material.dart';
import 'package:lensys/evaluacion/domain/modelo_evaluacion.dart';
import 'package:lensys/evaluacion/domain/nivel.dart';
import 'package:lensys/evaluacion/domain/scoring_service.dart';
import 'package:lensys/evaluacion/domain/texto.dart';
import 'package:lensys/evaluacion/presentation/charts/grouped_bar_chart.dart';
import 'package:lensys/evaluacion/presentation/charts/horizontal_bar_systems_chart.dart';
import 'package:lensys/evaluacion/presentation/charts/scatter_bubble_chart.dart';
import 'package:lensys/evaluacion/presentation/widgets/dashboard/dashboard_chart_card.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/hallazgos_pre.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';

/// Color de cada rol en las gráficas (los de la barra lateral).
const _colorRol = {
  Nivel.ejecutivo: Colors.orange,
  Nivel.gerente: Colors.green,
  Nivel.miembro: Colors.blue,
};
const fondoGrafica = Color(0xFFE1E2E2);

enum _Filtro { principio, comportamiento, sistema }

/// Gráficas del diagnóstico que se filtran entre sí: al tocar un principio,
/// un comportamiento o un sistema, las demás gráficas, los hallazgos en sitio
/// y las observaciones muestran solo lo relacionado. No cambian el score.
class GraficasDiagnostico extends StatefulWidget {
  const GraficasDiagnostico({
    super.key,
    required this.filas,
    required this.modelo,
    required this.sistemas,
    required this.hallazgos,
    this.errorHallazgos = false,
  });

  /// Calificaciones de la empresa.
  final List<Map<String, dynamic>> filas;
  final ModeloEvaluacion modelo;

  /// Catálogo de sistemas, en orden.
  final List<String> sistemas;

  /// Hallazgos que el consultor aceptó durante la evaluación en sitio.
  final List<Map<String, dynamic>> hallazgos;
  final bool errorHallazgos;

  @override
  State<GraficasDiagnostico> createState() => _GraficasDiagnosticoState();
}

class _GraficasDiagnosticoState extends State<GraficasDiagnostico> {
  final _filtros = <_Filtro, String>{};
  bool _verTodas = false;

  static const _tipos = [
    'fortaleza',
    'oportunidad',
    'brecha',
    'inconsistencia',
  ];

  void _poner(_Filtro f, String? valor) => setState(() {
    if (valor == null || _filtros[f] == valor) {
      _filtros.remove(f);
    } else {
      _filtros[f] = valor;
    }
  });

  /// Nombre del modelo de un comportamiento guardado (hay registros con otra
  /// forma, como 'Reconocimiento' por 'Reconocer').
  String _comportamiento(Object? guardado) {
    final texto = '$guardado'.split(':').first.trim();
    var k = normalizarParaComparar(texto);
    if (k == 'reconocimiento') k = 'reconocer';
    for (final c in widget.modelo.comportamientos) {
      if (normalizarParaComparar(c) == k) return c;
    }
    return texto;
  }

  /// Principio del modelo de un comportamiento.
  String? _principioDe(String comportamiento) {
    for (final f in widget.modelo.todasLasFilas) {
      if (_comportamiento(f[ColumnasModelo.comportamiento]) == comportamiento) {
        return '${f[ColumnasModelo.principio]}'.trim();
      }
    }
    return null;
  }

  static bool _igual(Object? a, String b) =>
      normalizarParaComparar('$a') == normalizarParaComparar(b);

  /// Sistemas de una calificación, con el nombre del catálogo.
  String _sistemas(Map<String, dynamic> f) => [
    for (final s in parseSistemas(f['sistemas']))
      widget.sistemas.firstWhere((c) => _igual(c, s), orElse: () => s),
  ].join(', ');

  static String _rol(Map<String, dynamic> f) {
    final cargo = '${f['cargo_raw'] ?? f['cargo'] ?? ''}';
    return Nivel.desdeCargo(cargo)?.etiqueta ?? cargo;
  }

  bool _pasaFila(Map<String, dynamic> f, {_Filtro? sin}) =>
      _filtros.entries.every(
        (e) =>
            e.key == sin ||
            switch (e.key) {
              _Filtro.principio => _igual(f['principio'], e.value),
              _Filtro.comportamiento =>
                _comportamiento(f['comportamiento']) == e.value,
              _Filtro.sistema => parseSistemas(
                f['sistemas'],
              ).any((s) => _igual(s, e.value)),
            },
      );

  /// Filas para una gráfica. La que originó el filtro sigue completa, para
  /// poder elegir otro elemento.
  List<Map<String, dynamic>> _filas([_Filtro? sin]) => [
    for (final f in widget.filas)
      if (_pasaFila(f, sin: sin)) f,
  ];

  bool _pasaHallazgo(Map<String, dynamic> h) {
    final comp = _comportamiento(h['comportamiento']);
    final principio = _principioDe(comp);
    return _filtros.entries.every(
      (e) => switch (e.key) {
        _Filtro.principio => principio != null && _igual(principio, e.value),
        _Filtro.comportamiento => comp == e.value,
        // El hallazgo no guarda sistemas: se usan los de la calificación del
        // mismo comportamiento y rol.
        _Filtro.sistema => widget.filas.any(
          (f) =>
              _comportamiento(f['comportamiento']) == comp &&
              _rol(f) == _rol(h) &&
              parseSistemas(f['sistemas']).any((s) => _igual(s, e.value)),
        ),
      },
    );
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      _principios(),
      _comportamientos(),
      _graficaSistemas(),
      // Solo aparecen al tocar una gráfica.
      if (_filtros.isNotEmpty) ...[_seleccion(), _observaciones()],
      _hallazgos(),
    ],
  );

  Widget _seleccion() => Padding(
    padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
    child: Wrap(
      spacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        for (final e in _filtros.entries)
          InputChip(
            label: Text(e.value, style: const TextStyle(fontSize: 12)),
            deleteButtonTooltipMessage: 'Quitar filtro',
            onDeleted: () => _poner(e.key, null),
          ),
        TextButton(
          onPressed: () => setState(_filtros.clear),
          child: const Text('Limpiar filtros'),
        ),
      ],
    ),
  );

  Widget _principios() {
    final filas = _filas(_Filtro.principio);
    final nombres = widget.modelo.principios;
    return DashboardChartCard(
      color: fondoGrafica,
      title: 'EVALUACION-PRINCIPIO-ROL',
      child: ScatterBubbleChart(
        data: [
          for (final p in ScoringService.puntosPrincipioRol(
            ScoringService.procesarDimensiones(filas),
            filas,
            principios: nombres,
          ))
            ScatterData(
              x: p.x,
              y: p.y,
              color: _colorRol[p.nivel]!,
              radius: 8,
              cargo: p.nivel.etiqueta,
            ),
        ],
        principleNames: nombres,
        seleccionado: _filtros[_Filtro.principio],
        onToque: (v) => _poner(_Filtro.principio, v),
      ),
    );
  }

  Widget _comportamientos() {
    final nombres = widget.modelo.comportamientos;
    return DashboardChartCard(
      color: fondoGrafica,
      title: 'EVALUACION COMPORTAMIENTO-ROL',
      child: GroupedBarChart(
        data: ScoringService.datosBarrasAgrupadas(
          ScoringService.procesarDimensiones(_filas(_Filtro.comportamiento)),
          labels: nombres,
        ),
        labels: nombres,
        minY: 0,
        maxY: 5,
        seleccionado: _filtros[_Filtro.comportamiento],
        onToque: (v) => _poner(_Filtro.comportamiento, v),
      ),
    );
  }

  Widget _graficaSistemas() {
    final datos = ScoringService.datosBarrasSistemas(
      _filas(_Filtro.sistema),
      sistemasOrdenados: widget.sistemas,
    );
    return DashboardChartCard(
      color: fondoGrafica,
      title: 'EVALUACION SISTEMAS-ROL',
      child: HorizontalBarSystemsChart(
        data: datos,
        sistemasOrdenados: datos.keys.toList(),
        minY: 0,
        maxY: 5,
        seleccionado: _filtros[_Filtro.sistema],
        onToque: (v) => _poner(_Filtro.sistema, v),
      ),
    );
  }

  Widget _hallazgos() {
    final lista = widget.hallazgos.where(_pasaHallazgo).toList();
    return DashboardChartCard(
      color: Colors.white,
      title: 'HALLAZGOS EN SITIO',
      child:
          lista.isEmpty
              ? Center(
                child: Text(
                  widget.errorHallazgos
                      ? 'No se pudieron leer los hallazgos.'
                      : widget.hallazgos.isEmpty
                      ? 'Todavía no hay hallazgos en sitio.'
                      : 'Sin hallazgos para este filtro.',
                ),
              )
              : SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    donaPre(
                      datos: {
                        for (final t in _tipos)
                          '${t[0].toUpperCase()}${t.substring(1)}':
                              lista.where((h) => h['tipo'] == t).length,
                      },
                      colores: {
                        for (final t in _tipos)
                          '${t[0].toUpperCase()}${t.substring(1)}':
                              colorTipoHallazgo[t]!,
                      },
                      centro: '${lista.length}',
                    ),
                    const SizedBox(height: 8),
                    TablaPre(
                      encabezados: const ['Tipo', 'Hallazgo', 'Dónde'],
                      anchos: const [80, 180, 110],
                      llenar: true,
                      maxLineas: 3,
                      filas: [
                        for (final h in lista)
                          [
                            '${h['tipo']}',
                            '${h['titulo']}',
                            '${_comportamiento(h['comportamiento'])}, ${_rol(h)}',
                          ],
                      ],
                      onToqueFila: (i) {
                        final h = lista[i];
                        detallePre(context, '${h['titulo']}', [
                          ('Tipo', '${h['tipo']}'),
                          ('Comportamiento', '${h['comportamiento']}'),
                          ('Rol', _rol(h)),
                          ('Descripción', '${h['descripcion']}'),
                          ('Evidencia', '${h['evidencia'] ?? ''}'),
                        ]);
                      },
                    ),
                  ],
                ),
              ),
    );
  }

  /// Lo que el evaluador calificó y anotó, según los filtros.
  Widget _observaciones() {
    final filas = [
      for (final f in _filas())
        if (((f['valor'] as num?) ?? 0) > 0) f,
    ];
    final visibles = _verTodas ? filas : filas.take(8).toList();
    return Panel(
      titulo: 'Evaluaciones y observaciones (${filas.length})',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TablaPre(
            encabezados: const [
              'Comportamiento',
              'Rol',
              'Calificación',
              'Sistemas',
              'Observación',
            ],
            anchos: const [130, 80, 80, 200, 300],
            llenar: true,
            maxLineas: 2,
            filas: [
              for (final f in visibles)
                [
                  _comportamiento(f['comportamiento']),
                  _rol(f),
                  '${f['valor']} / 5',
                  _sistemas(f),
                  '${f['observaciones'] ?? ''}',
                ],
            ],
            onToqueFila: (i) {
              final f = visibles[i];
              detallePre(context, _comportamiento(f['comportamiento']), [
                ('Principio', '${f['principio']}'),
                ('Rol', _rol(f)),
                ('Calificación', '${f['valor']} / 5'),
                ('Sistemas', _sistemas(f)),
                ('Observación', '${f['observaciones'] ?? ''}'),
              ]);
            },
          ),
          if (filas.length > 8)
            TextButton(
              onPressed: () => setState(() => _verTodas = !_verTodas),
              child: Text(_verTodas ? 'Ver menos' : 'Ver todas'),
            ),
        ],
      ),
    );
  }
}
