import { HttpErrorResponse } from '@angular/common/http';
import {
  mensajeErrorSolicitudPedido,
  MENSAJE_SIN_PERMISO_OPERAR,
  MENSAJE_SESION_EXPIRADA,
} from './mensaje-error-solicitud-pedido';

describe('mensajeErrorSolicitudPedido', () => {
  it('muestra errores de negocio seguros y los mensajes establecidos por estado HTTP', () => {
    expect(
      mensajeErrorSolicitudPedido(
        new HttpErrorResponse({ status: 400, error: { mensaje: 'La cantidad no es válida.' } }),
        'fallback',
      ),
    ).toBe('La cantidad no es válida.');
    expect(
      mensajeErrorSolicitudPedido(new HttpErrorResponse({ status: 403 }), 'fallback'),
    ).toBe(MENSAJE_SIN_PERMISO_OPERAR);
    expect(
      mensajeErrorSolicitudPedido(new HttpErrorResponse({ status: 404 }), 'fallback'),
    ).toBe('La solicitud o la sucursal ya no está disponible.');
    expect(
      mensajeErrorSolicitudPedido(new HttpErrorResponse({ status: 409 }), 'fallback'),
    ).toBe('La solicitud fue modificada por otro usuario o cambió de estado.');
    expect(
      mensajeErrorSolicitudPedido(
        new HttpErrorResponse({ status: 422, error: { mensaje: 'La sucursal está inactiva.' } }),
        'fallback',
      ),
    ).toBe('La sucursal está inactiva.');
    expect(
      mensajeErrorSolicitudPedido(new HttpErrorResponse({ status: 401 }), 'fallback'),
    ).toBe(MENSAJE_SESION_EXPIRADA);
  });

  it('oculta detalles técnicos y utiliza una respuesta genérica para 500', () => {
    expect(
      mensajeErrorSolicitudPedido(
        new HttpErrorResponse({
          status: 422,
          error: { mensaje: 'System.Data.SqlClient SELECT secreto FROM dbo.Solicitudes' },
        }),
        'fallback',
      ),
    ).toBe('Los datos no superan las validaciones del servidor.');
    expect(
      mensajeErrorSolicitudPedido(
        new HttpErrorResponse({
          status: 500,
          error: { mensaje: 'Stack trace: SELECT secreto FROM dbo.Solicitudes' },
        }),
        'fallback',
      ),
    ).toBe('Ocurrió un error en el servidor. Intente nuevamente en unos minutos.');
    expect(
      mensajeErrorSolicitudPedido(
        new HttpErrorResponse({
          status: 400,
          error: { mensaje: "Cannot insert duplicate key row in object 'SolicitudPedido'." },
        }),
        'fallback',
      ),
    ).toBe('Sucursal o datos de solicitud inválidos.');
  });
});
