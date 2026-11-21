/**
 * Modelos para Ventas y Comprobantes de Venta según contrato API Fase 2.
 * Prohibición contractual: nunca incluir sucursalId, usuarioId ni costoUnitario en CrearVentaDto.
 */

export type EstadoVenta = 'Registrada' | 'Confirmada' | 'Anulada';
export type EstadoComprobanteVenta = 'Emitido' | 'Anulado';

export interface CrearVentaLineaDto {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  afectoIgv: boolean;
}

export interface CrearVentaDto {
  clienteId: number;
  almacenId: number;
  condicionPagoId: number;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  monedaCodigo: string;
  esAnticipo: boolean;
  observacion?: string | null;
  lineas: CrearVentaLineaDto[];
}

export interface AnularVentaDto {
  rowVersion: string;
  motivo?: string | null;
}

export interface VentaLineaDto {
  ventaDetalleId?: number;
  productoId: number;
  productoCodigo?: string | null;
  productoNombre?: string | null;
  descripcion?: string | null;
  cantidad: number;
  precioUnitario: number;
  descuento?: number;
  afectoIgv?: boolean;
  subtotal?: number;
  impuesto?: number;
  importeTotal?: number;
  movimientoInventarioId?: number | null;
  kardexId?: number | null;
  kardexValorizadoId?: number | null;
}

export interface ComprobanteVentaResumenDto {
  comprobanteVentaId: number;
  tipoComprobanteCodigo?: string;
  serie: string;
  numero: string;
  estado?: EstadoComprobanteVenta | string;
  asientoReconocimientoId?: number | null;
  tieneCuentaPorCobrar?: boolean;
  cuentaPorCobrarId?: number | null;
}

export interface VentaListaDto {
  ventaId: number;
  codigo: string;
  clienteId: number;
  clienteRazonSocial?: string | null;
  clienteDocumento?: string | null;
  almacenId?: number | null;
  almacenNombre?: string | null;
  sucursalId: number;
  sucursalNombre?: string | null;
  condicionPagoId?: number | null;
  condicionPagoNombre?: string | null;
  fechaEmision?: string;
  fechaVenta?: string;
  monedaCodigo: string;
  tipoCambio?: number;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
  esAnticipo?: boolean;
  estado: EstadoVenta | string;
  observacion?: string | null;
  rowVersion: string;
  comprobante?: ComprobanteVentaResumenDto | null;
}

export interface VentaDetalleDto extends VentaListaDto {
  detalles?: VentaLineaDto[];
  lineas?: VentaLineaDto[];
  asientoCostoVentaId?: number | null;
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
}

export interface ComprobanteVentaListaDto {
  comprobanteVentaId: number;
  ventaId: number;
  ventaCodigo?: string | null;
  clienteId: number;
  clienteRazonSocial?: string | null;
  clienteDocumento?: string | null;
  sucursalId: number;
  sucursalNombre?: string | null;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  monedaCodigo: string;
  tipoCambio?: number;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
  esAnticipo?: boolean;
  estado: EstadoComprobanteVenta | string;
  tieneCuentaPorCobrar?: boolean;
  cuentaPorCobrarId?: number | null;
  asientoReconocimientoId?: number | null;
  rowVersion?: string;
}

export interface ComprobanteVentaDetalleDto extends ComprobanteVentaListaDto {
  condicionPagoId?: number | null;
  condicionPagoNombre?: string | null;
  observacion?: string | null;
  detalles?: VentaLineaDto[];
}
