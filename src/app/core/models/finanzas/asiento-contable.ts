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
  centroCostoId?: number | null;
  debe: number;
  haber: number;
  referencia?: string | null;
  descripcion?: string | null;
  glosa?: string | null;
}

export interface AsientoContableConsultaDto {
  asientoContableId: number;
  pagoProveedorId?: number | null;
  numeroAsiento: string;
  fechaContable: string;
  tipoOperacionCodigo?: string;
  monedaCodigo?: string;
  periodoContableId?: number | null;
  anio?: number | null;
  año?: number | null;
  mes?: number | null;
  nombrePeriodo?: string | null;
  glosa: string;
  estado: string;
  totalDebe: number;
  totalHaber: number;
  lineas?: LineaAsientoContableDto[];
  detalles?: LineaAsientoContableDto[];
  asientoContableDetalles?: LineaAsientoContableDto[];
  rowVersion: string;
  esExistente?: boolean;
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
  estado: string;
  fechaContabilizacion: string;
  mensaje: string;
  rowVersion: string;
}
