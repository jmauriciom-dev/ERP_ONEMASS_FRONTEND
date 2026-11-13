export type EstadoPedidoDistribucion = 'REGISTRADO' | 'COMPRA_REQUERIDA' | 'STOCK_CONFIRMADO' | 'EN_PICKING' | 'EN_EMPAQUE' | 'POR_DESPACHAR' | 'EN_RUTA' | 'ENTREGADO';

export interface PedidoReposicionLista {
  id: number; numero: string; almacenOrigen: string; almacenDestino: string;
  fechaPedido: string; prioridad: string; cantidadItems: number; estado: EstadoPedidoDistribucion;
}
export interface PedidoReposicionDetalle {
  id: number; numeroLinea: number; productoId: number; productoSku: string;
  productoNombre: string; cantidadSolicitada: number;
}
export interface PedidoReposicion {
  id: number; numero: string; almacenOrigenId: number; almacenOrigenNombre: string;
  almacenDestinoId: number; almacenDestinoNombre: string; prioridad: string;
  fechaPedido: string; observacion: string | null; estado: EstadoPedidoDistribucion;
  programacionTransporteId: number | null; detalles: PedidoReposicionDetalle[];
}
export interface PedidoReposicionGuardar {
  almacenOrigenId: number; almacenDestinoId: number; prioridad: 'NORMAL' | 'URGENTE';
  observacion: string | null; detalles: { productoId: number; cantidad: number }[];
}
export interface ValidacionStock {
  pedidoReposicionId: number; numero: string; estado: EstadoPedidoDistribucion; hayStock: boolean;
  lineas: { productoId: number; productoNombre: string; solicitado: number; disponible: number; faltante: number; tieneStock: boolean }[];
}
export interface HojaPicking {
  id: number; numero: string; pedidoReposicionId: number; operario: string; estado: string;
  fechaGeneracion: string; fechaConfirmacion: string | null; porcentajeAvance: number;
  detalles: { id: number; numeroLinea: number; productoId: number; productoNombre: string;
    codigoBarras: string; codigoUbicacion: string; cantidadSolicitada: number; cantidadRecolectada: number }[];
}
export interface EmpaquePedido {
  id: number; pedidoReposicionId: number; tipoEmbalaje: string; cantidadBultos: number;
  pesoTotalKg: number; fechaEmpaque: string; verificado: boolean; fechaVerificacion: string | null;
}
export interface GuiaRemision {
  id: number; serie: string; numero: string; numeroCompleto: string; pedidoReposicionId: number;
  fechaEmision: string; fechaInicioTraslado: string; motivoTraslado: string; modalidadTransporte: string;
  puntoPartida: string; puntoLlegada: string; cantidadBultos: number; pesoBrutoTotalKg: number;
  estadoSunat: string; placa: string | null; conductorNombre: string | null;
  conductorLicencia: string | null;
  detalles: { numeroLinea: number; productoId: number; descripcion: string; unidad: string; cantidad: number }[];
}
export interface TransportePedido {
  pedidoReposicionId: number; programacionTransporteId: number; placa: string; conductor: string;
  ruta: string; fechaSalidaProgramada: string; fechaLlegadaEstimada: string;
  fechaSalidaReal: string | null; fechaLlegadaReal: string | null; estado: string;
}
export interface RecepcionTienda {
  id: number; pedidoReposicionId: number; guiaRemisionId: number; fechaRecepcion: string;
  estado: string; observacion: string | null;
  detalles: { productoId: number; productoNombre: string; cantidadEnviada: number;
    cantidadRecibida: number; diferencia: number }[];
}
