/**
 * Modelos para Pago a Proveedor y Aplicación del Pago según contrato API de Finanzas.
 */

export interface PagoProveedorDto {
  pagoProveedorId: number;
  ordenPagoId: number;
  fechaPago: string;
  monedaCodigo: string;
  importeTotal: number;
  estado: string;
  referenciaBancaria?: string | null;
  rowVersion: string;
}

export interface AplicarPagoProveedorDto {
  rowVersionPagoProveedor: string;
  rowVersionProgramacionPago: string;
}

export interface AplicacionPagoRespuestaDto {
  pagoProveedorId: number;
  programacionPagoId: number;
  estadoPago: string;
  importeAplicado: number;
  mensaje: string;
  rowVersionPagoProveedor: string;
  rowVersionProgramacionPago: string;
}
