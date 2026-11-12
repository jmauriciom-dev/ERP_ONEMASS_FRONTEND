export interface FacturaRecibidaLista {
  documentoProveedorRecibidoId: number;
  proveedorId: number | null;
  proveedorRuc: string | null;
  proveedorNombre: string | null;
  comprobanteProveedorId: number | null;
  fechaRecepcionUtc: string;
  nombreArchivoOriginal: string;
  tamanoBytes: number;
  estadoProcesamiento: string;
  canalRecepcion: string;
  idempotencyKey: string;
  mensajeError: string | null;
}

export interface ProveedorFacturaRecibida {
  proveedorId: number;
  ruc: string;
  razonSocial: string;
  nombreComercial: string;
}

export interface ComprobanteXmlExtraido {
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  monedaCodigo: string;
  numeroOrdenCompra: string | null;
  numeroRecepcion: string | null;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
}

export interface DetalleFacturaXml {
  productoId: number | null;
  sku: string;
  producto: string;
  descripcionXml: string;
  productoEncontrado: boolean;
  cantidad: number;
  precioUnitario: number;
  importeTotal: number;
}

export interface FacturaRecibidaDetalle {
  documentoProveedorRecibidoId: number;
  proveedorId: number | null;
  comprobanteProveedorId: number | null;
  fechaRecepcionUtc: string;
  nombreArchivoOriginal: string;
  tamanoBytes: number;
  estadoProcesamiento: string;
  canalRecepcion: string;
  hashSha256: string;
  idempotencyKey: string;
  mensajeError: string | null;
  proveedor: ProveedorFacturaRecibida | null;
  comprobante: ComprobanteXmlExtraido;
  detalles: DetalleFacturaXml[];
}

export interface ConfirmarFacturaRecibidaRespuesta {
  mensaje: string;
  documentoProveedorRecibidoId: number;
  comprobanteProveedorId: number;
  validacionDocumentariaId: number;
  estadoDocumento: string;
  resultadoValidacion: string;
}
