import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lensys/evaluacion/application/repositorios.dart';
import 'package:lensys/evaluacion/data/asistente_repository.dart';
import 'package:lensys/evaluacion/data/calificacion_repository.dart';
import 'package:lensys/evaluacion/data/sistemas_asociados_repository.dart';
import 'package:lensys/evaluacion/domain/models/asociado.dart';
import 'package:lensys/evaluacion/domain/models/calificacion.dart';
import 'package:lensys/evaluacion/domain/models/principio_json.dart';
import 'package:lensys/evaluacion/domain/shingo_catalogo.dart';
import 'package:lensys/evaluacion/domain/texto.dart';
import 'package:lensys/evaluacion/presentation/screens/comportamiento_evaluacion_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Ver dashboards_test.dart: guarda capturas para revisarlas a la vista.
const _capturas = String.fromEnvironment('CAPTURAS');

final _cliente = SupabaseClient('http://127.0.0.1:1', 'clave');

class _Sistemas extends SistemasAsociadosRepository {
  _Sistemas() : super(_cliente);
  final filas = [
    for (final (i, n) in ShingoCatalogo.sistemas.indexed)
      {'id': i + 1, 'nombre': n},
  ];

  @override
  Future<List<Map<String, dynamic>>> listar() async => List.of(filas);
  @override
  Future<Map<String, dynamic>> agregar(String nombre) async => {
    'id': 99,
    'nombre': nombre,
  };
}

class _Asistente extends AsistenteRepository {
  _Asistente() : super(_cliente);
  Map<String, dynamic>? actual;

  @override
  Future<GuiaAsistente> guia({
    required String empresaId,
    required Map<String, dynamic> actual,
  }) async {
    this.actual = actual;
    return GuiaAsistente.fromJson({
      'contexto_previo': 'Declara planes de desarrollo sin cifras.',
      'preguntas': [
        {'texto': '¿Cuándo revisaste el último plan?', 'referencia': 'H02'},
      ],
      'pide': 'Un plan de desarrollo vigente.',
      'escucha_verde': 'Da cifras sin buscarlas.',
      'escucha_rojo': 'Dice que lo ve RH.',
      'despues_sigue': 'Un operador de su área.',
    });
  }
}

class _AnalisisBreve extends _Asistente {
  @override
  Future<AnalisisAsistente> analizar({
    required String empresaId,
    required Map<String, dynamic> calificacionGuardada,
    required List<Map<String, dynamic>> calificaciones,
  }) async => const AnalisisAsistente(
    resumen: 'Falta contrastar con operativos.',
    prioridades: [
      PrioridadAsistente(
        comportamiento: 'Soporte',
        rol: 'miembros',
        motivo: 'cobertura',
        donde: 'Línea 2',
        razon: 'Solo hay una entrevista.',
        queHacer: '¿Quién revisa tu plan?',
        referencia: 'H02',
      ),
    ],
    coberturaPorRol: {},
  );
}

class _Calificaciones extends CalificacionRepository {
  _Calificaciones(this.previa) : super(client: _cliente);
  final Calificacion? previa;
  Calificacion? guardada;

  @override
  Future<Calificacion?> getCalificacionExistente({
    required String idAsociado,
    required String idEmpresa,
    required int idDimension,
    required String comportamiento,
  }) async => previa;
  @override
  Future<bool> guardar(Calificacion c, {String? evidenciaLocal}) async {
    guardada = c;
    return true;
  }
}

Calificacion _previa(List<String> sistemas) => Calificacion(
  id: 'c1',
  idAsociado: 'a1',
  idEmpresa: 'e1',
  idDimension: 1,
  comportamiento: 'Soporte',
  principioNombre: 'Respetar A Cada Individuo',
  puntaje: 3,
  fechaEvaluacion: DateTime(2026, 12, 21),
  observaciones: 'obs',
  sistemas: sistemas,
  cargo: 'Gerente',
);

Future<(_Asistente, _Calificaciones)> _abrir(
  WidgetTester t, {
  Calificacion? editar,
  Calificacion? previa,
}) async {
  SharedPreferences.setMockInitialValues({});
  // Sin letras reales las pruebas usan cuadros anchos: hace falta más espacio.
  t.view.physicalSize = Size(_capturas.isEmpty ? 900 : 420, 1100);
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  final asistente = _AnalisisBreve();
  final cals = _Calificaciones(previa);
  await t.pumpWidget(
    RepaintBoundary(
      child: ProviderScope(
        overrides: [
          sistemasAsociadosRepositoryProvider.overrideWithValue(_Sistemas()),
          asistenteRepositoryProvider.overrideWithValue(asistente),
          calificacionRepositoryProvider.overrideWithValue(cals),
        ],
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          home: ComportamientoEvaluacionScreen(
            principio: PrincipioJson(
              nombre: 'Respetar a Cada Individuo',
              benchmarkComportamiento: 'Soporte: Invertimos en el desarrollo.',
              benchmarkPorNivel: 'Los gerentes revisan los planes.',
              nivel: 'GERENTE',
              preguntas: '',
              calificaciones: const {},
              comportamientos: const [],
            ),
            asociado: Asociado(
              id: 'a1',
              nombre: 'Persona',
              cargo: 'Gerente',
              puesto: 'Producción',
              empresaId: 'e1',
              empleadosAsociados: const [],
              progresoDimensiones: const {},
              comportamientosEvaluados: const {},
              antiguedad: 1,
            ),
            evaluacionId: 'e1',
            dimensionId: '1',
            empresaId: 'e1',
            calificacionExistente: editar,
          ),
        ),
      ),
    ),
  );
  await t.pumpAndSettle();
  return (asistente, cals);
}

