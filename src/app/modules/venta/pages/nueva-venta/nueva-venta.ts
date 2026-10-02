import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

export interface Producto {
  codigo: string;
  nombre: string;
  precio: number; // precio de venta con IGV
}

export interface ItemCarrito {
  producto: Producto;
  cantidad: number;
}

@Component({
  selector: 'app-nueva-venta',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './nueva-venta.html',
  styleUrl: './nueva-venta.css',
})
export class NuevaVenta {
  // ===== Catálogo de prueba =====
  catalogo: Producto[] = [
    { codigo: '7750001', nombre: 'Arroz Costeño 750 g',        precio: 4.50 },
    { codigo: '7750002', nombre: 'Aceite Primor 1 L',          precio: 10.90 },
    { codigo: '7750003', nombre: 'Leche Gloria 400 g',         precio: 4.20 },
    { codigo: '7750004', nombre: 'Azúcar Rubia 1 kg',          precio: 4.80 },
    { codigo: '7750005', nombre: 'Fideos Don Vittorio 500 g',  precio: 3.60 },
    { codigo: '7750006', nombre: 'Atún Florida 170 g',         precio: 6.50 },
    { codigo: '7750007', nombre: 'Gaseosa Inca Kola 1.5 L',    precio: 7.20 },
    { codigo: '7750008', nombre: 'Detergente Bolívar 800 g',   precio: 13.50 },
    { codigo: '7750009', nombre: 'Papel higiénico Elite x4',   precio: 8.90 },
    { codigo: '7750010', nombre: 'Galletas Soda Field x6',     precio: 3.80 },
  ];

  // ===== Búsqueda =====
  busqueda = signal('');

  resultados = computed(() => {
    const t = this.busqueda().trim().toLowerCase();
    if (!t) return [];
    return this.catalogo.filter(
      (p) => p.nombre.toLowerCase().includes(t) || p.codigo.includes(t)
    );
  });

  // ===== Carrito =====
  carrito = signal<ItemCarrito[]>([]);

  agregar(p: Producto) {
    const lista = [...this.carrito()];
    const existente = lista.find((i) => i.producto.codigo === p.codigo);
    if (existente) {
      existente.cantidad++;
    } else {
      lista.push({ producto: p, cantidad: 1 });
    }
    this.carrito.set(lista);
    this.busqueda.set('');
  }

  cambiarCantidad(item: ItemCarrito, delta: number) {
    const nueva = item.cantidad + delta;
    if (nueva <= 0) {
      this.quitar(item);
      return;
    }
    item.cantidad = nueva;
    this.carrito.set([...this.carrito()]);
  }

  quitar(item: ItemCarrito) {
    this.carrito.set(this.carrito().filter((i) => i !== item));
  }

  limpiar() {
    this.carrito.set([]);
    this.cobrado.set(false);
    this.pagaCon.set(0);
  }

  // ===== Totales (los precios ya incluyen IGV) =====
  total = computed(() =>
    this.carrito().reduce((s, i) => s + i.producto.precio * i.cantidad, 0)
  );
  subtotal = computed(() => this.total() / 1.18);
  igv = computed(() => this.total() - this.subtotal());

  // ===== Cobro =====
  medioPago = signal<'Efectivo' | 'Tarjeta' | 'Yape/Plin'>('Efectivo');
  pagaCon = signal(0);
  cobrado = signal(false);

  vuelto = computed(() => {
    if (this.medioPago() !== 'Efectivo') return 0;
    return Math.max(0, this.pagaCon() - this.total());
  });

  faltante = computed(() => {
    if (this.medioPago() !== 'Efectivo') return 0;
    return Math.max(0, this.total() - this.pagaCon());
  });

  puedeCobrar = computed(
    () => this.carrito().length > 0 && (this.medioPago() !== 'Efectivo' || this.faltante() === 0)
  );

  cobrar() {
    if (this.puedeCobrar()) {
      this.cobrado.set(true);
    }
  }
}
