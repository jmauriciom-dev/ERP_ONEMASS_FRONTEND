import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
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

  const esApiUrl =
    (environment.apiUrl && request.url.startsWith(environment.apiUrl)) ||
    (API_CONFIG.baseUrl && request.url.startsWith(API_CONFIG.baseUrl)) ||
    request.url.startsWith('/api');

  const esSolicitudLocal = /^\/api\/solicitudes-area(?:[/?]|$)/.test(request.url);

  let reqClonada = request;
  if (token && (esApiUrl || esSolicitudLocal)) {
    reqClonada = request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(reqClonada).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.cerrarSesionLocal();
        void router.navigate(['/']);
      }
      return throwError(() => error);
    }),
  );
};
