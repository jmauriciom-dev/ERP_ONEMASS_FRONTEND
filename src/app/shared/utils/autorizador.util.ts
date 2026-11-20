import { AutorizacionPagoDto } from '../../core/models/finanzas';

/**
 * Obtiene la representación legible y segura del autorizador según el orden de prioridad contractual:
 * 1. Nombre del autorizador (si existe y no está vacío).
 * 2. "Usuario #<usuarioAutorizadorId>" (si existe ID válido).
 * 3. "Autorizador no disponible" (si faltan ambos).
 * Nunca retorna undefined, null, "Usuario #undefined" ni cadena vacía.
 */
export function obtenerNombreAutorizador(
  aut: Partial<AutorizacionPagoDto> | any
): string {
  if (!aut || typeof aut !== 'object') {
    return 'Autorizador no disponible';
  }

  const nombre = aut.usuarioAutorizador || aut.nombreAutorizador || aut.usuarioAutorizadorNombre;
  if (typeof nombre === 'string' && nombre.trim().length > 0 && nombre.trim() !== 'undefined' && nombre.trim() !== 'null') {
    return nombre.trim();
  }

  const id = aut.usuarioAutorizadorId ?? aut.usuarioId;
  if (
    id !== undefined &&
    id !== null &&
    String(id).trim().length > 0 &&
    String(id) !== 'undefined' &&
    String(id) !== 'null' &&
    !isNaN(Number(id)) &&
    Number(id) > 0
  ) {
    return `Usuario #${id}`;
  }

  return 'Autorizador no disponible';
}
