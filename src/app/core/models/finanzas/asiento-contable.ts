/**
 * Modelos para Asientos Contables según contrato API de Finanzas.
 */

export interface LineaAsientoContableDto {
  lineaAsientoId?: number;
  asientoContableDetalleId?: number;
  cuentaContableId?: number;
  cuentaContableCodigo?: string;
  codigoCuenta?: string;
  cuentaContableNombre?: string;
  nombreCuenta?: string;
  naturalezaCodigo?: string;
  centroCostoId?: number | null;
  codigoCentroCosto?: string | null;
  nombreCentroCosto?: string | null;
  sucursalId?: number | null;
  debe: number;
  haber: number;
  referencia?: string | null;
  descripcion?: string | null;
  glosa?: string | null;
}

export interface AsientoContableConsultaDto {
  asientoContableId: number;
  pagoProveedorId?: number | null;
  ordenPagoId?: number | null;
  referenciaBancaria?: string | null;
  numeroAsiento: string;
  fechaContable: string;
  tipoOperacionCodigo?: string;
  monedaCodigo?: string;
  tipoCambio?: number | null;
  periodoContableId?: number | null;
  sucursalId?: number | null;
  sucursalNombre?: string | null;
  anio?: number | null;
  año?: number | null;
  mes?: number | null;
  nombrePeriodo?: string | null;
  glosa: string;
  estado: string;
  totalDebe: number;
  totalHaber: number;
  fechaCreacion?: string | null;
  creador?: string | null;
  fechaModificacion?: string | null;
  habilitado?: boolean;
  creadoPorUsuarioId?: number | null;
  modificadoPorUsuarioId?: number | null;
  asientoReversadoId?: number | null;
  numeroAsientoReversado?: string | null;
  asientoReversionId?: number | null;
  numeroAsientoReversion?: string | null;
  lineas?: LineaAsientoContableDto[];
  detalles?: LineaAsientoContableDto[];
  asientoContableDetalles?: LineaAsientoContableDto[];
  rowVersion: string;
  esExistente?: boolean;
}

export interface AsientoContableFiltroDto {
  ejercicio?: number | null;
  periodo?: string | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  estado?: string | null;
  tipoOperacion?: string | null;
  numeroAsiento?: string | null;
  sucursalId?: number | null;
  pagina?: number;
  tamanoPagina?: number;
}

export interface AsientoContablePaginadoDto {
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
  totalPaginas: number;
  totalDebeConsulta: number;
  totalHaberConsulta: number;
  items: AsientoContableConsultaDto[];
}

export type TipoOperacionAsientoManual = 'ASIENTO_MANUAL' | 'AJUSTE_CONTABLE';

export interface LineaAsientoManualDto {
  cuentaContableId: number;
  centroCostoId?: number | null;
  sucursalId?: number | null;
  debe: number;
  haber: number;
  referencia?: string | null;
}

export interface CrearAsientoManualDto {
  tipoOperacionCodigo: TipoOperacionAsientoManual;
  fechaContable: string;
  monedaCodigo: string;
  tipoCambio?: number | null;
  sucursalId?: number | null;
  glosa: string;
  lineas: LineaAsientoManualDto[];
}

export interface EditarAsientoManualDto extends CrearAsientoManualDto {
  rowVersion: string;
}

export interface ReversarAsientoContableDto {
  fechaReversion: string;
  periodoReversionId: number;
  motivo: string;
  rowVersion: string;
}

export interface ReversarAsientoRespuestaDto {
  tipoResultado: 'CREADO' | 'EXISTENTE' | string;
  mensaje: string;
  asientoOriginalId: number;
  numeroAsientoOriginal: string;
  asientoReversion: AsientoContableConsultaDto;
}

export interface GenerarAsientoPagoProveedorDto {
  rowVersionPagoProveedor: string;
}

export interface ContabilizarAsientoDto {
  rowVersion: string;
}

export interface ContabilizarAsientoRespuestaDto {
  asientoContableId: number;
  numeroAsiento: string;
  fechaContable?: string;
  tipoOperacionCodigo?: string;
  monedaCodigo?: string;
  glosa?: string;
  totalDebe?: number;
  totalHaber?: number;
  estado: string;
  fechaModificacion?: string | null;
  fechaContabilizacion?: string;
  tipoResultado?: 'CONTABILIZADO' | 'EXISTENTE' | string;
  mensaje: string;
  detalles?: LineaAsientoContableDto[];
  rowVersion: string;
}
