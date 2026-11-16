import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Header } from '../../../../layout/components/header/header';

@Component({
  selector: 'app-acceso-denegado',
  imports: [RouterLink, Header],
  template: `<app-header></app-header><main class="acceso"><h1>Acceso no autorizado</h1><p>Tu rol no tiene acceso a este módulo. Solicita el permiso al Administrador ERP si corresponde a tus funciones.</p><a routerLink="/dashboard">Volver a aplicaciones</a></main>`,
  styles: [`.acceso { max-width: 620px; margin: 80px auto; padding: 28px; background: white; border-top: 3px solid var(--color-identidad01); border-radius: 8px; } h1 { color: var(--color-identidad02); }`],
})
export class AccesoDenegado {}
