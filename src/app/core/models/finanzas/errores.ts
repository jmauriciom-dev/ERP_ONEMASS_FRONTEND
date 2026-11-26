/**
 * Modelos para Manejo Centralizado de Errores según contrato API de Finanzas.
 */

export interface BackendErrorDto {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
  message?: string;
  mensaje?: string;
  codigo?: string;
  traceId?: string;
  [key: string]: unknown;
}

export type CategoriaErrorFinanzas =
  | 'VALIDACION'
  | 'SESION_EXPIRADA'
  | 'NO_AUTORIZADO_ROL'
  | 'NO_AUTORIZADO_SUCURSAL'
  | 'SEPARACION_FUNCIONES'
  | 'NO_ENCONTRADO'
  | 'CONFLICTO_ROW_VERSION'
  | 'CONFLICTO_DUPLICIDAD'
  | 'CONFLICTO_ESTADO'
  | 'CONFLICTO_REFERENCIA_BANCARIA'
  | 'PRERREQUISITO_FUNCIONAL'
  | 'ERROR_SERVIDOR'
  | 'DESCONOCIDO';

export interface DetalleErrorFinanzas {
  status: number;
  categoria: CategoriaErrorFinanzas;
  titulo: string;
  mensaje: string;
  erroresValidacion?: Record<string, string[]>;
  esConflictoRowVersion: boolean;
  esErrorAlcanceTerritorial: boolean;
  esSeparacionFunciones: boolean;
  requiereRecargar: boolean;
  accionRecomendada: 'RECARGAR' | 'INICIAR_SESION' | 'VERIFICAR_DATOS' | 'NINGUNA';
  traceId?: string;
  timestamp: string;
}
