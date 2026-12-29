import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lensys/evaluacion/application/modelo_evaluacion.dart';
import 'package:lensys/evaluacion/application/repositorios.dart';
import 'package:lensys/evaluacion/application/shingo_resultados.dart';
import 'package:lensys/evaluacion/application/sistemas.dart';
import 'package:lensys/evaluacion/application/tabla_datos.dart';
import 'package:lensys/evaluacion/data/evaluacion_finalizada.dart';
import 'package:lensys/evaluacion/domain/models/empresa.dart';
import 'package:lensys/evaluacion/domain/reporte_builder.dart';
import 'package:lensys/evaluacion/domain/scoring_service.dart';
import 'package:lensys/evaluacion/domain/shingo_catalogo.dart';
import 'package:lensys/evaluacion/presentation/charts/multiring.dart';
import 'package:lensys/evaluacion/presentation/screens/chat_screen.dart';
import 'package:lensys/evaluacion/presentation/widgets/dashboard/dashboard_chart_card.dart';
import 'package:lensys/evaluacion/presentation/widgets/dashboard/dashboard_sidebar.dart';
import 'package:lensys/evaluacion/presentation/widgets/dashboard/graficas_diagnostico.dart';
import 'package:lensys/evaluacion/presentation/widgets/dashboard/resumen_evaluacion.dart';
import 'package:lensys/evaluacion/presentation/widgets/drawer_lensys.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';
import 'package:lensys/evaluacion/presentation/widgets/shingo/tabla_resultados_shingo.dart';
import 'package:lensys/evaluacion/presentation/widgets/tabla_puntuacion_global.dart';
import 'package:lensys/evaluacion/reports/reporte_service.dart';

