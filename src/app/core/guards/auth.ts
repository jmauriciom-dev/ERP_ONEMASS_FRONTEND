import { inject, Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { map, Observable } from 'rxjs';
import { AuthService } from '../services/auth';
import { SucursalContextService } from '../services/sucursal-context.service';
import { validarQuerySucursalEnRuta } from './role.guard';

export { roleGuard, RoleGuard } from './role.guard';

export const authGuard: CanActivateFn = route => {
  const auth = inject(AuthService);
  const sucursalContext = inject(SucursalContextService);
  const router = inject(Router);
  return auth.verificar().pipe(
    map(usuario => {
      if (!usuario) return router.parseUrl('/');
      if (usuario.requiereCambioContrasena || auth.requiereCambioContrasena?.()) {
        return router.parseUrl('/cambiar-contrasena-obligatorio');
      }
      const bloqueoSucursal = validarQuerySucursalEnRuta(route, sucursalContext, router);
      if (bloqueoSucursal) return bloqueoSucursal;
      const permitidos = route.data['roles'] as string[] | undefined;
      return !permitidos || usuario.roles.some(rol => permitidos.includes(rol))
        ? true
        : router.parseUrl('/acceso-denegado');
    }),
  );
};

export const cambioContrasenaObligatorioGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.verificar().pipe(
    map(usuario => {
      if (!usuario) return router.parseUrl('/');
      if (usuario.requiereCambioContrasena || auth.requiereCambioContrasena?.()) {
        return true;
      }
      return router.parseUrl('/dashboard');
    }),
  );
};

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  canActivate(route: ActivatedRouteSnapshot, _state: RouterStateSnapshot): Observable<boolean | UrlTree> {
    return authGuard(route, _state) as Observable<boolean | UrlTree>;
  }
}
