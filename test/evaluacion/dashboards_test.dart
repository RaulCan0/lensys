import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lensys/evaluacion/application/repositorios.dart';
import 'package:lensys/evaluacion/application/sistemas.dart';
import 'package:lensys/evaluacion/data/calificacion_repository.dart';
import 'package:lensys/evaluacion/data/prediagnostico_repository.dart';
import 'package:lensys/evaluacion/domain/models/empresa.dart';
import 'package:lensys/evaluacion/presentation/charts/grouped_bar_chart.dart';
import 'package:lensys/evaluacion/presentation/charts/horizontal_bar_systems_chart.dart';
import 'package:lensys/evaluacion/presentation/charts/multiring.dart';
import 'package:lensys/evaluacion/presentation/charts/scatter_bubble_chart.dart';
import 'package:lensys/evaluacion/presentation/screens/dashboard_screen.dart';
import 'package:lensys/evaluacion/presentation/screens/prereporte_screen.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/seccion_prerreporte.dart';
import 'package:lensys/evaluacion/presentation/widgets/tabla_puntuacion_global.dart';
import 'package:lensys/evaluacion/presentation/widgets/termometro.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Carpeta donde guardar capturas para revisarlas a la vista (opcional):
/// flutter test --dart-define=CAPTURAS=C:/ruta test/evaluacion/dashboards_test.dart
const _capturas = String.fromEnvironment('CAPTURAS');

final _empresa = Empresa(
  id: 'e1',
  nombre: 'Empresa de prueba',
  tamano: 'Grande',
  empleadosTotal: 100,
  empleadosAsociados: const [],
  unidades: '',
  areas: 1,
  sector: '',
  createdAt: DateTime(2026),
);

class _Prediagnostico extends PrediagnosticoRepository {
  _Prediagnostico(this.valor);
  final EstadoPrediagnostico valor;

  @override
  Future<EstadoPrediagnostico> estado(String empresaId) async => valor;
  @override
  Future<List<Map<String, dynamic>>> hallazgosDiagnostico(String e) async => [
    {
      'comportamiento': 'Soporte',
      'cargo': 'Gerente',
      'tipo': 'fortaleza',
      'titulo': 'Plan de desarrollo al día',
      'descripcion': 'Revisa el PDI con su equipo cada mes.',
    },
  ];
}

class _Calificaciones extends CalificacionRepository {
  List<Map<String, dynamic>> filas = [];
  Object? error;
  final empresas = <String>[];

  @override
  Future<List<Map<String, dynamic>>> obtenerFilasPorEmpresa(String id) async {
    empresas.add(id);
    if (error != null) throw error!;
    return filas;
  }

  @override
  Stream<List<Map<String, dynamic>>> streamPorEmpresa(String id) =>
      const Stream.empty();
}

Map<String, dynamic> _cal(
  String dim,
  String principio,
  String comp,
  String cargo,
  int puntaje,
  List<String> sistemas,
) => {
  'id': '$comp$cargo',
  'id_dimension': dim,
  'id_asociado': 'a$cargo',
  'id_empresa': 'e1',
  'principio': principio,
  'comportamiento': comp,
  'cargo': cargo,
  'puntaje': puntaje,
  'sistemas': sistemas,
  'observaciones': '',
};

Map<String, dynamic> _json(String nombre) =>
    jsonDecode(File('test/fixtures/$nombre').readAsStringSync())
        as Map<String, dynamic>;

Future<void> _abrir(
  WidgetTester t,
  Widget pantalla, {
  required PrediagnosticoRepository prediagnostico,
  CalificacionRepository? calificaciones,
  Size tamano = const Size(1280, 1000),
  bool finalizada = false,
}) async {
  SharedPreferences.setMockInitialValues({
    if (finalizada) 'evaluacion_finalizada_empresa_e1': true,
  });
  // Los assets que cachea una prueba no se resuelven en la siguiente.
  rootBundle.clear();
  t.view.physicalSize = tamano;
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(
    RepaintBoundary(
      child: ProviderScope(
        overrides: [
          prediagnosticoRepositoryProvider.overrideWithValue(prediagnostico),
          calificacionRepositoryProvider.overrideWithValue(
            calificaciones ?? _Calificaciones(),
          ),
          sistemasCatalogoProvider.overrideWith(
            (_) async => ['EHS', 'Medición', 'Reconocimiento'],
          ),
        ],
        child: MaterialApp(debugShowCheckedModeBanner: false, home: pantalla),
      ),
    ),
  );
  await _espera(t);
}

