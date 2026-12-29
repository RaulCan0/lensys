import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:lensys/evaluacion/domain/models/shingo_result_data.dart';
import 'package:lensys/evaluacion/domain/modelo_evaluacion.dart';
import 'package:lensys/evaluacion/domain/nivel.dart';
import 'package:lensys/evaluacion/domain/scoring_service.dart';
import 'package:lensys/evaluacion/domain/shingo_catalogo.dart';
import 'package:lensys/evaluacion/domain/shingo_resumen.dart';
import 'package:lensys/evaluacion/domain/texto.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';

/// Rangos de reconocimiento, los mismos de `TermometroGlobal`.
const _rangos = [
  ('Sin reconocimiento', 0.0, Color(0xFFBDBDBD)),
  ('Shingo Bronce', 575.0, Color(0xFFCD7F32)),
  ('Shingo Plata', 675.0, Color(0xFFA8A9AD)),
  ('Shingo Prize', 775.0, doradoPre),
];

String _titulo(String s) =>
    s.isEmpty ? s : s[0].toUpperCase() + s.substring(1).toLowerCase();

/// Resumen de la evaluación oficial. Todo sale de lo que calificó el
/// consultor; nada del prerreporte documental.
class DatosEvaluacion {
  DatosEvaluacion({
    required TablaDatos tabla,
    required this.hojas,
    required ModeloEvaluacion modelo,
  }) : promedios = ScoringService.promediosPorDimensionYCargo(tabla),
       resumen = ShingoResumenService.generarResumen(hojas),
       puntosComportamientos = ScoringService.totalPuntosGlobal(tabla),
       porEvaluar = modelo.todasLasFilas.length,
       evaluados =
           {
             for (final porId in tabla.values)
               for (final filas in porId.values)
                 for (final f in filas)
                   if (((f['valor'] as num?) ?? 0) > 0)
                     '${normalizarParaComparar('${f['comportamiento']}'.split(':').first)}'
                         '|${Nivel.desdeCargoConDefault('${f['cargo_raw'] ?? f['cargo'] ?? ''}').etiqueta}',
           }.length;

  final Map<String, ShingoResultData> hojas;

  /// Promedio 0-5 por dimensión y cargo; 0 si no se ha calificado.
  final Map<String, Map<String, double>> promedios;
  final List<ResumenCategoria> resumen;
  final double puntosComportamientos;

  /// Comportamientos por rol calificados y los que tiene el modelo.
  final int evaluados;
  final int porEvaluar;

  List<ResumenCategoria> get categorias => [
    for (final r in resumen)
      if (!r.esTotal) r,
  ];
  double get puntosResultados => resumen.last.puntos;
  double get total => puntosComportamientos + puntosResultados;

  /// Avance 0-1 de un rol en una dimensión; null si no se ha calificado.
  double? pct(String dimension, Nivel rol) {
    final v = promedios[dimension]?[rol.plural] ?? 0;
    return v <= 0 ? null : v / 5;
  }

  double puntosDimension(DimensionShingo d) => Nivel.values.fold(
    0.0,
    (a, n) => a + (pct(d.id, n) ?? 0) * d.puntosPorNivel[n]!,
  );

  /// 1 − (máximo − mínimo) entre los roles calificados, en promedio de las
  /// dimensiones con dos roles o más.
  double? get alineacion {
    final indices = <double>[];
    for (final d in ShingoCatalogo.dimensiones) {
      final v = [for (final n in Nivel.values) pct(d.id, n)].nonNulls.toList();
      if (v.length > 1) {
        indices.add(1 - (v.reduce(math.max) - v.reduce(math.min)));
      }
    }
    return indices.isEmpty
        ? null
        : indices.reduce((a, b) => a + b) / indices.length;
  }
}

/// Tarjetas y barra de reconocimiento con el score de la evaluación.
class ResumenEvaluacion extends StatelessWidget {
  const ResumenEvaluacion({super.key, required this.datos});

  final DatosEvaluacion datos;

  @override
  Widget build(BuildContext context) {
    final total = datos.total;
    final i = _rangos.lastIndexWhere((r) => total >= r.$2);
    final siguiente = i + 1 < _rangos.length ? _rangos[i + 1] : null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        filaKpis([
          Kpi(titulo: 'Score (de 1,000)', valor: total.toStringAsFixed(0)),
          Kpi(titulo: '% del máximo', valor: pctPre(total / 1000)),
          Kpi(
            titulo: 'Nivel de referencia',
            valor: _rangos[i].$1,
            color: _rangos[i].$3,
          ),
          if (siguiente != null)
            Kpi(
              titulo: 'Puntos para ${siguiente.$1.split(' ').last}',
              valor: '${(siguiente.$2 - total).ceil()}',
            ),
          Kpi(
            titulo: 'Comportamientos (de 800)',
            valor: datos.puntosComportamientos.toStringAsFixed(0),
            sub: '${datos.evaluados}/${datos.porEvaluar} evaluados',
            color: doradoPre,
          ),
          Kpi(
            titulo: 'Resultados (de 200)',
            valor: datos.puntosResultados.toStringAsFixed(0),
          ),
          Kpi(
            titulo: 'Alineación entre roles',
            valor: pctPre(datos.alineacion),
          ),
        ]),
        const SizedBox(height: 12),
        Panel(
          titulo: 'Evaluación vs niveles Bronce · Plata · Shingo Prize',
          child: _Barra(total: total),
        ),
      ],
    );
  }
}

