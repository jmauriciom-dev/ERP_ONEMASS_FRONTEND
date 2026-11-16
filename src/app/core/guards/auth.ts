
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = route => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.verificar().pipe(map(usuario => {
    if (!usuario) return router.parseUrl('/');
    const permitidos = route.data['roles'] as string[] | undefined;
    return !permitidos || usuario.roles.some(rol => permitidos.includes(rol))
      ? true : router.parseUrl('/acceso-denegado');
  }));
};
