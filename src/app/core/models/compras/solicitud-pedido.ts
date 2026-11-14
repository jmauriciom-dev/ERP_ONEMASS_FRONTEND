export interface SolicitudPedidoDetalle {
  id: number;
  numeroLinea: number;
  productoId: number | null;
  productoSku: string | null;
  descripcion: string;
  unidad: string;
  cantidad: number;
}

export interface SolicitudPedido {
  id: number;
  numero: string;
  areaSolicitante: string;
  centroCostoId: number | null;
  tipo: string;
  fechaSolicitud: string;
  observacion: string | null;
  estado: string;
  fechaDecision: string | null;
  motivoRechazo: string | null;
  detalles: SolicitudPedidoDetalle[];
}

export interface SolicitudPedidoLista {
  id: number;
  numero: string;
  areaSolicitante: string;
  tipo: string;
  fechaSolicitud: string;
  cantidadItems: number;
  estado: string;
  solicitudCotizacionId: number | null;
  ordenCompraId: number | null;
}

export interface SolicitudPedidoGuardar {
  areaSolicitante: string;
  tipo: 'MATERIAL' | 'ACTIVO' | 'SERVICIO';
  fechaSolicitud?: string;
  observacion?: string;
  detalles: Array<{
    productoId?: number | null;
    descripcion?: string | null;
    cantidad: number;
  }>;
}
