import 'package:flutter/material.dart';

/// Sistemas de la evaluación como chips que se pueden quitar, con la opción
/// de agregar más.
class SistemasSeleccionados extends StatelessWidget {
  const SistemasSeleccionados({
    super.key,
    required this.sistemas,
    required this.scaleFactor,
    required this.onQuitar,
    required this.onAgregar,
  });

  final List<String> sistemas;
  final double scaleFactor;
  final ValueChanged<String> onQuitar;

  /// null mientras se guarda.
  final VoidCallback? onAgregar;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 12),
        Text(
          'Sistemas asociados',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 14 * scaleFactor,
          ),
        ),
        const SizedBox(height: 4),
        Wrap(
          spacing: 8.0,
          runSpacing: 4.0,
          children: [
            for (final s in sistemas)
              Chip(
                label: Text(s, style: TextStyle(fontSize: 12 * scaleFactor)),
                deleteButtonTooltipMessage: 'Quitar',
                onDeleted: onAgregar == null ? null : () => onQuitar(s),
              ),
            ActionChip(
              avatar: const Icon(Icons.add, size: 18),
              label: Text(
                'Agregar sistema',
                style: TextStyle(fontSize: 12 * scaleFactor),
              ),
              onPressed: onAgregar,
            ),
          ],
        ),
      ],
    );
  }
}
