import 'package:flutter/material.dart';

/// Muestra u oculta el detalle de una respuesta breve del asistente.
class BotonDetalle extends StatelessWidget {
  const BotonDetalle({
    super.key,
    required this.abierto,
    required this.onCambio,
  });

  final bool abierto;
  final ValueChanged<bool> onCambio;

  @override
  Widget build(BuildContext context) => TextButton.icon(
    style: TextButton.styleFrom(
      padding: EdgeInsets.zero,
      visualDensity: VisualDensity.compact,
      foregroundColor: const Color(0xFF003056),
    ),
    icon: Icon(abierto ? Icons.expand_less : Icons.expand_more, size: 18),
    label: Text(abierto ? 'Ocultar detalle' : 'Ver detalle'),
    onPressed: () => onCambio(!abierto),
  );
}
