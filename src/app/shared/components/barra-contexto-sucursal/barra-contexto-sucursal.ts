import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { resolverAlcancePantalla } from '../../../core/config/alcance-pantallas.config';
import { AuthService } from '../../../core/services/auth';
import { SucursalContextService } from '../../../core/services/sucursal-context.service';

@Component({
  selector: 'app-barra-contexto-sucursal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './barra-contexto-sucursal.html',
  styleUrl: './barra-contexto-sucursal.css',
})
export class BarraContextoSucursal {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  readonly sucursalContext = inject(SucursalContextService);

  readonly urlActual = signal<string>(this.router.url || '/');
  readonly configPantalla = computed(() => resolverAlcancePantalla(this.urlActual()));
  readonly mostrarAvisoSinSucursal = computed(
    () =>
      this.configPantalla().alcance !== 'CORPORATIVA' &&
      !Boolean(this.auth.cargandoSucursales?.()) &&
      this.sucursalContext.alcanceSucursales() !== null &&
      this.sucursalContext.usuarioSinSucursal() &&
      !this.sucursalContext.tieneAlcanceGlobal(),
  );

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ev) => {
        const nuevaUrl = ev.urlAfterRedirects || ev.url || '/';
        const rutaNuevaBase = nuevaUrl.split('?')[0];
        const rutaAnteriorBase = this.urlActual().split('?')[0];
        if (rutaNuevaBase !== rutaAnteriorBase && !nuevaUrl.startsWith('/acceso-denegado')) {
          this.sucursalContext.limpiarErrorTerritorial();
        }
        this.urlActual.set(nuevaUrl);
      });
  }

  cambiarModo(consolidado: boolean): void {
    this.sucursalContext.establecerModoConsolidado(consolidado);
  }

  cerrarErrorTerritorial(): void {
    this.sucursalContext.limpiarErrorTerritorial();
  }
}
