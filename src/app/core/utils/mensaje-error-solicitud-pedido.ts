import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './mensaje-error';

export const MENSAJE_SESION_EXPIRADA = 'Tu sesión expiró. Inicia sesión nuevamente.';
export const MENSAJE_SIN_PERMISO_OPERAR =
  'No tiene permiso para operar en la sucursal seleccionada.';

export function mensajeErrorSolicitudPedido(err: unknown, defecto: string): string {
  if (!(err instanceof HttpErrorResponse)) return defecto;

  const mensaje = mensajeSeguro(mensajeDeError(err, defecto), defecto);
  switch (err.status) {
    case 0:
      return 'No se pudo conectar con el servidor.';
    case 400:
      return mensaje === defecto ? 'Sucursal o datos de solicitud inválidos.' : mensaje;
    case 401:
      return MENSAJE_SESION_EXPIRADA;
    case 403:
      return MENSAJE_SIN_PERMISO_OPERAR;
    case 404:
      return 'La solicitud o la sucursal ya no está disponible.';
    case 409:
      return 'La solicitud fue modificada por otro usuario o cambió de estado.';
    case 422:
      return mensaje === defecto ? 'Los datos no superan las validaciones del servidor.' : mensaje;
    default:
      return err.status >= 500
        ? 'Ocurrió un error en el servidor. Intente nuevamente en unos minutos.'
        : mensaje;
  }
}

function mensajeSeguro(mensaje: string, defecto: string): string {
  const contieneDetallesInternos =
    /stack\s*trace|\bexception\b|microsoft\.|system\.|sql(?:client| server)?|database|inner\s+exception|\b(?:table|tabla|constraint|duplicate key)\b|\b(?:object|column)\s+['"]|\b(?:select|insert|update|delete)\b[\s\S]*\b(?:from|into|set|where)\b|\b[a-z_][\w]*\.[a-z_][\w]*\b/i;
  return contieneDetallesInternos.test(mensaje) ? defecto : mensaje;
}
