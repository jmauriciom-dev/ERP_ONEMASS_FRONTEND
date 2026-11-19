// ValidacionModeloDto: backtesting por categoría de producto (solo lectura)
export interface ValidacionModelo {
  id: number;
  categoriaProductoId: number;
  categoria: string;
  periodoDesde: string;
  periodoHasta: string;
  mape: number;
  wape: number;
  sesgo: number;
  metaMape: number;
  metaWape: number;
  cumpleMeta: boolean;
}

// AprobacionModeloDto: quién seleccionó y quién decidió
export interface AprobacionModelo {
  seleccionadoPorUsuarioId: number | null;
  seleccionadoPorNombre: string | null;
  aprobadoPorUsuarioId: number | null;
  aprobadoPorNombre: string | null;
  fechaAprobacion: string | null;
  comentarioAprobacion: string | null;
}

// Cuerpos que envía el frontend
export interface SeleccionarModelo {
  usuarioId: number;
}

export interface DecisionModelo {
  usuarioId: number;
  comentario: string | null;
}
