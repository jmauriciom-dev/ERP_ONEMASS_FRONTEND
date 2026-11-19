/**
 * Modelos para Asientos Contables según contrato API de Finanzas.
 */

export interface LineaAsientoContableDto {
  lineaAsientoId: number;
  cuentaContableId: number;
  cuentaContableCodigo: string;
  cuentaContableNombre: string;
  centroCostoId: number | null;
  debe: number;
  haber: number;
  descripcion: string;
}

export interface AsientoContableConsultaDto {
  asientoContableId: number;
  pagoProveedorId?: number | null;
  numeroAsiento: string;
  fechaContable: string;
  periodoContableId: number;
  glosa: string;
  estado: string;
  totalDebe: number;
  totalHaber: number;
  lineas: LineaAsientoContableDto[];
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
