/**
 * Mapeo centralizado de clases Bootstrap para badges de estado con alto contraste visual (WCAG AA/AAA).
 */
export function obtenerClaseBadgeEstado(estado: string | null | undefined, bloqueada: boolean = false): string {
  if (bloqueada) {
    return 'bg-danger text-white border border-danger';
  }
  if (!estado) {
    return 'bg-secondary text-white';
  }

  switch (estado) {
    case 'Borrador':
    case 'Registrada':
      return 'bg-secondary text-white';

    case 'Pendiente':
    case 'PendienteAprobacion':
    case 'EnAutorizacion':
    case 'Observada':
    case 'Observado':
    case 'Propuesto':
      return 'bg-warning text-dark border border-warning';

    case 'Autorizada':
    case 'Aprobada':
    case 'Confirmada':
    case 'Emitido':
    case 'Pagada':
    case 'Cobrada':
    case 'Aplicada':
    case 'Contabilizado':
    case 'ACTIVO':
    case 'ACTIVA':
      return 'bg-success text-white';

    case 'Ejecutada':
    case 'EnEjecucion':
    case 'Validado':
      return 'bg-info text-dark border border-info';

    case 'ParcialmentePagada':
    case 'ParcialmenteCobrada':
      return 'bg-primary text-white';

    case 'Rechazada':
    case 'Anulado':
    case 'Anulada':
    case 'Bloqueada':
    case 'Revertida':
    case 'Revertido':
    case 'INACTIVO':
    case 'INACTIVA':
      return 'bg-danger text-white';

    default:
      return 'bg-secondary text-white';
  }
}
