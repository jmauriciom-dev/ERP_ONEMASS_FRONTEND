/**
 * Modelos para Autorización de Pagos según contrato API de Finanzas.
 */

export type DecisionAutorizacion = 'Aprobada' | 'Observada' | 'Rechazada';

export interface AutorizacionPagoDto {
  autorizacionPagoId: number;
  programacionPagoId: number;
  usuarioAutorizadorId?: number | null;
  usuarioAutorizador?: string | null;
  nombreAutorizador?: string | null;
  nivelAutorizacion: number;
  decision: string;
  fechaDecision: string | null;
  comentario: string | null;
  habilitado: boolean;
  rowVersion: string;
}

export interface DecidirAutorizacionPagoDto {
  decision: DecisionAutorizacion;
  comentario: string | null;
  rowVersion: string;
}

export interface DecisionAutorizacionPagoRespuestaDto {
  autorizacionPagoId: number;
  programacionPagoId: number;
  usuarioAutorizadorId: number;
  nivelAutorizacion: number;
  decision: DecisionAutorizacion;
  fechaDecision: string;
  comentario: string | null;
  estadoProgramacion: string;
  rowVersion: string;
  mensaje: string;
}
