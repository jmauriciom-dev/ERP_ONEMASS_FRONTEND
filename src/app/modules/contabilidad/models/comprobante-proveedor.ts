export interface ComprobanteProveedorLista {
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
}
