import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface ProductoTienda {
  codigo: string;
  descripcion: string;
  unidad: string;
  stockTienda: number;
  minimo: number;
}

export interface LineaPedido {
  codigo: string;
  descripcion: string;
  unidad: string;
  stockTienda: number;
  cantidad: number;
}

@Component({
  selector: 'app-pedido-reposicion',
  imports: [FormsModule, RouterLink],
  templateUrl: './pedido-reposicion.html',
  styleUrl: './pedido-reposicion.css',
})
export class PedidoReposicion {
  tiendas = ['Mass Barranca', 'Mass Huacho Centro', 'Mass Huaral', 'Mass Supe'];

  // Maestro de productos con el stock de la tienda (solo consulta)
  productos: ProductoTienda[] = [
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', stockTienda: 12, minimo: 30 },
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', stockTienda: 8, minimo: 20 },
    { codigo: 'MAT-003', descripcion: 'Atún Florida 170 g', unidad: 'Caja', stockTienda: 5, minimo: 15 },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', stockTienda: 10, minimo: 12 },
  ];

  fecha = new Date().toLocaleDateString('es-PE');
  codigo = 'PR-2026-0026';
  tienda = signal('');
  prioridad = signal<'Normal' | 'Urgente'>('Normal');
  observacion = signal('');

  itemSel = signal('');
  cantidad = signal<number | null>(null);
  lineas = signal<LineaPedido[]>([]);
  enviado = signal(false);

  itemActual = computed(() => this.productos.find((p) => p.codigo === this.itemSel()) ?? null);
  puedeAgregar = computed(() => this.itemSel() !== '' && (this.cantidad() ?? 0) > 0);
  puedeEnviar = computed(() => this.tienda() !== '' && this.lineas().length > 0);
  totalUnidades = computed(() => this.lineas().reduce((s, l) => s + l.cantidad, 0));

  agregar() {
    const p = this.itemActual();
    const cant = this.cantidad() ?? 0;
    if (!p || cant <= 0) return;
    if (this.lineas().some((l) => l.codigo === p.codigo)) {
      this.lineas.update((ls) => ls.map((l) => (l.codigo === p.codigo ? { ...l, cantidad: l.cantidad + cant } : l)));
    } else {
      this.lineas.update((ls) => [
        ...ls,
        { codigo: p.codigo, descripcion: p.descripcion, unidad: p.unidad, stockTienda: p.stockTienda, cantidad: cant },
      ]);
    }
    this.itemSel.set('');
    this.cantidad.set(null);
  }

  quitar(codigo: string) {
    this.lineas.update((ls) => ls.filter((l) => l.codigo !== codigo));
  }

  enviar() {
    if (this.puedeEnviar()) this.enviado.set(true);
  }

  nuevo() {
    this.tienda.set('');
    this.prioridad.set('Normal');
    this.observacion.set('');
    this.itemSel.set('');
    this.cantidad.set(null);
    this.lineas.set([]);
    this.enviado.set(false);
  }
}
