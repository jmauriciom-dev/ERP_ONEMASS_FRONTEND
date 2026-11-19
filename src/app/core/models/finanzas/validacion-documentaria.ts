/**
 * Modelos para Validación Documentaria y 3 Vías según contrato API de Finanzas.
 */

export interface LineaValidacionDto {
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

export interface FacturaValidacionDto {
  serie: string;
  numero: string;
  proveedorId: number;
  monedaCodigo: string;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
}

export interface OrdenCompraValidacionDto {
  id: number;
  numero: string;
  proveedorId: number;
  monedaCodigo: string;
}

export interface RecepcionValidacionDto {
  id: number;
  numero: string;
  proveedorId: number;
  ordenCompraId: number;
}

export interface ValidacionDocumentariaDto {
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
  factura: FacturaValidacionDto;
  ordenCompra: OrdenCompraValidacionDto | null;
  recepcion: RecepcionValidacionDto | null;
  lineas: LineaValidacionDto[];
}

export interface GenerarCuentaPorPagarRespuestaDto {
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

export interface CuotaCuentaPorPagarResumenDto {
  cuotaCuentaPorPagarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
}

export interface CuentaPorPagarResumenDto {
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
  cuotas: CuotaCuentaPorPagarResumenDto[];
}

export interface ConsultaCuentaPorPagarRespuestaDto {
  existe: boolean;
  cuenta: CuentaPorPagarResumenDto | null;
}