Future<void> _captura(WidgetTester t, String nombre) async {
  if (_capturas.isEmpty) return;
  await t.runAsync(() async {
    final b = t.renderObject<RenderRepaintBoundary>(
      find.byType(RepaintBoundary).first,
    );
    final png = await (await b.toImage(
      pixelRatio: 2,
    )).toByteData(format: ui.ImageByteFormat.png);
    await File(
      '$_capturas/$nombre.png',
    ).writeAsBytes(png!.buffer.asUint8List());
  });
}

void main() {
  setUpAll(() async {
    // Fuera del reloj simulado: el cliente crea un temporizador.
    _cliente;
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
  });

  test('los 28 comportamientos tienen sistemas y todos existen', () {
    final catalogo = ShingoCatalogo.sistemas.map(normalizarParaComparar);
    final comps = ShingoCatalogo.sistemasRecomendadosPorComportamiento.keys;
    expect(comps.length, 28);
    for (final c in comps) {
      expect(ShingoCatalogo.sistemasDe(c), isNotEmpty, reason: c);
      for (final s in ShingoCatalogo.sistemasDe(c)) {
        expect(catalogo, contains(normalizarParaComparar(s)), reason: '$c: $s');
      }
    }
    expect(ShingoCatalogo.sistemasDe('Otro'), isEmpty);
  });

  testWidgets('trae los sistemas del comportamiento y permite agregar más', (
    t,
  ) async {
    final (asistente, _) = await _abrir(t);
    const suyos = ['Desarrollo de Personal', 'Medición', 'Reconocimiento'];
    for (final s in suyos) {
      expect(find.widgetWithText(Chip, s), findsOne);
    }
    expect(asistente.actual!['sistemas'], suyos);
    await _captura(t, 'captura');

    // Agregar uno del catálogo conserva los que ya estaban.
    await t.tap(find.text('Agregar sistema'));
    await t.pumpAndSettle();
    await t.tap(
      find.descendant(
        of: find.widgetWithText(ListTile, 'EHS'),
        matching: find.byType(Checkbox),
      ),
    );
    await t.tap(find.byIcon(Icons.check));
    await t.pumpAndSettle();
    for (final s in [...suyos, 'EHS']) {
      expect(find.widgetWithText(Chip, s), findsOne);
    }

    // Uno nuevo queda marcado al crearlo; quitar funciona.
    await t.tap(find.text('Agregar sistema'));
    await t.pumpAndSettle();
    await t.enterText(
      find.widgetWithText(TextField, 'Nuevo sistema'),
      'Tutorías',
    );
    await t.tap(find.text('Añadir'));
    await t.pumpAndSettle();
    await t.tap(find.byIcon(Icons.check));
    await t.pumpAndSettle();
    expect(find.widgetWithText(Chip, 'Tutorías'), findsOne);
    await t.tap(
      find.descendant(
        of: find.widgetWithText(Chip, 'Medición'),
        matching: find.byTooltip('Quitar'),
      ),
    );
    await t.pumpAndSettle();
    expect(find.widgetWithText(Chip, 'Medición'), findsNothing);
  });

  testWidgets('el asistente muestra lo esencial y el detalle al pedirlo', (
    t,
  ) async {
    await _abrir(t);
    expect(find.textContaining('último plan', findRichText: true), findsOne);
    expect(find.textContaining('lo ve RH', findRichText: true), findsNothing);
    await t.tap(find.text('Ver detalle'));
    await t.pumpAndSettle();
    expect(find.textContaining('lo ve RH', findRichText: true), findsOne);
    expect(find.textContaining('sin cifras', findRichText: true), findsOne);
  });

  testWidgets('al editar conserva los sistemas guardados', (t) async {
    await _abrir(t, editar: _previa(['SIGIM']));
    expect(find.widgetWithText(Chip, 'SIGIM'), findsOne);
    expect(find.widgetWithText(Chip, 'Medición'), findsNothing);
    // Uno que no está en el catálogo tampoco se pierde al elegir otros.
    await t.tap(find.text('Agregar sistema'));
    await t.pumpAndSettle();
    await t.tap(find.byIcon(Icons.check));
    await t.pumpAndSettle();
    expect(find.widgetWithText(Chip, 'SIGIM'), findsOne);
  });

  testWidgets('no reemplaza los de una calificación previa sin querer', (
    t,
  ) async {
    final (_, cals) = await _abrir(t, previa: _previa(['SIGIM']));
    await t.enterText(find.byType(TextField), 'Nota de prueba');
    await t.ensureVisible(find.text('Guardar Evaluación'));
    await t.pump();
    // El indicador de guardado no deja de animarse: se avanza a mano.
    Future<void> avanzar() async {
      for (var i = 0; i < 6; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
    }

    await t.tap(find.text('Guardar Evaluación'));
    await avanzar();
    await t.tap(find.text('Sí'));
    await avanzar();
    expect(cals.guardada!.sistemas, ['SIGIM']);

    // "¿Qué sigue?" muestra qué hacer; el porqué, solo al pedirlo.
    expect(find.text('¿Quién revisa tu plan?'), findsOne);
    expect(find.textContaining('una entrevista'), findsNothing);
    await t.tap(find.text('Ver detalle').last);
    await avanzar();
    expect(find.textContaining('una entrevista'), findsOne);
    // La accesibilidad simulada falla dentro de Flutter (object.dart) al abrir
    // el diálogo con el campo de notas deshabilitado.
  }, semanticsEnabled: false);
}
