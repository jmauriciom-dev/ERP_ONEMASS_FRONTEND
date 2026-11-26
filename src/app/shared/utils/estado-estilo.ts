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
    case 'Registrado':
    case 'Creado':
      return 'bg-secondary text-white';

    case 'Pendiente':
    case 'PendienteAprobacion':
    case 'EnAprobacion':
    case 'EnAutorizacion':
    case 'EnCierre':
    case 'Observada':
    case 'Observado':
    case 'Propuesto':
      return 'bg-warning text-dark border border-warning';

    case 'Autorizada':
    case 'Aprobada':
    case 'Aprobado':
    case 'Confirmada':
    case 'Confirmado':
    case 'Conforme':
    case 'Emitido':
    case 'Pagada':
    case 'Cobrada':
    case 'Aplicada':
    case 'Conciliada':
    case 'Contabilizado':
    case 'Contabilizada':
    case 'Repuesta':
    case 'Activa':
    case 'Activo':
    case 'Abierta':
    case 'ACTIVO':
    case 'ACTIVA':
      return 'bg-success text-white';

    case 'Ejecutada':
    case 'Ejecutado':
    case 'EnEjecucion':
    case 'EnProceso':
    case 'Programada':
    case 'Entregado':
    case 'Entregada':
    case 'Rendida':
    case 'Validado':
      return 'bg-info text-dark border border-info';

    case 'ParcialmentePagada':
    case 'ParcialmenteCobrada':
      return 'bg-primary text-white';

    case 'Rechazada':
    case 'Anulado':
    case 'Anulada':
    case 'Bloqueada':
    case 'Bloqueado':
    case 'Cerrado':
    case 'Cerrada':
    case 'Revertida':
    case 'Revertido':
    case 'Inactiva':
    case 'INACTIVO':
    case 'INACTIVA':
      return 'bg-danger text-white';

    default:
      return 'bg-secondary text-white';
  }
}
