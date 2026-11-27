import {
  Directive,
  effect,
  inject,
  Input,
  isDevMode,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import {
  ROL_GENERAL_PRUEBAS,
  ROLES_SOLO_LECTURA_FINANZAS,
} from '../../core/config/acceso.config';
import { AuthService } from '../../core/services/auth';

@Directive({
  selector: '[appTieneRol]',
  standalone: true,
})
export class TieneRolDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly auth = inject(AuthService);

  private rolesRequeridos: string[] = [];
  private requiereEscritura = false;
  private yaRenderizado = false;

  @Input() set appTieneRol(roles: string | string[]) {
    this.rolesRequeridos = Array.isArray(roles) ? roles : [roles];
    this.actualizarVista();
  }

  @Input() set appTieneRolRequiereEscritura(requiere: boolean) {
    this.requiereEscritura = Boolean(requiere);
    this.actualizarVista();
  }

  constructor() {
    effect(() => {
      // Reacciona al cambio de usuario en AuthService
      this.auth.usuario();
      this.actualizarVista();
    });
  }

  private actualizarVista(): void {
    const usuario = this.auth.usuario();
    if (!usuario) {
      this.limpiar();
      return;
    }

    const modoDesarrollo = isDevMode();
    const userRoles = (usuario.roles ?? []).filter(
      rol => modoDesarrollo || rol !== ROL_GENERAL_PRUEBAS,
    );

    // Regla 1: AUDITOR y GERENCIA no tienen permisos de escritura
    if (this.requiereEscritura) {
      const tieneRolEscrituraValido = userRoles.some(
        rol =>
          this.rolesRequeridos.includes(rol) &&
          !ROLES_SOLO_LECTURA_FINANZAS.includes(rol as any),
      );
      if (!tieneRolEscrituraValido) {
        this.limpiar();
        return;
      }
    }

    // Regla 2: ADMIN_ERP no concede facultades financieras automáticamente
    const tienePermiso = userRoles.some(rol => {
      if (rol === 'ADMIN_ERP' && !this.rolesRequeridos.includes('ADMIN_ERP')) {
        return false;
      }
      return this.rolesRequeridos.includes(rol);
    });

    if (tienePermiso) {
      if (!this.yaRenderizado) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.yaRenderizado = true;
      }
    } else {
      this.limpiar();
    }
  }

  private limpiar(): void {
    if (this.yaRenderizado) {
      this.viewContainer.clear();
      this.yaRenderizado = false;
    }
  }
}