/// Barra de 0 a 1,000 con los rangos y la marca de la evaluación.
class _Barra extends StatelessWidget {
  const _Barra({required this.total});

  final double total;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (_, c) {
      final w = c.maxWidth;
      double x(double v) => w * (v / 1000).clamp(0.0, 1.0);
      double fin(int i) => i + 1 < _rangos.length ? _rangos[i + 1].$2 : 1000;
      return SizedBox(
        height: 72,
        child: Stack(
          children: [
            for (final (i, r) in _rangos.indexed) ...[
              Positioned(
                left: x(r.$2),
                width: x(fin(i)) - x(r.$2),
                top: 22,
                height: 26,
                child: Container(
                  color: r.$3,
                  alignment: Alignment.center,
                  child: Text(
                    r.$1,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 10),
                  ),
                ),
              ),
              Positioned(
                left: x(r.$2),
                top: 56,
                child: Text(
                  r.$2.toStringAsFixed(0),
                  style: const TextStyle(fontSize: 10, color: Colors.black54),
                ),
              ),
            ],
            Positioned(
              left: (x(total) - 1).clamp(0.0, math.max(0.0, w - 3)),
              top: 16,
              width: 3,
              height: 38,
              child: Container(color: azulPre),
            ),
            Positioned(
              left: (x(total) - 40).clamp(0.0, math.max(0.0, w - 100)),
              top: 0,
              child: Text(
                'Evaluación ${total.toStringAsFixed(0)}',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                  color: azulPre,
                ),
              ),
            ),
          ],
        ),
      );
    },
  );
}

/// Tablas por dimensión y rol, y por categoría de resultados.
class TablasEvaluacion extends StatelessWidget {
  const TablasEvaluacion({super.key, required this.datos});

  final DatosEvaluacion datos;

  static String _pct(double? p) =>
      p == null ? 'Sin evaluar' : '${pctPre(p)} · N${nivelPre(p)}';

  ShingoResultData? _hoja(ResumenCategoria r) {
    final partes = r.categoria.split(' > ');
    final hoja = datos.hojas[partes.first];
    return partes.length > 1 ? hoja?.subcategorias[partes[1]] : hoja;
  }

  @override
  Widget build(BuildContext context) {
    final cats = datos.categorias;
    double? pctCat(ResumenCategoria r) =>
        r.porcentaje <= 0 ? null : r.porcentaje / 100;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Panel(
          titulo: 'Resumen por dimensión y rol (escala de comportamiento)',
          sub: 'Promedio de las calificaciones de la evaluación',
          child: TablaPre(
            llenar: true,
            encabezados: const [
              'Dimensión',
              'Ejecutivos',
              'Gerentes',
              'Miembros',
              'Puntos',
            ],
            anchos: const [170, 100, 100, 100, 90],
            filas: [
              for (final d in ShingoCatalogo.dimensiones)
                [
                  _titulo(d.nombre),
                  for (final n in Nivel.values) _pct(datos.pct(d.id, n)),
                  '${datos.puntosDimension(d).toStringAsFixed(0)} / '
                      '${d.puntosMaximos.toStringAsFixed(0)}',
                ],
            ],
            colores: [
              for (final d in ShingoCatalogo.dimensiones)
                [
                  null,
                  for (final n in Nivel.values) colorPct(datos.pct(d.id, n)),
                  null,
                ],
            ],
          ),
        ),
        Panel(
          titulo: 'Resultados por categoría (escala de resultados)',
          sub: 'Toca una categoría para ver lo que se capturó',
          child: TablaPre(
            llenar: true,
            encabezados: const ['Categoría', 'Promedio', 'Nivel', 'Puntos'],
            anchos: const [210, 90, 60, 80],
            filas: [
              for (final r in cats)
                [
                  _titulo(
                    r.categoria.split('>').last.trim().replaceAll('/', ' / '),
                  ),
                  pctCat(r) == null ? 'Sin evaluar' : pctPre(pctCat(r)),
                  pctCat(r) == null ? '-' : 'N${nivelPre(pctCat(r)!)}',
                  '${r.puntos.toStringAsFixed(0)} / '
                      '${(ShingoCatalogo.puntosMaximosResultados / cats.length).toStringAsFixed(0)}',
                ],
            ],
            colores: [
              for (final r in cats) [null, colorPct(pctCat(r)), null, null],
            ],
            onToqueFila: (i) {
              final h = _hoja(cats[i]);
              if (h == null) return;
              detallePre(context, _titulo(cats[i].categoria), [
                ('Calificación', '${h.calificacion} / 5'),
                for (final c in h.campos.entries) (c.key, c.value),
              ]);
            },
          ),
        ),
      ],
    );
  }
}
