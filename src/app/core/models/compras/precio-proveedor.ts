export interface PrecioProveedorProducto {
  id: number;
  proveedorId: number;
  productoId: number;
  productoSku: string;
  productoNombre: string;
  precioUnitario: number;
  monedaCodigo: string;
  plazoEntregaDias: number;
  fuente: 'REFERENCIAL_DEMO' | 'INFORMADO_PROVEEDOR';
  vigenteHasta: string | null;
  habilitado: boolean;
}

export type GuardarPrecioProveedorProducto = Pick<PrecioProveedorProducto,
  'precioUnitario' | 'monedaCodigo' | 'plazoEntregaDias' | 'fuente' | 'vigenteHasta' | 'habilitado'>;
