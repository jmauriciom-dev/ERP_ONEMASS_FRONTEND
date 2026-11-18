import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from '../../core/utils/mensaje-error';

/**
 * Clasificación de errores HTTP para los mantenimientos de Maestros.
 * Reutiliza mensajeDeError() y agrega la distinción por estado que pide
 * cada pantalla (sin interceptor global).
 */
export type TipoErrorMaestro =
  | 'sesion'
  | 'permiso'
  | 'no-encontrado'
  | 'duplicado'
  | 'concurrencia'
  | 'almacenes-activos'
  | 'conflicto'
  | 'validacion'
  | 'conexion'
  | 'servidor'
  | 'otro';

export interface ErrorMaestro {
  tipo: TipoErrorMaestro;
  mensaje: string;
}

export const MENSAJE_SESION_EXPIRADA = 'Su sesión expiró. Inicie sesión nuevamente.';
export const MENSAJE_SIN_PERMISO = 'No tiene permiso para realizar esta acción.';
export const MENSAJE_NO_ENCONTRADO = 'El registro solicitado no existe.';
export const MENSAJE_ALMACENES_ACTIVOS =
  'No se puede deshabilitar una sucursal con almacenes activos vinculados.';
export const MENSAJE_CONCURRENCIA =
  'Otro usuario modificó el registro. Se recargó la información vigente; revise los datos e intente nuevamente.';

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function clasificarError(err: unknown, defecto: string): ErrorMaestro {
  const mensajeBackend = mensajeDeError(err, defecto);

  if (!(err instanceof HttpErrorResponse)) {
    return { tipo: 'otro', mensaje: mensajeBackend };
  }

  switch (true) {
    case err.status === 0:
      return { tipo: 'conexion', mensaje: 'No se pudo conectar con el servidor.' };
    case err.status === 401:
      return { tipo: 'sesion', mensaje: MENSAJE_SESION_EXPIRADA };
    case err.status === 403:
      return { tipo: 'permiso', mensaje: MENSAJE_SIN_PERMISO };
    case err.status === 404:
      return {
        tipo: 'no-encontrado',
        mensaje: mensajeBackend !== defecto ? mensajeBackend : MENSAJE_NO_ENCONTRADO,
      };
    case err.status === 409: {
      const texto = normalizar(mensajeBackend);
      if (texto.includes('modificada por otro usuario') || texto.includes('modificado por otro usuario')) {
        return { tipo: 'concurrencia', mensaje: MENSAJE_CONCURRENCIA };
      }
      if (texto.includes('almacenes activos')) {
        return { tipo: 'almacenes-activos', mensaje: MENSAJE_ALMACENES_ACTIVOS };
      }
      if (texto.includes('ya existe')) {
        return { tipo: 'duplicado', mensaje: mensajeBackend };
      }
      return { tipo: 'conflicto', mensaje: mensajeBackend };
    }
    case err.status === 400 || err.status === 422:
      return { tipo: 'validacion', mensaje: mensajeBackend };
    case err.status >= 500:
      return {
        tipo: 'servidor',
        mensaje: 'Ocurrió un error en el servidor. Intente nuevamente en unos minutos.',
      };
    default:
      return { tipo: 'otro', mensaje: mensajeBackend };
  }
}
