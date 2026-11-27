import {
  Component,
  ElementRef,
  HostListener,
  inject,
  isDevMode,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { ROL_GENERAL_PRUEBAS } from '../../../core/config/acceso.config';
import { AppMenu, MENU } from '../../../core/config/menu.config';
import { AuthService } from '../../../core/services/auth';

@Component({
  imports: [RouterLink],
  standalone: true,
  selector: 'app-top-nav',
  styleUrl: './top-nav.css',
  templateUrl: './top-nav.html',
})
export class TopNav {
  private readonly router = inject(Router);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  readonly auth = inject(AuthService);
  readonly general = ROL_GENERAL_PRUEBAS;

  readonly appActual = signal<AppMenu | null>(null);
  readonly grupoAbierto = signal<string | null>(null);
  readonly grupoCerradoPorEscape = signal<string | null>(null);
  private ultimoBotonDisparador: HTMLButtonElement | null = null;

  constructor() {
    this.detectarApp(this.router.url);

    // Cada vez que cambia la URL, volvemos a detectar la app y cerramos desplegables abiertos
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.detectarApp((e as NavigationEnd).urlAfterRedirects);
        this.cerrarGrupos(false);
      });
  }

  opcionesVisibles(
    opciones: AppMenu['grupos'][number]['opciones'],
    modoDesarrollo = isDevMode(),
  ) {
    const userRoles = (this.auth.usuario()?.roles ?? []).filter(
      (rol) => modoDesarrollo || rol !== this.general,
    );

    return opciones.filter((op) => {
      if (!op.roles) return true;
      const rolesPermitidos = modoDesarrollo ? [...op.roles, this.general] : op.roles;
      return userRoles.some((rol) => {
        if (rol === 'ADMIN_ERP' && !op.roles!.includes('ADMIN_ERP')) {
          return false;
        }
        return rolesPermitidos.includes(rol);
      });
    });
  }

  toggleGrupo(nombre: string, event: Event): void {
    event.stopPropagation();
    this.grupoCerradoPorEscape.set(null);
    this.ultimoBotonDisparador =
      event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null;
    this.grupoAbierto.update((actual) => (actual === nombre ? null : nombre));
  }

  limpiarBloqueoHoverGrupo(nombre: string): void {
    if (this.grupoCerradoPorEscape() === nombre) {
      this.grupoCerradoPorEscape.set(null);
    }
  }

  cerrarGrupos(restaurarFoco = false): void {
    const abierto = this.grupoAbierto();
    if (!abierto) return;
    this.grupoAbierto.set(null);
    if (restaurarFoco) {
      this.grupoCerradoPorEscape.set(abierto);
      if (this.ultimoBotonDisparador) {
        this.ultimoBotonDisparador.focus();
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.grupoAbierto()) {
      this.cerrarGrupos(true);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.cerrarGrupos(false);
    }
  }

  private detectarApp(url: string): void {
    const app = MENU.find((a) => url.startsWith(a.ruta)) ?? null;
    this.appActual.set(app);
  }
}
