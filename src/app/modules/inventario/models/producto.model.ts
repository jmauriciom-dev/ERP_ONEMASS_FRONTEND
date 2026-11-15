export interface Producto {
  id?: number;
  sku: string;
  codigoBarras: string;
  nombre: string;
  descripcion: string;
  categoriaProductoId: number;
  categoriaProducto?: {
    id: number;
    nombre?: string;
    codigo?: string;
  };
  unidadMedidaId: number;
  unidadMedida?: {
    id: number;
    codigo?: string;
    nombre?: string;
  };
  pesoKg: number;
  volumenM3: number;
  precioVentaBase: number;
  stockMinimo: number;
  stockMaximo: number;
  puntoReorden: number;
  activo: boolean;
}

export type CrearEditarProductoDto = Omit<Producto, 'id' | 'categoriaProducto' | 'unidadMedida'>;