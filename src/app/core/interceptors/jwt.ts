import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { API_CONFIG } from '../config/api.config';
import { AuthService } from '../services/auth';
import { SucursalContextService } from '../services/sucursal-context.service';

function parsearCuerpoErrorHttp(error: HttpErrorResponse): Record<string, unknown> | null {
  const cuerpo = error.error;
  if (!cuerpo) return null;
  if (typeof cuerpo === 'object') return cuerpo as Record<string, unknown>;
  if (typeof cuerpo === 'string') {
    try {
      const parsed = JSON.parse(cuerpo);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
  return null;
}

function esCambioContrasenaObligatorio403(error: HttpErrorResponse): boolean {
  const obj = parsearCuerpoErrorHttp(error);
  return (
    !!obj &&
    obj['codigo'] === 'CAMBIO_CONTRASENA_OBLIGATORIO' &&
    obj['requiereCambioContrasena'] === true
  );
}

function esEndpointExentoCambioObligatorio(url: string): boolean {
  const sinQuery = url.split('?')[0].toLowerCase();
  return (
    sinQuery.endsWith('/seguridad/me') ||
    sinQuery.endsWith('/seguridad/logout') ||
    sinQuery.endsWith('/seguridad/cambiar-contrasena-obligatorio') ||
    sinQuery.endsWith('/salud')
  );
}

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

function extraerSucursalIdDeSolicitud(request: HttpRequest<unknown>): number | null {
  let raw = request.params.get('sucursalId');
  if (raw === null) {
    const query = request.url.split('?')[1];
    if (query) {
      raw = new URLSearchParams(query).get('sucursalId');
    }
  }
  if (raw === null || raw.trim() === '') return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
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
        if (esCambioContrasenaObligatorio403(error)) {
          auth.marcarCambioContrasenaObligatorio?.(true);
          if (
            !esEndpointExentoCambioObligatorio(request.url) &&
            router.url !== '/cambiar-contrasena-obligatorio'
          ) {
            void router.navigate(['/cambiar-contrasena-obligatorio']);
          }
          return throwError(() => error);
        }

        const msg = extraerMensajeErrorHttp(error).trim();
        const texto = msg.toLowerCase();
        const esSeparacionFunciones =
          texto.includes('segregación') ||
          texto.includes('segregacion') ||
          texto.includes('separación') ||
          texto.includes('separacion') ||
          texto.includes('mismo usuario');
        const esMensajeTerritorial =
          msg.length > 0 &&
          !esSeparacionFunciones &&
          (texto.includes('sucursal') ||
            texto.includes('alcance') ||
            texto.includes('territorial') ||
            texto.includes('almacén') ||
            texto.includes('almacen'));
        const sucursalIdSolicitada = extraerSucursalIdDeSolicitud(request);
        const esSucursalNoAutorizadaEnCliente =
          msg.length === 0 &&
          sucursalIdSolicitada !== null &&
          sucursalContext.alcanceSucursales() !== null &&
          !sucursalContext.puedeConsultarSucursal(sucursalIdSolicitada);

        if (esMensajeTerritorial || esSucursalNoAutorizadaEnCliente) {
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

