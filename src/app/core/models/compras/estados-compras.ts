// Valores que devuelve el backend en SolicitudPedido.estado y su texto en pantalla.
export interface EstadoVisual {
  valor: string;
  etiqueta: string;
  clase: string; // clase CSS del badge
}

export const ESTADOS_SOLICITUD: EstadoVisual[] = [
  { valor: 'PENDIENTE_AUTORIZACION', etiqueta: 'Pendiente de autorización', clase: 'pendiente' },
  { valor: 'RECHAZADA', etiqueta: 'Rechazada', clase: 'rechazada' },
  { valor: 'APROBADA', etiqueta: 'Aprobada', clase: 'aprobada' },
  { valor: 'EN_COTIZACION', etiqueta: 'En cotización', clase: 'cotizacion' },
  { valor: 'CON_ORDEN_COMPRA', etiqueta: 'Con orden de compra', clase: 'oc' },
];

export function etiquetaEstado(estados: EstadoVisual[], valor: string): string {
  return estados.find((e) => e.valor === valor)?.etiqueta ?? valor;
}

export function claseEstado(estados: EstadoVisual[], valor: string): string {
  return estados.find((e) => e.valor === valor)?.clase ?? 'pendiente';
}
