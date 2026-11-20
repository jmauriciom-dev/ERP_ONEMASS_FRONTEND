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

export const sesionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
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
      }

      return throwError(() => error);
    })
  );
};

