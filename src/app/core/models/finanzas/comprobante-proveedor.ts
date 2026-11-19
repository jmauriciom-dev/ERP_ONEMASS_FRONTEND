/**
 * Modelos para Comprobantes de Proveedor según contrato API de Finanzas.
 */

export interface ComprobanteProveedorListaDto {
  comprobanteProveedorId: number;
  proveedorId: number;
  proveedorRuc: string;
  proveedorNombre: string;
  tipoComprobanteCodigo: string;
  tipoComprobanteNombre: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  fechaRecepcion: string;
  monedaCodigo: string;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
  ordenCompraId: number | null;
  recepcionId: number | null;
  habilitado: boolean;
  estadoValidacion?: string;
  tieneCuentaPorPagar?: boolean;
}

export interface ComprobanteProveedorDetalleDto extends ComprobanteProveedorListaDto {
  sucursalId?: number;
  estado?: string;
  rowVersion?: string;
}
