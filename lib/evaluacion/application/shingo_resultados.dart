import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lensys/evaluacion/application/repositorios.dart';
import 'package:lensys/evaluacion/domain/models/shingo_result_data.dart';
import 'package:lensys/evaluacion/domain/shingo_catalogo.dart';

Map<String, ShingoResultData> _tablaInicial() => {
  for (var cat in ShingoCatalogo.categoriasResultados) cat: ShingoResultData(),
};

/// Hojas de resultados Shingo de la evaluación en curso. Las pantallas
/// modifican `tabla` en sitio y luego llaman a [ShingoNotifier.guardar].
class ShingoState {
  const ShingoState(this.tabla, this.version, {this.empresaId});

  final Map<String, ShingoResultData> tabla;
  final int version;

  /// Empresa a la que pertenecen las hojas; null si no hay una abierta.
  final String? empresaId;
}

class ShingoNotifier extends Notifier<ShingoState> {
  @override
  ShingoState build() => ShingoState(_tablaInicial(), 0);

  Map<String, ShingoResultData> get tabla => state.tabla;

  void _poner(Map<String, ShingoResultData> tabla) {
    state = ShingoState(tabla, state.version + 1, empresaId: state.empresaId);
  }

  /// Abre las hojas de [empresaId]: las guardadas en el dispositivo o, si no
  /// hay, las últimas registradas en el servidor. Cada empresa tiene las
  /// suyas, para no mostrar resultados de otra.
  Future<void> abrirEmpresa(String empresaId) async {
    if (state.empresaId == empresaId) return;
    state = ShingoState(
      _tablaInicial(),
      state.version + 1,
      empresaId: empresaId,
    );
    final cache = ref.read(evaluacionCacheProvider);
    if ((await cache.cargarObservaciones(empresaId: empresaId)).isNotEmpty) {
      if (state.empresaId == empresaId) await cargar();
      return;
    }
    try {
      final remotas = await ref
          .read(shingoRepositoryProvider)
          .cargarHojasRecientes(empresaId);
      if (state.empresaId == empresaId && remotas.isNotEmpty) {
        _poner({..._tablaInicial(), ...remotas});
      }
    } catch (e) {
      debugPrint('No se pudieron leer los resultados del servidor: $e');
    }
  }

  /// Deja de mostrar las hojas de la empresa abierta (siguen guardadas).
  void cerrarEmpresa() =>
      state = ShingoState(_tablaInicial(), state.version + 1);

  /// true si el dispositivo tiene hojas guardadas por una versión anterior,
  /// que no anotaba de qué empresa eran, y no se ha dicho que no son de la
  /// empresa abierta.
  Future<bool> hayHojasSinEmpresa() async {
    final id = state.empresaId;
    if (id == null) return false;
    final cache = ref.read(evaluacionCacheProvider);
    if (await cache.observacionesRechazadas(id)) return false;
    return _leer(await cache.cargarObservaciones()).values.any(_conDatos);
  }

  static bool _conDatos(ShingoResultData h) =>
      h.calificacion > 0 ||
      h.campos.values.any((v) => v.trim().isNotEmpty) ||
      h.subcategorias.values.any(_conDatos);

  /// Asigna a la empresa abierta las hojas guardadas sin empresa, o anota
  /// que no son suyas (se conservan para la empresa correcta).
  Future<void> resolverHojasSinEmpresa({required bool sonDeEstaEmpresa}) async {
    final id = state.empresaId;
    if (id == null) return;
    final cache = ref.read(evaluacionCacheProvider);
    if (!sonDeEstaEmpresa) return cache.rechazarObservaciones(id);
    await cache.guardarObservaciones(
      await cache.cargarObservaciones(),
      empresaId: id,
    );
    await cache.limpiarObservaciones();
    await cargar();
  }

  /// Guarda la tabla en la cache local y avisa a quien escucha.
  Future<void> guardar() async {
    final Map<String, String> data = {};
    for (final e in state.tabla.entries) {
      data[e.key] = jsonEncode(e.value.toJson());
    }
    await ref
        .read(evaluacionCacheProvider)
        .guardarObservaciones(data, empresaId: state.empresaId);
    _poner(state.tabla);
  }

  /// Carga la tabla desde la cache local.
  Future<void> cargar() async {
    final data = await ref
        .read(evaluacionCacheProvider)
        .cargarObservaciones(empresaId: state.empresaId);
    _poner({..._tablaInicial(), ..._leer(data)});
  }

  static Map<String, ShingoResultData> _leer(Map<String, String> data) {
    final Map<String, ShingoResultData> loaded = {};
    for (final e in data.entries) {
      try {
        final decoded = jsonDecode(e.value) as Map<String, dynamic>;
        loaded[e.key] = ShingoResultData.fromJson(decoded);
      } catch (_) {}
    }
    return loaded;
  }

  /// Reemplaza las hojas en Supabase y sube las imágenes.
  Future<void> sincronizarRemoto({
    required String empresaId,
    required String evaluacionId,
  }) {
    return ref
        .read(shingoRepositoryProvider)
        .reemplazarHojas(
          empresaId: empresaId,
          evaluacionId: evaluacionId,
          tabla: state.tabla,
        );
  }
}

final shingoProvider = NotifierProvider<ShingoNotifier, ShingoState>(
  ShingoNotifier.new,
);
