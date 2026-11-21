/**
 * Modelos para Cuentas por Cobrar, Cuotas y Movimientos según contrato API Fase 2.
 */

export type EstadoCuentaPorCobrar =
  | 'Pendiente'
  | 'ParcialmenteCobrada'
  | 'Cobrada'
  | 'Bloqueada'
  | 'Anulada';

export interface CuotaCuentaPorCobrarDto {
  cuotaCuentaPorCobrarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
  estado: string;
  rowVersion: string;
}

export interface MovimientoCuentaPorCobrarDto {
  movimientoCuentaPorCobrarId?: number;
  cuentaPorCobrarId?: number;
  cuotaCuentaPorCobrarId?: number | null;
  tipoMovimiento: string;
  fechaMovimiento?: string;
  fechaRegistro?: string;
  importe: number;
  saldoAnterior: number;
  saldoPosterior: number;
  referencia?: string | null;
  observacion?: string | null;
  cobranzaClienteId?: number | null;
  actorNombre?: string | null;
}

export interface CuentaPorCobrarListaDto {
  cuentaPorCobrarId: number;
  codigo: string;
  clienteId: number;
  clienteRazonSocial?: string | null;
  clienteDocumento?: string | null;
  ventaId?: number | null;
  ventaCodigo?: string | null;
  comprobanteVentaId: number;
  comprobante?: string | null;
  sucursalId: number;
  sucursalNombre?: string | null;
  condicionPagoId?: number | null;
  condicionPagoNombre?: string | null;
  fechaRegistro: string;
  fechaVencimiento: string;
  monedaCodigo: string;
  tipoCambio: number;
  importeOriginal: number;
  importeMonedaBase: number;
  saldoPendiente: number;
  estado: EstadoCuentaPorCobrar | string;
  bloqueada: boolean;
  habilitado?: boolean;
  cantidadCuotas?: number;
  asientoReconocimientoId?: number | null;
  rowVersion: string;
}

export interface CuentaPorCobrarDetalleDto extends CuentaPorCobrarListaDto {
  cuotas: CuotaCuentaPorCobrarDto[];
  movimientos?: MovimientoCuentaPorCobrarDto[];
}

export interface GenerarCuentaPorCobrarResponseDto extends CuentaPorCobrarDetalleDto {
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
}

export interface FiltrosCuentaPorCobrar {
  sucursalId?: number | null;
  clienteId?: number | null;
  estado?: string | null;
}