Future<void> _espera(WidgetTester t) async {
  for (var i = 0; i < 12; i++) {
    await t.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 20)),
    );
    await t.pump(const Duration(milliseconds: 100));
  }
}

Future<void> _captura(WidgetTester t, String nombre) async {
  if (_capturas.isEmpty) return;
  await t.runAsync(() async {
    final b = t.renderObject<RenderRepaintBoundary>(
      find.byType(RepaintBoundary).first,
    );
    final img = await b.toImage();
    final png = await img.toByteData(format: ui.ImageByteFormat.png);
    await File(
      '$_capturas/$nombre.png',
    ).writeAsBytes(png!.buffer.asUint8List());
  });
}

/// Letras reales en las capturas (las pruebas usan cuadros por defecto).
Future<void> _fuentes() async {
  if (_capturas.isEmpty) return;
  const base = 'C:/flutter/bin/cache/artifacts/material_fonts';
  for (final (familia, archivo) in [
    ('Roboto', 'roboto-regular.ttf'),
    ('MaterialIcons', 'materialicons-regular.otf'),
  ]) {
    final bytes = await File('$base/$archivo').readAsBytes();
    await (FontLoader(familia)
      ..addFont(Future.value(ByteData.sublistView(bytes)))).load();
  }
}

void main() {
  setUpAll(_fuentes);
  final v2 = _Prediagnostico(
    EstadoPrediagnostico(
      estado: 'listo',
      resultado: _json('prerreporte_v2.json'),
    ),
  );

  group('Dashboard: diagnóstico', () {
    final cals = _Calificaciones();
    setUp(
      () =>
          cals
            ..error = null
            ..filas = [
              _cal(
                '1',
                'Respetar a Cada Individuo',
                'Soporte',
                'Ejecutivo',
                3,
                ['EHS'],
              ),
              _cal('1', 'Respetar a Cada Individuo', 'Soporte', 'Gerente', 4, [
                'EHS',
              ]),
              _cal('1', 'Respetar a Cada Individuo', 'Soporte', 'Miembro', 2, [
                'EHS',
              ]),
              _cal('2', 'Buscar la Perfección', 'Mentalidad', 'Gerente', 5, [
                'Medición',
              ]),
            ],
    );

    testWidgets('un solo dashboard con tablas y gráficas, y se actualiza', (
      t,
    ) async {
      await _abrir(
        t,
        DashboardScreen(empresa: _empresa),
        prediagnostico: v2,
        calificaciones: cals,
        tamano: const Size(1280, 7200),
      );
      expect(t.takeException(), isNull);
      for (final tipo in [
        TablaPuntuacionGlobal,
        MultiRingChart,
        ScatterBubbleChart,
        GroupedBarChart,
        HorizontalBarSystemsChart,
      ]) {
        expect(find.byType(tipo), findsOne, reason: '$tipo');
      }
      for (final titulo in [
        'Score global',
        'Resultados',
        'RESULTADOS POR CATEGORÍA',
        'HALLAZGOS EN SITIO',
      ]) {
        expect(find.text(titulo), findsWidgets, reason: titulo);
      }
      // Raúl pidió quitar el termómetro: queda la barra del inicio.
      expect(find.byType(TermometroGlobal), findsNothing);
      // El prerreporte documental tiene su propia página.
      for (final titulo in [
        'Prerreporte documental',
        'Información entregada',
        'Hallazgos preliminares',
        'Recomendaciones para Gemba',
      ]) {
        expect(find.text(titulo), findsNothing, reason: titulo);
      }
      // Arriba, los datos de la evaluación: 260 puntos, faltan 315 para 575.
      expect(find.text('Evaluación 260'), findsOne);
      expect(find.text('315'), findsOne);
      expect(find.text('4/84 evaluados'), findsOne);
      expect(find.text('155 / 250'), findsOne);
      expect(find.text('105 / 350'), findsOne);
      expect(find.text('60% · N3'), findsOne);
      expect(find.text('80% · N4'), findsOne);
      expect(find.text('100% · N5'), findsOne);
      // Dimensión 1: 125·3/5 + 75·4/5 + 50·2/5 = 155. Dimensión 2: 105·5/5.
      expect(find.text('155.0 pts'), findsOne);
      expect(find.text('105.0 pts'), findsOne);
      expect(find.text('260.0 / 800'), findsOne);
      // Los sistemas sin calificar también aparecen.
      expect(find.text('Reconocimiento'), findsWidgets);
      await _captura(t, 'dashboard');

      // Al calificar resultados se guarda y suma en la barra: 5/5 de 40.
      await t.tap(find.byTooltip('Editar calificación').first);
      await _espera(t);
      await t.drag(find.byType(Slider), const Offset(600, 0));
      await t.tap(find.text('Guardar'));
      await _espera(t);
      expect(find.text('Evaluación 300'), findsOne);
      expect(find.text('40 / 40'), findsOne);

      cals.filas = [
        ...cals.filas,
        _cal('3', 'Crear Valor para el Cliente', 'Valor', 'Gerente', 5, []),
      ];
      await t.tap(find.byTooltip('Actualizar'));
      await _espera(t);
      expect(find.text('320.0 / 800'), findsOne);
      expect(cals.empresas.toSet(), {'e1'});
    });

    testWidgets('al tocar una gráfica se filtran las demás y los hallazgos', (
      t,
    ) async {
      await _abrir(
        t,
        DashboardScreen(empresa: _empresa),
        prediagnostico: v2,
        calificaciones: cals,
        tamano: const Size(1280, 7200),
      );
      List<double> comp(String c) =>
          t.widget<GroupedBarChart>(find.byType(GroupedBarChart)).data[c]!;
      Finder en(Type grafica, String texto) =>
          find.descendant(of: find.byType(grafica), matching: find.text(texto));
      expect(find.text('Plan de desarrollo al día'), findsOne);
      // Sin tocar nada: las cuatro gráficas originales, en su orden.
      expect(find.textContaining('Evaluaciones y observaciones'), findsNothing);
      var y = 0.0;
      for (final titulo in [
        'Evaluación vs niveles Bronce · Plata · Shingo Prize',
        'PROGRESO DIMENSION',
        'Resumen por dimensión y rol (escala de comportamiento)',
        'Resultados por categoría (escala de resultados)',
        'EVALUACION-PRINCIPIO-ROL',
        'EVALUACION COMPORTAMIENTO-ROL',
        'EVALUACION SISTEMAS-ROL',
        'HALLAZGOS EN SITIO',
        'RESULTADOS POR CATEGORÍA',
      ]) {
        final arriba = t.getTopLeft(find.text(titulo)).dy;
        expect(arriba, greaterThan(y), reason: titulo);
        y = arriba;
      }

      // Sistema: solo quedan sus comportamientos, y el hallazgo es de EHS.
      await t.tap(en(HorizontalBarSystemsChart, 'Medición'));
      await _espera(t);
      expect(comp('Soporte'), [0, 0, 0]);
      expect(comp('Mentalidad'), [0, 5, 0]);
      expect(find.text('Sin hallazgos para este filtro.'), findsOne);
      expect(find.text('Evaluaciones y observaciones (1)'), findsOne);
      // El score oficial no cambia al filtrar.
      expect(find.text('260.0 / 800'), findsOne);

      await t.tap(en(HorizontalBarSystemsChart, 'EHS'));
      await _espera(t);
      expect(find.text('Plan de desarrollo al día'), findsOne);
      await _captura(t, 'filtrado');
      await t.tap(find.text('Plan de desarrollo al día'));
      await _espera(t);
      expect(
        find.textContaining('Revisa el PDI', findRichText: true),
        findsOne,
      );
      await t.tapAt(const Offset(640, 10));
      await _espera(t);

      await t.tap(find.text('Limpiar filtros'));
      await _espera(t);
      expect(comp('Mentalidad'), [0, 5, 0]);
      expect(find.textContaining('Evaluaciones y observaciones'), findsNothing);

      // Tocar la barra (no solo el nombre) también filtra.
      final caja = t.getRect(find.byType(GroupedBarChart));
      final nombre = t.getCenter(
        find.descendant(
          of: find.byType(GroupedBarChart),
          matching: find.textContaining('Mentali'),
        ),
      );
      await t.tapAt(Offset(nombre.dx, caja.bottom - 110));
      await _espera(t);
      expect(find.widgetWithText(InputChip, 'Mentalidad'), findsOne);
      expect(find.text('Evaluaciones y observaciones (1)'), findsOne);
    });

    testWidgets('finalizada: se ve pero no se edita', (t) async {
      await _abrir(
        t,
        DashboardScreen(empresa: _empresa),
        prediagnostico: v2,
        calificaciones: cals,
        tamano: const Size(1280, 7200),
        finalizada: true,
      );
      expect(find.text('Score global'), findsOne);
      expect(find.byTooltip('Editar calificación'), findsNothing);
    });

    testWidgets('si no puede leer, avisa y no muestra datos de otra empresa', (
      t,
    ) async {
      cals.error = StateError('sin permiso');
      await _abrir(
        t,
        DashboardScreen(empresa: _empresa),
        prediagnostico: v2,
        calificaciones: cals,
      );
      expect(find.text('Reintentar'), findsOne);
      expect(find.text('Score global'), findsNothing);
    });
  });

  group('Prerreporte', () {
    const secciones = [
      'Información entregada',
      'Sistemas declarados y sus KBI y KPI',
      'Reporte de logros: resultados según los lentes de madurez',
      'Reporte de encuesta previa: resultados por nivel',
      'Recomendaciones para Gemba',
      'Hallazgos preliminares',
      'Preguntas para las entrevistas',
    ];
    testWidgets('una sola página: dona arriba y todo en tablas', (t) async {
      await _abrir(
        t,
        PrereporteScreen(empresa: _empresa),
        prediagnostico: v2,
        tamano: const Size(1280, 2600),
      );
      expect(t.takeException(), isNull);
      expect(find.byType(TabBar), findsNothing);
      var y = 0.0;
      for (final s in secciones) {
        expect(find.text(s), findsOne, reason: s);
        final arriba = t.getTopLeft(find.text(s)).dy;
        expect(arriba, greaterThan(y), reason: s);
        y = arriba;
      }
      expect(
        find.descendant(
          of: find.byType(SeccionPrerreporte),
          matching: find.byType(TablaPre),
        ),
        findsNWidgets(secciones.length - 1),
      );
      // KBI, KPI y resumen de cada sistema; lo que no viene, no se inventa.
      expect(find.text('Líderes que responden en 48 horas'), findsOne);
      expect(find.text('Ideas por colaborador'), findsOne);
      expect(find.text('No declarado'), findsNWidgets(2));
      expect(find.textContaining('Hay evidencia en 1 de 4 lentes.'), findsOne);
      expect(
        find.text('Los documentos no traen información. Hay que pedirla.'),
        findsNWidgets(4),
      );
      expect(find.text('Debilidades'), findsOne);
      expect(find.text('Reciben metas y revisan ideas.'), findsOne);
      // Nada de la evaluación ni puntajes.
      expect(find.textContaining('Score'), findsNothing);
      // 1 + 2 + 33 de 36 requisitos: 3 + 5 + 92 = 100%.
      expect(find.text('Completo: 1 (3%)'), findsOne);
      expect(find.text('Incompleto: 2 (5%)'), findsOne);
      expect(find.text('No entregado: 33 (92%)'), findsOne);
      await _captura(t, 'prerreporte');

      // El detalle y la fuente, al tocar la fila.
      final h = _json('prerreporte_v2.json')['hallazgos'][0] as Map;
      await t.ensureVisible(find.text('${h['titulo']}').first);
      await t.tap(find.text('${h['titulo']}').first);
      await _espera(t);
      expect(
        find.textContaining(
          '${h['fuentes'][0]['documento']}',
          findRichText: true,
        ),
        findsWidgets,
      );
    });

    testWidgets('cabe en un teléfono', (t) async {
      await _abrir(
        t,
        PrereporteScreen(empresa: _empresa),
        prediagnostico: v2,
        tamano: const Size(400, 800),
      );
      expect(t.takeException(), isNull);
      await _captura(t, 'prerreporte_telefono');
    });

    testWidgets('lee un prerreporte anterior sin su puntaje', (t) async {
      await _abrir(
        t,
        PrereporteScreen(empresa: _empresa),
        prediagnostico: _Prediagnostico(
          EstadoPrediagnostico(
            estado: 'listo',
            resultado: _json('prereporte_ejemplo.json'),
          ),
        ),
        tamano: const Size(1280, 5000),
      );
      expect(t.takeException(), isNull);
      expect(find.text('Ver el anterior'), findsOne);
      expect(find.text('Hallazgos preliminares'), findsOne);
      expect(find.textContaining('encuesta previa'), findsNothing);
      await _captura(t, 'prerreporte_v1');
    });

    testWidgets('sin documentos invita a cargarlos', (t) async {
      await _abrir(
        t,
        PrereporteScreen(empresa: _empresa),
        prediagnostico: _Prediagnostico(EstadoPrediagnostico.pendiente),
      );
      expect(find.text('Cargar documentos'), findsOne);
    });
  });

  test('los porcentajes de la dona siempre suman 100', () {
    for (final v in [
      [1, 1, 1],
      [1, 2, 33],
      [0, 0, 36],
      [7, 11, 18],
    ]) {
      expect(porcentajes(v).fold(0, (a, b) => a + b), 100, reason: '$v');
    }
    expect(porcentajes([0, 0]), [0, 0]);
  });
}
