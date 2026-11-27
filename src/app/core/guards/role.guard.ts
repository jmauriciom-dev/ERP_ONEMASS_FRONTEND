import { inject, Injectable, isDevMode } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { map, Observable } from 'rxjs';
import {
  ROL_GENERAL_PRUEBAS,
  ROLES_SOLO_LECTURA_FINANZAS,
} from '../config/acceso.config';
import { AuthService } from '../services/auth';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const modoDesarrollo = isDevMode();

  return auth.verificar().pipe(
    map(usuario => {
      if (!usuario) {
        return router.parseUrl('/');
      }

      const rolesPermitidos = route.data['roles'] as string[] | undefined;
      const requiereEscritura = Boolean(route.data['requiereEscritura']);

      // Si no se especificaron roles requeridos, se permite acceso autenticado
      if (!rolesPermitidos || rolesPermitidos.length === 0) {
        return true;
      }

      // Defensa en profundidad: ACCESO_GENERAL_PRUEBAS nunca habilita rutas fuera de Development/Testing.
      const userRoles = (usuario.roles ?? []).filter(
        rol => modoDesarrollo || rol !== ROL_GENERAL_PRUEBAS,
      );

      // Regla: AUDITOR y GERENCIA no tienen permisos de escritura bajo ninguna circunstancia
      if (requiereEscritura) {
        const tieneRolEscrituraValido = userRoles.some(
          rol => rolesPermitidos.includes(rol) && !ROLES_SOLO_LECTURA_FINANZAS.includes(rol as any),
        );
        if (!tieneRolEscrituraValido) {
          return router.parseUrl('/acceso-denegado');
        }
      }

      // Regla: ADMIN_ERP no concede facultades financieras automáticamente
      // A menos que ADMIN_ERP esté explícitamente en rolesPermitidos (ej. módulos de sistema/maestros autorizados)
      const tieneRolPermitido = userRoles.some(rol => {
        if (rol === 'ADMIN_ERP' && !rolesPermitidos.includes('ADMIN_ERP')) {
          return false;
        }
        return rolesPermitidos.includes(rol);
      });

      if (!tieneRolPermitido) {
        return router.parseUrl('/acceso-denegado');
      }

      return true;
    }),
  );
};

@Injectable({
  providedIn: 'root',
})
export class RoleGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  canActivate(route: ActivatedRouteSnapshot, _state: RouterStateSnapshot): Observable<boolean | UrlTree> {
    return roleGuard(route, _state) as Observable<boolean | UrlTree>;
  }
}
