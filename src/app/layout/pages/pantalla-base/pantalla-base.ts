import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MENU } from '../../../core/config/menu.config';

@Component({
  selector: 'app-pantalla-base',
  imports: [],
  templateUrl: './pantalla-base.html',
  styleUrl: './pantalla-base.css',
})
export class PantallaBase {
  private router = inject(Router);

  nombre = '';
  grupo = '';
  proceso = '';

  constructor() {
    const url = this.router.url;

    for (const app of MENU) {
      for (const g of app.grupos) {
        const op = g.opciones.find((o) => o.ruta === url);
        if (op) {
          this.nombre = op.nombre;
          this.grupo = g.nombre;
          this.proceso = op.proceso ?? '';
        }
      }
    }
  }
}