import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { API_CONFIG } from '../config/api.config';
import { AuthService } from '../services/auth';
import { SucursalContextService } from '../services/sucursal-context.service';

function extraerMensajeErrorHttp(error: HttpErrorResponse): string {
  const cuerpo = error.error;
  if (!cuerpo) return '';
  if (typeof cuerpo === 'string') return cuerpo;
  if (typeof cuerpo === 'object') {
    const obj = cuerpo as Record<string, unknown>;
    return String(obj['detail'] || obj['mensaje'] || obj['message'] || obj['title'] || '');
  }
  return '';
}

export const sesionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const sucursalContext = inject(SucursalContextService);
  const router = inject(Router);
  const token = auth.token();

  const esApi =
    (environment.apiUrl &&
      request.url.startsWith(environment.apiUrl)) ||
    (API_CONFIG.baseUrl &&
      request.url.startsWith(API_CONFIG.baseUrl)) ||
    request.url.startsWith('/api');

  const esSolicitudLocal =
    /^\/api\/solicitudes-area(?:[/?]|$)/.test(request.url);

  const esLogin =
    request.url === `${API_CONFIG.baseUrl}/seguridad/login` ||
    request.url.endsWith('/api/seguridad/login') ||
    request.url.endsWith('/seguridad/login');

  const debeAgregarToken =
    Boolean(token) &&
    !esLogin &&
    (esApi || esSolicitudLocal);

  const solicitud = debeAgregarToken
    ? request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : request;

  return next(solicitud).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !esLogin
      ) {
        auth.cerrarSesionLocal();
        void router.navigate(['/']);
      } else if (error instanceof HttpErrorResponse && error.status === 403) {
        const msg = extraerMensajeErrorHttp(error);
        const texto = msg.toLowerCase();
        if (
          texto.includes('sucursal') ||
          texto.includes('alcance') ||
          texto.includes('territorial') ||
          request.params.has('sucursalId')
        ) {
          sucursalContext.notificarErrorTerritorial(
            msg ||
              'Alcance territorial insuficiente: no tienes autorización para consultar u operar registros de esta sucursal.',
          );
        }
      }

      return throwError(() => error);
    })
  );
};

