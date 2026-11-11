import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export type EstadoPedido =
  | 'Registrado'
  | 'Compra requerida'
  | 'En picking'
  | 'En empaque'
  | 'Por despachar'
  | 'En ruta'
  | 'Entregado';

export interface FilaPedido {
  codigo: string;
  fecha: string;
  tienda: string;
  items: number;
  estado: EstadoPedido;
}

@Component({
  selector: 'app-panel-distribucion',
  imports: [RouterLink],
  templateUrl: './panel-distribucion.html',
  styleUrl: './panel-distribucion.css',
})
export class PanelDistribucion {
  estados: ('Todos' | EstadoPedido)[] = [
    'Todos', 'Registrado', 'Compra requerida', 'En picking', 'En empaque', 'Por despachar', 'En ruta', 'Entregado',
  ];

  filtro = signal<'Todos' | EstadoPedido>('Todos');

  private base: FilaPedido[] = [
    { codigo: 'PR-2026-0025', fecha: '29/10/2026', tienda: 'Mass Huacho Centro', items: 2, estado: 'Registrado' },
    { codigo: 'PR-2026-0024', fecha: '29/10/2026', tienda: 'Mass Supe', items: 4, estado: 'Registrado' },
    { codigo: 'PR-2026-0023', fecha: '28/10/2026', tienda: 'Mass Huaral', items: 3, estado: 'Compra requerida' },
    { codigo: 'PR-2026-0021', fecha: '28/10/2026', tienda: 'Mass Barranca', items: 4, estado: 'En picking' },
    { codigo: 'PR-2026-0020', fecha: '27/10/2026', tienda: 'Mass Huaral', items: 5, estado: 'En empaque' },
    { codigo: 'PR-2026-0019', fecha: '27/10/2026', tienda: 'Mass Supe', items: 3, estado: 'Por despachar' },
    { codigo: 'PR-2026-0018', fecha: '26/10/2026', tienda: 'Mass Huacho Centro', items: 6, estado: 'En ruta' },
    { codigo: 'PR-2026-0017', fecha: '25/10/2026', tienda: 'Mass Barranca', items: 4, estado: 'Entregado' },
  ];

  filas = computed(() =>
    this.filtro() === 'Todos' ? this.base : this.base.filter((f) => f.estado === this.filtro())
  );

  cantidad(e: 'Todos' | EstadoPedido): number {
    return e === 'Todos' ? this.base.length : this.base.filter((f) => f.estado === e).length;
  }

  claseEstado(e: EstadoPedido): string {
    switch (e) {
      case 'Registrado': return 'pendiente';
      case 'Compra requerida': return 'rechazada';
      case 'En picking':
      case 'En empaque': return 'cotizacion';
      case 'Por despachar': return 'pendiente';
      case 'En ruta': return 'oc';
      default: return 'aprobada';
    }
  }
}
