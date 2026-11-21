import { CuentaPorCobrarListaDto, LineaAsientoContableDto } from '../../core/models/finanzas';

/**
 * Resuelve la referencia/descripción de una línea de asiento contable respetando
 * la prioridad contractual: referencia -> descripcion -> glosa -> '—'.
 * Nunca retorna undefined, null ni cadena vacía.
 */
export function obtenerReferenciaLineaAsiento(
  linea: Partial<LineaAsientoContableDto> | null | undefined,
): string {
  if (!linea) return '—';
  const candidatos = [linea.referencia, linea.descripcion, linea.glosa];
  for (const val of candidatos) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '—';
}

/**
 * Regla de vencimiento contractual para Cuentas por Cobrar (§13):
 * Vencida únicamente si fechaVencimiento < hoy, saldoPendiente > 0,
 * estado != Cobrada, estado != Anulada y habilitado !== false.
 */
export function estaVencidaCuentaPorCobrar(
  cuenta: Partial<CuentaPorCobrarListaDto> | null | undefined,
  fechaReferencia: Date = new Date(),
): boolean {
  if (!cuenta) return false;
  if (cuenta.habilitado === false) return false;
  if (cuenta.estado === 'Cobrada' || cuenta.estado === 'Anulada') return false;
  if (typeof cuenta.saldoPendiente !== 'number' || cuenta.saldoPendiente <= 0) return false;
  if (!cuenta.fechaVencimiento) return false;

  const soloFecha = String(cuenta.fechaVencimiento).split('T')[0];
  const partes = soloFecha.split('-').map(Number);
  if (partes.length < 3 || partes.some(isNaN)) return false;

  const fechaVenc = new Date(partes[0], partes[1] - 1, partes[2]);
  const hoy = new Date(
    fechaReferencia.getFullYear(),
    fechaReferencia.getMonth(),
    fechaReferencia.getDate(),
  );

  return fechaVenc < hoy;
}

/**
 * Formatea la referencia bancaria de una cobranza sin inventar valores sintéticos (nunca REF-${id}).
 */
export function formatearReferenciaCobranza(referencia: string | null | undefined): string {
  if (!referencia || !referencia.trim()) {
    return 'Referencia no disponible';
  }
  return referencia.trim().toUpperCase();
}

/**
 * Descarga un archivo Blob (CSV oficial del Backend) de forma segura en navegador.
 */
export function descargarBlobCsv(blob: Blob, nombreArchivo: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
