/**
 * Modelos para Libros Contables (Libro Diario, Libro Mayor y Balance de Comprobación).
 * Basados literalmente en la sección 4 de docs/frontend-contabilidad-finanzas-api-contract.md.
 */

export interface LibroDiarioConsultaDto {
  ejercicio?: number | null;
  periodo?: number | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  tipoOperacion?: string | null;
  numeroAsiento?: string | null;
  documento?: string | null;
  terceroId?: number | null;
  sucursalId?: number | null;
  centroCostoId?: number | null;
  cuentaCodigo?: string | null;
  monedaCodigo?: string | null;
  estado?: string | null;
  pagina?: number | null;
  tamanoPagina?: number | null;
}

export interface LibroDiarioLineaDto {
  asientoContableId: number;
  asientoContableDetalleId: number;
  numeroAsiento: string;
  fechaContable: string;
  glosa: string;
  documento?: string | null;
  codigoCuenta: string;
  nombreCuenta: string;
  debe: number;
  haber: number;
  monedaCodigo: string;
  tipoCambio: number;
  centroCostoId?: number | null;
  codigoCentroCosto?: string | null;
  sucursalId?: number | null;
  codigoSucursal?: string | null;
  terceroTipo?: string | null;
  terceroId?: number | null;
  tipoOperacionCodigo?: string | null;
  tipoDocumentoOrigen?: string | null;
  documentoOrigenId?: number | null;
  estado: string;
}

export interface LibroDiarioPaginadoDto {
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
  totalPaginas: number;
  totalDebePagina: number;
  totalHaberPagina: number;
  totalDebeConsulta: number;
  totalHaberConsulta: number;
  items: LibroDiarioLineaDto[];
}

export interface LibroMayorConsultaDto {
  cuentaCodigo?: string | null;
  cuentaDesde?: string | null;
  cuentaHasta?: string | null;
  ejercicio?: number | null;
  periodo?: number | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  sucursalId?: number | null;
  centroCostoId?: number | null;
  terceroId?: number | null;
  monedaCodigo?: string | null;
}

export interface LibroMayorMovimientoDto {
  asientoContableId: number;
  asientoContableDetalleId: number;
  numeroAsiento: string;
  fechaContable: string;
  glosa: string;
  referencia?: string | null;
  tipoOperacionCodigo?: string | null;
  sucursalId?: number | null;
  centroCostoId?: number | null;
  terceroId?: number | null;
  debe: number;
  haber: number;
  saldoAcumulado: number;
}

export interface LibroMayorCuentaDto {
  cuentaContableId: number;
  codigoCuenta: string;
  nombreCuenta: string;
  naturaleza: 'DEUDORA' | 'ACREEDORA' | string;
  saldoInicial: number;
  movimientoDebe: number;
  movimientoHaber: number;
  saldoFinal: number;
  movimientos: LibroMayorMovimientoDto[];
}

export interface LibroMayorResumenDto {
  totalCuentas: number;
  totalMovimientoDebe: number;
  totalMovimientoHaber: number;
}

export interface LibroMayorRespuestaDto {
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  monedaCodigo?: string | null;
  resumen: LibroMayorResumenDto;
  cuentas: LibroMayorCuentaDto[];
}

export interface BalanceComprobacionConsultaDto {
  ejercicio?: number | null;
  periodo?: number | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  nivel?: number | null;
  sucursalId?: number | null;
  centroCostoId?: number | null;
  monedaCodigo?: string | null;
  soloConMovimiento?: boolean | null;
}

export interface BalanceComprobacionLineaDto {
  cuentaContableId: number;
  codigo: string;
  nombre: string;
  nivel: number;
  naturaleza: 'DEUDORA' | 'ACREEDORA' | string;
  saldoInicialDebe: number;
  saldoInicialHaber: number;
  movimientoDebe: number;
  movimientoHaber: number;
  saldoFinalDebe: number;
  saldoFinalHaber: number;
}

export interface BalanceComprobacionDto {
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  monedaCodigo?: string | null;
  totalSaldoInicialDebe: number;
  totalSaldoInicialHaber: number;
  totalMovimientoDebe: number;
  totalMovimientoHaber: number;
  totalSaldoFinalDebe: number;
  totalSaldoFinalHaber: number;
  cuadraMovimientos: boolean;
  cuadraSaldos: boolean;
  lineas: BalanceComprobacionLineaDto[];
}
