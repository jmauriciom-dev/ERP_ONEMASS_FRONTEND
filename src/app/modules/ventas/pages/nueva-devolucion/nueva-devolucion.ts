import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

export interface ItemVenta {
  codigo: string;
  nombre: string;
  precio: number; // con IGV
  vendido: number; // cantidad vendida
  devolver: number; // cantidad a devolver
}

export interface Comprobante {
  tipo: 'Boleta' | 'Factura';
  serie: string;
  numero: string;
  fecha: string;
  cliente: string;
  medioPago: string;
  items: ItemVenta[];
}

@Component({
  selector: 'app-nueva-devolucion',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './nueva-devolucion.html',
  styleUrl: './nueva-devolucion.css',
})
export class NuevaDevolucion {
  // Regla de negocio: sobre este monto se requiere autorización del supervisor
  readonly LIMITE = 100;

  motivos = ['Producto defectuoso', 'Producto vencido', 'Error en la venta', 'Cliente se arrepintió'];

  // Comprobantes de prueba
  private base: Comprobante[] = [
    {
      tipo: 'Boleta', serie: 'B001', numero: '000233', fecha: '01/10/2026 09:02',
      cliente: 'DNI 45872136', medioPago: 'Tarjeta',
      items: [
        { codigo: '7750002', nombre: 'Aceite Primor 1 L',        precio: 10.90, vendido: 4, devolver: 0 },
        { codigo: '7750007', nombre: 'Gaseosa Inca Kola 1.5 L',  precio: 7.20,  vendido: 6, devolver: 0 },
        { codigo: '7750008', nombre: 'Detergente Bolívar 800 g', precio: 13.50, vendido: 6, devolver: 0 },
      ],
    },
    {
      tipo: 'Boleta', serie: 'B001', numero: '000231', fecha: '01/10/2026 08:12',
      cliente: 'Clientes varios', medioPago: 'Efectivo',
      items: [
        { codigo: '7750001', nombre: 'Arroz Costeño 750 g', precio: 4.50,  vendido: 10, devolver: 0 },
        { codigo: '7750006', nombre: 'Atún Florida 170 g',  precio: 6.50,  vendido: 10, devolver: 0 },
      ],
    },
  ];

  // Búsqueda
  serie = signal('B001');
  numero = signal('');
  comprobante = signal<Comprobante | null>(null);
  errorBusqueda = signal('');

  buscar() {
    const n = this.numero().trim().padStart(6, '0');
    const hallado = this.base.find((c) => c.serie === this.serie().toUpperCase() && c.numero === n);
    if (hallado) {
      // copia para no modificar los datos originales
      this.comprobante.set({ ...hallado, items: hallado.items.map((i) => ({ ...i, devolver: 0 })) });
      this.errorBusqueda.set('');
    } else {
      this.comprobante.set(null);
      this.errorBusqueda.set('No se encontró el comprobante. Prueba con B001-000233 o B001-000231.');
    }
    this.generada.set(false);
  }

  cambiar(item: ItemVenta, delta: number) {
    const nueva = item.devolver + delta;
    if (nueva < 0 || nueva > item.vendido) return;
    item.devolver = nueva;
    this.comprobante.set({ ...this.comprobante()! });
  }

  // Totales de la devolución (precios con IGV)
  total = computed(() =>
    (this.comprobante()?.items ?? []).reduce((s, i) => s + i.precio * i.devolver, 0)
  );
  subtotal = computed(() => this.total() / 1.18);
  igv = computed(() => this.total() - this.subtotal());

  // Motivo y autorización
  motivo = signal('');
  requiereAutorizacion = computed(() => this.total() > this.LIMITE);
  autorizada = signal(false);

  puedeGenerar = computed(
    () =>
      this.total() > 0 &&
      this.motivo() !== '' &&
      (!this.requiereAutorizacion() || this.autorizada())
  );

  // Resultado
  generada = signal(false);
  notaCredito = 'BC01-000001';

  generar() {
    if (this.puedeGenerar()) this.generada.set(true);
  }

  nueva() {
    this.comprobante.set(null);
    this.numero.set('');
    this.motivo.set('');
    this.autorizada.set(false);
    this.generada.set(false);
  }
}
