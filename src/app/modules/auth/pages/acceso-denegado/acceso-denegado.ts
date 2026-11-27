import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Header } from '../../../../layout/components/header/header';

@Component({
  selector: 'app-acceso-denegado',
  imports: [RouterLink, Header],
  template: `
    <app-header></app-header>
    <main class="acceso" role="main">
      <h1>{{ esAlcanceTerritorial() ? 'Alcance territorial insuficiente' : 'Acceso no autorizado' }}</h1>
      <p>
        @if (esAlcanceTerritorial()) {
          No tienes autorización para consultar ni operar registros de la sucursal solicitada.
          Selecciona una de tus sucursales asignadas en el encabezado o solicita el acceso correspondiente.
        } @else {
          Tu rol no tiene acceso a este módulo. Solicita el permiso al Administrador ERP si corresponde a tus funciones.
        }
      </p>
      <a routerLink="/dashboard">Volver a aplicaciones</a>
    </main>
  `,
  styles: [
    `.acceso { max-width: 620px; margin: 80px auto; padding: 28px; background: white; border-top: 3px solid var(--color-identidad01); border-radius: 8px; } h1 { color: var(--color-identidad02); }`,
  ],
})
export class AccesoDenegado {
  private readonly route = inject(ActivatedRoute);
  private readonly motivo = toSignal(
    this.route.queryParamMap.pipe(map((q) => q.get('motivo'))),
    { initialValue: this.route.snapshot.queryParamMap.get('motivo') },
  );

  readonly esAlcanceTerritorial = computed(() => this.motivo() === 'alcance-territorial');
}
