import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

export interface LineaOC {
  descripcion: string;
  unidad: string;
  cantidad: number;
  precio: number;
}

@Component({
  selector: 'app-orden-compra',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './orden-compra.html',
  styleUrl: './orden-compra.css',
})
export class OrdenCompra {
  numero = 'OC-2026-0045';
  fecha = new Date().toLocaleDateString('es-PE');
  solicitudes = 'SP-2026-0009, SP-2026-0010';

  proveedor = { nombre: 'Comercial Andina EIRL', ruc: '20601234502', cotizacion: 'Proveedor B' };

  condiciones = {
    pago: 'Crédito a 30 días',
    plazo: '5 días hábiles',
    lugar: 'CEDI Huacho',
    moneda: 'Soles (S/)',
  };

  lineas: LineaOC[] = [
    { descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 320, precio: 9.6 },
    { descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 300, precio: 4.1 },
    { descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 80, precio: 4.0 },
  ];

  estado = signal<'Borrador' | 'Emitida' | 'Enviada'>('Borrador');

  get subtotal(): number {
    return this.lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);
  }
  get igv(): number {
    return this.subtotal * 0.18;
  }
  get total(): number {
    return this.subtotal + this.igv;
  }

  claseEstado(): string {
    switch (this.estado()) {
      case 'Borrador': return 'pendiente';
      case 'Emitida': return 'cotizacion';
      default: return 'aprobada';
    }
  }

  emitir() {
    if (this.estado() === 'Borrador') this.estado.set('Emitida');
  }

  enviar() {
    if (this.estado() === 'Emitida') this.estado.set('Enviada');
  }

  reiniciar() {
    this.estado.set('Borrador');
  }
}
