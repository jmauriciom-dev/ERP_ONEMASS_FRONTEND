export interface Producto {
  id: number;
  sku: string;
  codigoBarras: string;
  nombre: string;
  tipoCatalogo: 'MATERIAL' | 'ACTIVO';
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
    codigoSunat?: string;
    abreviatura?: string;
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

export interface CategoriaProducto {
  id: number;
  codigo: string;
  nombre: string;
  condicionAlmacenamientoDefault: string;
  esPerecedero: boolean;
}

export interface UnidadMedida {
  id: number;
  codigoSunat: string;
  abreviatura: string;
  nombre: string;
  permiteDecimales: boolean;
}
