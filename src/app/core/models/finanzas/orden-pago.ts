/**
 * Modelos para Órdenes de Pago según contrato API de Finanzas.
 */

export interface GenerarOrdenPagoDto {
  cuentaBancariaOrigenId: number;
  rowVersion: string;
}

export interface OrdenPagoDto {
  ordenPagoId: number;
  codigo: string;
  programacionPagoId: number;
  cuentaBancariaOrigenId: number;
  monedaCodigo: string;
  importeTotal: number;
  estado: string;
  fechaEmision: string;
  rowVersion: string;
}

export interface GenerarOrdenPagoRespuestaDto {
  ordenPagoId: number;
  codigo: string;
  estado: string;
  esExistente?: boolean;
  mensaje?: string;
  rowVersion: string;
}