/// Dashboard de la evaluación de la empresa: score y niveles arriba, avance por
/// dimensión, tablas y las gráficas de principios, comportamientos y sistemas.
///
/// Todo sale de lo que captura el consultor. El prerreporte documental tiene
/// su propia página (`PrereporteScreen`) y no suma al score.
class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key, required this.empresa});

  final Empresa empresa;

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  final _scaffoldKey = GlobalKey<ScaffoldState>();

  ModeloEvaluacion? _modelo;
  Object? _error;
  bool _finalizada = false;
  List<Map<String, dynamic>> _hallazgosSitio = const [];
  bool _errorHallazgos = false;

  @override
  void initState() {
    super.initState();
    // Riverpod no permite cambiar providers mientras se construye la pantalla.
    WidgetsBinding.instance.addPostFrameCallback((_) => _cargar());
  }

  Future<void> _cargar() =>
      Future.wait([_cargarEvaluacion(), _cargarHallazgos()]);

  /// Carga las calificaciones de ESTA empresa. No se dibuja nada antes: lo
  /// que haya en memoria puede ser de otra.
  Future<void> _cargarEvaluacion() async {
    if (!mounted) return;
    setState(() {
      _error = null;
      _modelo = null;
    });
    final id = widget.empresa.id;
    final tablas = ref.read(tablaDatosProvider.notifier);
    final shingo = ref.read(shingoProvider.notifier);
    final escucha = ref.read(evaluacionAutoSyncProvider);
    ref.invalidate(sistemasCatalogoProvider);
    try {
      final modelo = await ref.read(modeloEvaluacionProvider(id).future);
      await tablas.sincronizarEmpresa(id);
      await shingo.abrirEmpresa(id);
      final finalizada = await EvaluacionFinalizada.esFinalizada(id);
      if (!mounted) return;
      setState(() {
        _modelo = modelo;
        _finalizada = finalizada;
      });
      escucha.iniciarEscucha(id).ignore();
    } catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  Future<void> _cargarHallazgos() async {
    if (!mounted) return;
    final repo = ref.read(prediagnosticoRepositoryProvider);
    try {
      final h = await repo.hallazgosDiagnostico(widget.empresa.id);
      if (!mounted) return;
      setState(() {
        _hallazgosSitio = h;
        _errorHallazgos = false;
      });
    } catch (e) {
      if (mounted) setState(() => _errorHallazgos = true);
      debugPrint('Sin hallazgos en sitio: $e');
    }
  }

  List<Map<String, dynamic>> get _filas => [
    for (final porAsociado in ref.read(tablaDatosProvider).tabla.values)
      for (final filas in porAsociado.values) ...filas,
  ];

  void _mensaje(String t) {
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t)));
    }
  }

  /// Genera y sube el reporte ('word' | 'pdf' | 'excel').
  Future<void> _generarReporte(String formato) async {
    final modelo = _modelo;
    if (modelo == null) return;
    final filas = _filas;
    _mensaje('Generando reporte...');
    await ReporteService.generarYSubirReporte(
      formato: formato.toUpperCase(),
      datos: ReporteBuilder.construir(
        raw: filas,
        dimensiones: ScoringService.procesarDimensiones(filas),
        benchmarkData: modelo.todasLasFilas,
      ),
      nombreEmpresa: widget.empresa.nombre,
      recomendaciones: const [],
      storage: ref.read(storageRepositoryProvider),
      onStatus: _mensaje,
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    key: _scaffoldKey,
    backgroundColor: fondoPre,
    drawer: const SizedBox(child: ChatWidgetDrawer()),
    endDrawer: const DrawerLensys(),
    appBar: AppBar(
      backgroundColor: azulPre,
      leading: IconButton(
        icon: const Icon(Icons.arrow_back, color: Colors.white),
        tooltip: 'Regresar',
        onPressed: () => Navigator.of(context).pop(),
      ),
      title: Text(
        'Dashboard - ${widget.empresa.nombre}',
        style: const TextStyle(color: Colors.white, fontSize: 20),
      ),
      centerTitle: true,
      actions: [
        IconButton(
          icon: const Icon(Icons.refresh, color: Colors.white),
          tooltip: 'Actualizar',
          onPressed: _cargar,
        ),
        IconButton(
          icon: const Icon(Icons.menu, color: Colors.white),
          tooltip: 'Menú',
          onPressed: () => _scaffoldKey.currentState?.openEndDrawer(),
        ),
      ],
    ),
    body: Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [..._diagnostico()],
            ),
          ),
        ),
        DashboardSidebar(
          onAbrirChat: () => _scaffoldKey.currentState?.openDrawer(),
          onGenerarReporte: _generarReporte,
        ),
      ],
    ),
  );

  List<Widget> _diagnostico() {
    ref.watch(tablaDatosProvider.select((s) => s.version));
    ref.watch(shingoProvider.select((s) => s.version));
    final catalogo = ref.watch(sistemasCatalogoProvider).value;
    final modelo = _modelo;
    if (_error != null) {
      return [
        Panel(
          titulo: 'No se pudo leer la evaluación',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('$_error'),
              const SizedBox(height: 12),
              ElevatedButton(
                onPressed: _cargarEvaluacion,
                child: const Text('Reintentar'),
              ),
            ],
          ),
        ),
      ];
    }
    if (modelo == null) {
      return const [
        Padding(
          padding: EdgeInsets.all(24),
          child: Center(child: CircularProgressIndicator()),
        ),
      ];
    }

    final tabla = ref.read(tablaDatosProvider).tabla;
    final hojas = ref.read(shingoProvider).tabla;
    final filas = _filas;
    final promedios = ScoringService.promediosPorDimensionYCargo(tabla);
    final datos = DatosEvaluacion(tabla: tabla, hojas: hojas, modelo: modelo);
    final categorias = datos.categorias;
    return [
      ResumenEvaluacion(datos: datos),
      DashboardChartCard(
        color: fondoGrafica,
        title: 'PROGRESO DIMENSION',
        child: MultiRingChart(
          // La misma suma ponderada de la tabla de score.
          puntosObtenidos: {
            for (final d in ShingoCatalogo.dimensiones)
              d.nombre:
                  TablaPuntuacionGlobal.puntosDimension(promedios, d.id) /
                  d.puntosMaximos *
                  5,
          },
        ),
      ),
      TablasEvaluacion(datos: datos),
      GraficasDiagnostico(
        filas: filas,
        modelo: modelo,
        sistemas: catalogo ?? ShingoCatalogo.sistemas,
        hallazgos: _hallazgosSitio,
        errorHallazgos: _errorHallazgos,
      ),
      DashboardChartCard(
        color: fondoGrafica,
        title: 'RESULTADOS POR CATEGORÍA',
        child: barrasPre(
          etiquetas: [
            for (final r in categorias)
              r.categoria.split('>').last.trim().replaceAll('/', ' / '),
          ],
          series: [
            [for (final r in categorias) r.porcentaje / 100],
          ],
          colores: const [azulPre],
          alto: 430,
        ),
      ),
      Panel(
        titulo: 'Score global',
        child: TablaPuntuacionGlobal(promediosPorDimension: promedios),
      ),
      Panel(
        titulo: 'Resultados',
        child: TablaResultadosShingo(resultados: hojas, editable: !_finalizada),
      ),
    ];
  }
}
