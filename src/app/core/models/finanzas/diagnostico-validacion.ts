/**
 * Modelo de presentación tipado para diferencias y diagnóstico en la Validación de Tres Vías.
 * No utiliza `any`.
 */

export interface DiferenciaValidacionDto {
  codigo: string;
  concepto: string;
  valorCalculado: number | null;
  valorDeclarado: number | null;
  diferencia: number | null;
  diferenciaSignada: number | null;
  tolerancia: number;
  coincide: boolean;
  detalle: string;
}

export type EstadoLineaValidacion =
  | 'Coincide'
  | 'Diferencia de cantidad'
  | 'Diferencia de precio'
  | 'Línea faltante'
  | 'Producto no solicitado'
  | 'Información insuficiente';

export interface DiagnosticoLineaDto {
  estadoTexto: EstadoLineaValidacion;
  icono: string;
  claseBadge: string;
  subtotalCalculado: number | null;
  subtotalDeclarado: number | null;
  diferenciaCantidad: number | null;
  diferenciaPrecio: number | null;
}
