import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_CONFIG } from '../config/api.config';
import { AuthService } from '../services/auth';

export const sesionInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthService).token();
  const solicitudLocal = /^\/api\/solicitudes-area(?:[/?]|$)/.test(request.url);
  if (!token || (!request.url.startsWith(API_CONFIG.baseUrl) && !solicitudLocal)
      || request.url === `${API_CONFIG.baseUrl}/seguridad/login`)
    return next(request);
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
