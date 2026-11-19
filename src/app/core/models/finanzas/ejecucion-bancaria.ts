/**
 * Modelos para Ejecución Bancaria Académica y Respuesta Bancaria según contrato API de Finanzas.
 */

export type ResultadoEjecucionBancaria = 'Confirmado' | 'Rechazado' | 'Error';

export interface EjecutarOrdenPagoDto {
  resultado: ResultadoEjecucionBancaria;
  referenciaBancaria: string;
  codigoRespuesta: string;
  mensajeRespuesta: string;
  importeConfirmado: number;
  rowVersion: string;
}

export interface RespuestaBancariaDto {
  respuestaBancariaId: number;
  ordenPagoId: number;
  resultado: ResultadoEjecucionBancaria;
  referenciaBancaria: string;
  codigoRespuesta: string;
  mensajeRespuesta: string;
  fechaProcesamiento: string;
  importeConfirmado: number;
}

export interface EjecucionOrdenPagoRespuestaDto {
  ordenPagoId: number;
  pagoProveedorId?: number;
  estadoOrden: string;
  resultado: ResultadoEjecucionBancaria;
  referenciaBancaria: string;
  esExistente?: boolean;
  mensaje: string;
  rowVersion: string;
}
