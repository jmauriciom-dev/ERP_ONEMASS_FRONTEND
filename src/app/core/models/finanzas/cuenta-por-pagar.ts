/**
 * Modelos para Cuentas por Pagar, Cuotas y Movimientos CxP según contrato API de Finanzas.
 */

export interface CuentaPorPagarListaDto {
  cuentaPorPagarId: number;
  codigo: string;
  proveedorId: number;
  proveedorNombre: string;
  proveedorRuc: string;
  comprobanteProveedorId: number;
  comprobante: string;
  fechaRegistro: string;
  fechaVencimiento: string;
  monedaCodigo: string;
  importeOriginal: number;
  saldoPendiente: number;
  cantidadCuotas: number;
  estado: string;
  bloqueada: boolean;
  habilitado?: boolean;
}

export interface ProveedorCuentaPorPagarDto {
  proveedorId: number;
  ruc: string;
  nombre: string;
}

export interface ComprobanteCuentaPorPagarDto {
  comprobanteProveedorId: number;
  tipoCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  importeTotal: number;
  ordenCompraId: number | null;
  recepcionId: number | null;
}

export interface CondicionPagoCuentaPorPagarDto {
  codigo: string;
  nombre: string;
  diasCredito: number;
  cantidadCuotas: number;
}

export interface CuotaCuentaPorPagarDto {
  cuotaCuentaPorPagarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
}

export interface MovimientoCuentaPorPagarDto {
  movimientoCuentaPorPagarId: number;
  fechaMovimiento: string;
  tipoMovimiento: string;
  documentoReferencia: string | null;
  descripcion: string;
  importe: number;
  saldoAnterior: number;
  saldoPosterior: number;
}

export interface CuentaPorPagarDetalleDto {
  cuentaPorPagarId: number;
  codigo: string;
  fechaRegistro: string;
  fechaVencimiento: string;
  monedaCodigo: string;
  tipoCambio: number;
  importeOriginal: number;
  importeMonedaBase: number;
  saldoPendiente: number;
  estado: string;
  bloqueada: boolean;
  motivoBloqueo: string | null;
  proveedor: ProveedorCuentaPorPagarDto;
  comprobante: ComprobanteCuentaPorPagarDto;
  condicionPago: CondicionPagoCuentaPorPagarDto;
  cuotas: CuotaCuentaPorPagarDto[];
  movimientos: MovimientoCuentaPorPagarDto[];
  rowVersion?: string;
}
