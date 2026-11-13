// Lo que el backend DEVUELVE (DatasetLogisticoListaDto)
export interface DatasetLogistico {
  id: number;
  cicloPlaneamientoId: number;
  cicloCodigo: string;
  version: number;
  ventanaDesde: string;
  ventanaHasta: string;
  alcanceCategoriaProductoId: number | null;
  alcanceCategoria: string;
  coberturaPct: number;
  filasConsolidadas: number;
  estadoId: number;
  estado: string;
  fechaPublicacion: string | null;
  habilitado: boolean;
}

// Lo que el frontend ENVÍA (DatasetLogisticoGuardarDto)
export interface DatasetLogisticoGuardar {
  cicloPlaneamientoId: number;
  ventanaDesde: string;
  ventanaHasta: string;
  alcanceCategoriaProductoId: number | null;
}

export interface CategoriaAlcance {
  id: number;
  codigo: string;
  nombre: string;
}

export interface PaginaResultado<T> {
  items: T[];
  total: number;
  pagina: number;
  tamanoPagina: number;
}

export interface FactVentaDiaria {
  id: number;
  fecha: string;
  almacen: string;
  productoSku: string;
  producto: string;
  unidadesVendidas: number;
  ventaNeta: number;
  descuentoPromedioPct: number;
  tienePromocion: boolean;
}

export interface FactStockDiario {
  id: number;
  fecha: string;
  almacen: string;
  productoSku: string;
  producto: string;
  stockCierre: number;
  unidadesEntrada: number;
  unidadesSalida: number;
  huboQuiebre: boolean;
}
