import 'package:flutter/material.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';

/// Matriz, lista de hallazgos y banco de preguntas del prerreporte.

const tiposHallazgo = [
  'Fortaleza',
  'Oportunidad',
  'Inconsistencia',
  'Brecha de información',
];
const prioridadesHallazgo = ['Crítica', 'Alta', 'Media', 'Baja'];
const colorTipoHallazgo = {
  'Fortaleza': Color(0xFF2E7D32),
  'Oportunidad': Color(0xFFEF6C00),
  'Inconsistencia': Color(0xFF7B1FA2),
  'Brecha de información': Color(0xFF546E7A),
  // Tipos de los hallazgos en sitio.
  'fortaleza': Color(0xFF2E7D32),
  'oportunidad': Color(0xFFEF6C00),
  'brecha': Color(0xFFC0392B),
  'inconsistencia': Color(0xFF7B1FA2),
};
const dimensionesHallazgo = ['D1', 'D2', 'D3', 'D4', 'D1-D3'];
String dimHallazgoTexto(Object? x) => dimTextoPre['$x'] ?? 'Transversal o sin relacionar';

/// Cuenta de hallazgos por dimensión y tipo. Tocar una celda filtra.
class MatrizHallazgos extends StatelessWidget {
  const MatrizHallazgos({
    super.key,
    required this.hallazgos,
    required this.onToque,
  });

  final List<Map<String, dynamic>> hallazgos;
  final void Function(String dimension, String tipo) onToque;

  @override
  Widget build(BuildContext context) {
    int contar(String dim, String tipo) =>
        hallazgos
            .where((h) => h['dimension_id'] == dim && h['tipo'] == tipo)
            .length;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Table(
        defaultColumnWidth: const FixedColumnWidth(100),
        columnWidths: const {0: FixedColumnWidth(160)},
        border: TableBorder.all(color: grisPre),
        children: [
          TableRow(
            decoration: const BoxDecoration(color: Color(0xFFEEF3F7)),
            children: [
              const Padding(
                padding: EdgeInsets.all(6),
                child: Text('Dimensión', style: TextStyle(fontSize: 11)),
              ),
              for (final t in tiposHallazgo)
                Padding(
                  padding: const EdgeInsets.all(6),
                  child: Text(t, style: const TextStyle(fontSize: 11)),
                ),
            ],
          ),
          for (final dim in dimensionesHallazgo)
            TableRow(
              children: [
                Padding(
                  padding: const EdgeInsets.all(6),
                  child: Text(
                    dimHallazgoTexto(dim),
                    style: const TextStyle(fontSize: 11),
                  ),
                ),
                for (final t in tiposHallazgo)
                  InkWell(
                    onTap: () => onToque(dim, t),
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      alignment: Alignment.center,
                      color:
                          contar(dim, t) == 0
                              ? null
                              : colorTipoHallazgo[t]!.withAlpha(
                                (40 + 40 * contar(dim, t)).clamp(40, 200),
                              ),
                      child: Text(
                        '${contar(dim, t)}',
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                    ),
                  ),
              ],
            ),
        ],
      ),
    );
  }
}

/// Lista de hallazgos; al tocar uno se ve su detalle y evidencia.
class ListaHallazgos extends StatelessWidget {
  const ListaHallazgos({
    super.key,
    required this.hallazgos,
    this.camposExtra,
  });

  final List<Map<String, dynamic>> hallazgos;

  /// Campos que se agregan al detalle (fuentes, observaciones...).
  final List<(String, String)> Function(Map<String, dynamic> h)? camposExtra;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (final h in hallazgos)
        ListTile(
          dense: true,
          contentPadding: EdgeInsets.zero,
          leading: CircleAvatar(
            radius: 16,
            backgroundColor: colorTipoHallazgo['${h['tipo']}'] ?? azulPre,
            child: Text(
              '${h['id']}',
              style: const TextStyle(fontSize: 10, color: Colors.white),
            ),
          ),
          title: Text('${h['titulo']}'),
          subtitle: Text(
            '${dimHallazgoTexto(h['dimension_id'])} · ${h['tipo']} · ${h['prioridad']}',
          ),
          onTap: () => detalleHallazgo(context, h, camposExtra),
        ),
    ],
  );
}

void detalleHallazgo(
  BuildContext context,
  Map<String, dynamic> h, [
  List<(String, String)> Function(Map<String, dynamic> h)? camposExtra,
]) => detallePre(context, '${h['id']} · ${h['titulo']}', [
  ('Tipo', '${h['tipo']} · prioridad ${h['prioridad']}'),
  ('Dimensión', dimHallazgoTexto(h['dimension_id'])),
  ('Sistema', '${h['sistema'] ?? ''}'),
  ('Descripción', '${h['descripcion'] ?? ''}'),
  ('Evidencia', '${h['evidencia'] ?? ''}'),
  ...?camposExtra?.call(h),
]);

/// Hallazgos que el consultor registró durante el diagnóstico en sitio.
class HallazgosEnSitio extends StatelessWidget {
  const HallazgosEnSitio({super.key, required this.hallazgos});

  final List<Map<String, dynamic>> hallazgos;

  @override
  Widget build(BuildContext context) => Panel(
    titulo: 'Hallazgos del diagnóstico en sitio',
    child: Column(
      children: [
        for (final h in hallazgos)
          ListTile(
            dense: true,
            contentPadding: EdgeInsets.zero,
            leading: Icon(
              Icons.circle,
              size: 12,
              color: colorTipoHallazgo['${h['tipo']}'] ?? azulPre,
            ),
            title: Text('${h['titulo']}'),
            subtitle: Text(
              '${h['comportamiento']} · ${h['cargo']} — ${h['descripcion']}',
            ),
          ),
      ],
    ),
  );
}

/// Preguntas de entrevista con lugar, qué observar, lente y hallazgo.
class BancoPreguntas extends StatelessWidget {
  const BancoPreguntas({super.key, required this.preguntas});

  final List<Map<String, dynamic>> preguntas;

  @override
  Widget build(BuildContext context) => TablaPre(
    encabezados: const [
      '#',
      'Rol',
      'Lugar',
      'Pregunta',
      'Qué observar',
      'Lente',
      'Valida',
    ],
    anchos: const [50, 90, 140, 320, 240, 90, 60],
    filas: [
      for (final q in preguntas)
        [
          '${q['id']}',
          rolTextoPre[q['rol']] ?? '${q['rol']}',
          '${q['lugar']}',
          '${q['pregunta']}',
          '${q['observar']}',
          '${q['lente']}',
          '${q['valida']}',
        ],
    ],
  );
}
