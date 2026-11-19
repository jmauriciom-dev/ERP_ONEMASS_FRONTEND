import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { MENU, AppMenu } from '../../../core/config/menu.config';
import { AuthService } from '../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../core/config/acceso.config';

@Component({
  imports: [RouterLink],
  standalone: true,
  selector: 'app-top-nav',
  styleUrl: './top-nav.css',
  templateUrl: './top-nav.html',
})
export class TopNav {
  private router = inject(Router);
  readonly auth = inject(AuthService);
  readonly general = ROL_GENERAL_PRUEBAS;

  opcionesVisibles(opciones: AppMenu['grupos'][number]['opciones']) {
    return opciones.filter(op => !op.roles || this.auth.tieneRol(this.general, ...op.roles));
  }

  // La app actual (Ventas, etc.). Es null si estás en el lanzador.
  appActual = signal<AppMenu | null>(null);

  constructor() {
    this.detectarApp(this.router.url);

    // Cada vez que cambia la URL, volvemos a detectar la app
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e) => this.detectarApp((e as NavigationEnd).urlAfterRedirects));
  }

  private detectarApp(url: string) {
    const app = MENU.find((a) => url.startsWith(a.ruta)) ?? null;
    this.appActual.set(app);
  }
}
