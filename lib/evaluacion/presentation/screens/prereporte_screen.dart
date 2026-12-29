import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lensys/evaluacion/application/repositorios.dart';
import 'package:lensys/evaluacion/data/prediagnostico_repository.dart';
import 'package:lensys/evaluacion/domain/models/empresa.dart';
import 'package:lensys/evaluacion/domain/prerreporte.dart';
import 'package:lensys/evaluacion/presentation/screens/prereporte_anterior_screen.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/prereporte_widgets.dart';
import 'package:lensys/evaluacion/presentation/widgets/prereporte/seccion_prerreporte.dart';

/// Prerreporte documental de la empresa en una sola página que se desliza:
/// dona de lo entregado y, debajo, las tablas. No tiene puntuaciones; la
/// evaluación está en `DashboardScreen`.
class PrereporteScreen extends ConsumerStatefulWidget {
  const PrereporteScreen({super.key, required this.empresa});

  final Empresa empresa;

  @override
  ConsumerState<PrereporteScreen> createState() => _PrereporteScreenState();
}

class _PrereporteScreenState extends ConsumerState<PrereporteScreen> {
  EstadoPrediagnostico? _estado;
  Prerreporte? _pre;
  String? _error;

  @override
  void initState() {
    super.initState();
    _cargar();
  }

  Future<void> _cargar() async {
    try {
      final e = await ref
          .read(prediagnosticoRepositoryProvider)
          .estado(widget.empresa.id);
      if (!mounted) return;
      setState(() {
        _estado = e;
        // Mientras se analiza de nuevo se sigue viendo el último resultado.
        _pre = e.resultado == null ? null : Prerreporte(e.resultado!);
        _error = null;
      });
    } catch (e) {
      if (mounted) setState(() => _error = '$e');
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: fondoPre,
    appBar: AppBar(
      backgroundColor: azulPre,
      iconTheme: const IconThemeData(color: Colors.white),
      title: Text(
        'Prereporte · ${widget.empresa.nombre}',
        style: const TextStyle(color: Colors.white),
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.history, color: Colors.white),
          tooltip: 'Prereporte anterior',
          onPressed:
              () => Navigator.push(
                context,
                MaterialPageRoute(
                  builder:
                      (_) => PrereporteAnteriorScreen(empresa: widget.empresa),
                ),
              ),
        ),
        IconButton(
          icon: const Icon(Icons.refresh, color: Colors.white),
          tooltip: 'Actualizar',
          onPressed: _cargar,
        ),
      ],
    ),
    body: SingleChildScrollView(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_pre != null) DonaEntrega(pre: _pre),
          SeccionPrerreporte(
            empresa: widget.empresa,
            estado: _estado,
            pre: _pre,
            error: _error,
            onRecargar: _cargar,
          ),
        ],
      ),
    ),
  );
}
