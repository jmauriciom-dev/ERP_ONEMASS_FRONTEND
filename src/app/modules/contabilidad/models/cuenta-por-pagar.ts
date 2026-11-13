export interface CuentaPorPagarLista {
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
}

export interface CuentaPorPagarDetalle {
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
  proveedor: ProveedorCuentaPorPagar;
  comprobante: ComprobanteCuentaPorPagar;
  condicionPago: CondicionPagoCuentaPorPagar;
  cuotas: CuotaCuentaPorPagar[];
  movimientos: MovimientoCuentaPorPagar[];
}

export interface ProveedorCuentaPorPagar {
  proveedorId: number;
  ruc: string;
  nombre: string;
}

export interface ComprobanteCuentaPorPagar {
  comprobanteProveedorId: number;
  tipoCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  importeTotal: number;
  ordenCompraId: number | null;
  recepcionId: number | null;
}

export interface CondicionPagoCuentaPorPagar {
  codigo: string;
  nombre: string;
  diasCredito: number;
  cantidadCuotas: number;
}

export interface CuotaCuentaPorPagar {
  cuotaCuentaPorPagarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
}

export interface MovimientoCuentaPorPagar {
  movimientoCuentaPorPagarId: number;
  fechaMovimiento: string;
  tipoMovimiento: string;
  documentoReferencia: string | null;
  descripcion: string;
  importe: number;
  saldoAnterior: number;
  saldoPosterior: number;
}
