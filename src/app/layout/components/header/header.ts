import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SucursalAutorizadaDto } from '../../../core/models/seguridad/sucursal-contexto';
import { AuthService } from '../../../core/services/auth';
import { SucursalContextService } from '../../../core/services/sucursal-context.service';

@Component({
  imports: [],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly router = inject(Router);

  readonly usuario = computed(() => this.auth.usuario?.() ?? null);
  readonly cargandoSucursales = computed(() => this.auth.cargandoSucursales?.() ?? false);
  readonly sucursales = computed(() => this.auth.sucursales?.() ?? []);
  readonly sucursalActiva = computed(() => this.auth.sucursalActiva?.() ?? null);
  readonly sucursalActivaId = computed(() => this.auth.sucursalActivaId?.() ?? null);
  readonly puedeCambiarSucursal = computed(() => this.auth.puedeCambiarSucursal?.() ?? false);

  readonly mostrarSelectorSucursal = computed(
    () => this.sucursales().length > 1 && this.puedeCambiarSucursal(),
  );

  readonly sucursalSoloLectura = computed<SucursalAutorizadaDto | null>(() => {
    const lista = this.sucursales();
    if (lista.length === 0) return null;
    if (lista.length === 1) return lista[0];
    return this.sucursalActiva() ?? lista[0];
  });

  etiquetaOpcionSucursal(sucursal: SucursalAutorizadaDto): string {
    const base = `${sucursal.codigo} - ${sucursal.nombre} (${sucursal.tipoSucursal})`;
    return sucursal.esPrincipal ? `${base} (Principal)` : base;
  }

  cambiarSucursal(valor: string, selectEl?: HTMLSelectElement): void {
    const sucursalId = Number(valor);
    if (!Number.isInteger(sucursalId) || sucursalId <= 0) {
      if (selectEl) {
        selectEl.value = String(this.sucursalActivaId() ?? '');
      }
      return;
    }

    const aceptado = this.sucursalContext.solicitarCambioSucursal(sucursalId);
    if (!aceptado && selectEl) {
      selectEl.value = String(this.sucursalActivaId() ?? '');
    }
  }

  salir(): void {
    this.auth.salir().subscribe(() => this.router.navigate(['/']));
  }
}
