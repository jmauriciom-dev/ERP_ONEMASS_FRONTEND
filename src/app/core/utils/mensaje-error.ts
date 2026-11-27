import { HttpErrorResponse } from '@angular/common/http';

/**
 * Convierte un error HTTP en un texto para mostrar al usuario.
 * El backend responde { mensaje } en los errores de negocio (400/404)
 * y { errors: { campo: [mensajes] } } en los errores de validación.
 */
export function mensajeDeError(err: unknown, defecto: string): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor.';
    }

    if (err.status === 403) {
      const cuerpo403 = err.error as
        | { mensaje?: string; message?: string; detail?: string }
        | null
        | undefined;
      return (
        cuerpo403?.mensaje ||
        cuerpo403?.detail ||
        cuerpo403?.message ||
        'Alcance territorial insuficiente: no tienes autorización para consultar u operar en esta sucursal.'
      );
    }

    const cuerpo = err.error as
      | { mensaje?: string; errors?: Record<string, string[]> }
      | null
      | undefined;

    if (cuerpo?.mensaje) {
      return cuerpo.mensaje;
    }

    if (cuerpo?.errors) {
      const primero = Object.values(cuerpo.errors).flat()[0];
      if (primero) {
        return primero;
      }
    }
  }

  return defecto;
}
