export interface ValidacionTresVias {
  validacionDocumentariaId: number;
  comprobanteProveedorId: number;
  resultadoCodigo: string;
  fechaValidacion: string;
  expedienteCompleto: boolean;
  proveedorValido: boolean;
  comprobanteValido: boolean;
  comprobanteDuplicado: boolean;
  documentosCoincidentes: boolean;
  observacionGeneral: string | null;
  factura: FacturaValidacion;
  ordenCompra: OrdenCompraValidacion | null;
  recepcion: RecepcionValidacion | null;
  lineas: LineaValidacion[];
}

export interface FacturaValidacion {
  serie: string;
  numero: string;
  proveedorId: number;
  monedaCodigo: string;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
}

export interface OrdenCompraValidacion {
  id: number;
  numero: string;
  proveedorId: number;
  monedaCodigo: string;
}

export interface RecepcionValidacion {
  id: number;
  numero: string;
  proveedorId: number;
  ordenCompraId: number;
}

export interface LineaValidacion {
  numeroLinea: number;
  productoId: number;
  codigoProductoProveedor: string | null;
  descripcion: string;

  cantidadOrdenada: number | null;
  cantidadRecibida: number | null;
  cantidadFacturada: number;

  precioOrden: number | null;
  precioFactura: number;

  subtotalFactura: number;
  impuestoFactura: number;
  totalFactura: number;

  productoCoincide: boolean;
  cantidadCoincide: boolean;
  precioCoincide: boolean;
}


export interface GenerarCuentaPorPagarRespuesta {
  tipo: string;
  mensaje: string;
  cuentaPorPagarId: number;
  codigo: string;

  comprobanteProveedorId?: number;
  proveedorId?: number;
  monedaCodigo?: string;
  importeOriginal?: number;
  saldoPendiente?: number;
  fechaRegistro?: string;
  fechaVencimiento?: string;
  cantidadCuotas?: number;
  estado?: string;
}


export interface ConsultaCuentaPorPagarRespuesta {
  existe: boolean;
  cuenta: CuentaPorPagarResumen | null;
}

export interface CuentaPorPagarResumen {
  cuentaPorPagarId: number;
  codigo: string;
  proveedorId: number;
  comprobanteProveedorId: number;
  fechaRegistro: string;
  fechaVencimiento: string;
  monedaCodigo: string;
  tipoCambio: number;
  importeOriginal: number;
  importeMonedaBase: number;
  saldoPendiente: number;
  estado: string;
  bloqueada: boolean;
  cantidadCuotas: number;
  cuotas: CuotaCuentaPorPagarResumen[];
}

export interface CuotaCuentaPorPagarResumen {
  cuotaCuentaPorPagarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
}
