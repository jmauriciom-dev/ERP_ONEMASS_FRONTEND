/**
 * Modelos y filtros para Estados Financieros Oficiales (Fase 4D)
 * según EstadosFinancierosDtos.cs del Backend.
 */

export type TipoReporteEstadoFinanciero =
  | 'situacion-financiera'
  | 'estado-resultados'
  | 'flujo-efectivo';

export interface EstadoSituacionFinancieraFiltroDto {
  fechaCorte?: string | null;
  ejercicio?: number | null;
  sucursalId?: number | null;
  monedaCodigo?: string | null;
}

export interface EstadoResultadosFiltroDto {
  ejercicio?: number | null;
  periodo?: string | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  sucursalId?: number | null;
  centroCostoId?: number | null;
  monedaCodigo?: string | null;
}

export interface FlujoEfectivoFiltroDto {
  ejercicio?: number | null;
  periodo?: string | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  sucursalId?: number | null;
  monedaCodigo?: string | null;
}

export interface LineaEstadoFinancieroDto {
  cuentaContableId: number;
  codigo: string;
  nombre: string;
  subgrupo: string;
  importe: number;
}

export interface SeccionEstadoFinancieroDto {
  codigo: string;
  nombre: string;
  subtotal: number;
  lineas: LineaEstadoFinancieroDto[];
}

export interface EstadoSituacionFinancieraDto {
  fechaCorte: string;
  ejercicio?: number | null;
  sucursalId?: number | null;
  monedaCodigo?: string | null;
  activoCorriente: SeccionEstadoFinancieroDto;
  activoNoCorriente: SeccionEstadoFinancieroDto;
  pasivoCorriente: SeccionEstadoFinancieroDto;
  pasivoNoCorriente: SeccionEstadoFinancieroDto;
  patrimonio: SeccionEstadoFinancieroDto;
  resultadoEjercicio: number;
  totalActivo: number;
  totalPasivo: number;
  totalPatrimonio: number;
  totalPasivoYPatrimonio: number;
  diferencia: number;
  cuadra: boolean;
}

export interface EstadoResultadosDto {
  ejercicio?: number | null;
  periodo?: string | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  sucursalId?: number | null;
  centroCostoId?: number | null;
  monedaCodigo?: string | null;
  ingresosOperacionales: number;
  costoVentas: number;
  utilidadBruta: number;
  gastosVentas: number;
  gastosAdministrativos: number;
  otrosIngresosOperativos: number;
  otrosGastosOperativos: number;
  otrosIngresos: number;
  otrosGastos: number;
  ingresosFinancieros: number;
  gastosFinancieros: number;
  resultadoOperativo: number;
  resultadoAntesImpuestos: number;
  impuestoRenta: number;
  resultadoNeto: number;
  secciones: SeccionEstadoFinancieroDto[];
}

export interface FlujoEfectivoItemDto {
  asientoContableId: number;
  numeroAsiento: string;
  fechaContable: string;
  tipoOperacionCodigo: string;
  glosa: string;
  cuentaContrapartida: string;
  entrada: number;
  salida: number;
  neto: number;
}

export interface ActividadFlujoEfectivoDto {
  codigo: string;
  nombre: string;
  totalEntradas: number;
  totalSalidas: number;
  flujoNeto: number;
  movimientos: FlujoEfectivoItemDto[];
}

export interface FlujoEfectivoCuentaMayorDto {
  cuentaContableId: number;
  codigo: string;
  nombre: string;
  saldoInicial: number;
  movimientoDebe: number;
  movimientoHaber: number;
  saldoFinal: number;
}

export interface FlujoEfectivoDto {
  ejercicio?: number | null;
  periodo?: string | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  sucursalId?: number | null;
  monedaCodigo?: string | null;
  cuentasEfectivoIncluidas: string[];
  saldoInicial: number;
  totalEntradas: number;
  totalSalidas: number;
  flujoNeto: number;
  saldoFinal: number;
  saldoFinalLibroMayor: number;
  diferenciaConciliacion: number;
  conciliado: boolean;
  movimientosInternosExcluidos: number;
  operacion: ActividadFlujoEfectivoDto;
  inversion: ActividadFlujoEfectivoDto;
  financiamiento: ActividadFlujoEfectivoDto;
  detalleLibroMayorEfectivo: FlujoEfectivoCuentaMayorDto[];
}

export interface ArchivoCsvDescargadoDto {
  blob: Blob;
  nombreArchivo: string;
}
