import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

export interface ItemComparar {
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
}

export interface CotizacionProv {
  id: string;
  nombre: string;
  precios: number[];
  plazo: number;
  total: number;
}

@Component({
  selector: 'app-cuadro-comparativo',
  imports: [FormsModule, RouterLink, DecimalPipe],
  templateUrl: './cuadro-comparativo.html',
  styleUrl: './cuadro-comparativo.css',
})
export class CuadroComparativo {
  items: ItemComparar[] = [
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 320 },
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 300 },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 80 },
  ];

  private datos = [
    { id: 'A', nombre: 'Distribuidora Lima Sur SAC', precios: [9.8, 3.9, 4.2], plazo: 3 },
    { id: 'B', nombre: 'Comercial Andina EIRL', precios: [9.6, 4.1, 4.0], plazo: 5 },
    { id: 'C', nombre: 'Importaciones Pacífico SAC', precios: [9.9, 3.8, 4.3], plazo: 2 },
  ];

  cotizaciones: CotizacionProv[] = this.datos.map((d) => ({
    ...d,
    total: this.items.reduce((s, i, idx) => s + i.cantidad * d.precios[idx], 0),
  }));

  menor = Math.min(...this.cotizaciones.map((c) => c.total));
  masBarato = this.cotizaciones.find((c) => c.total === this.menor)!;

  // Selección y aprobación
  seleccionado = signal('');
  justificacion = signal('');
  motivoRechazo = signal('');
  etapa = signal<'seleccion' | 'aprobacion' | 'aprobado' | 'rechazado'>('seleccion');

  provSel = computed(() => this.cotizaciones.find((c) => c.id === this.seleccionado()) ?? null);
  esMasBarato = computed(() => this.seleccionado() === this.masBarato.id);
  puedeSeleccionar = computed(
    () => this.seleccionado() !== '' && (this.esMasBarato() || this.justificacion().trim().length >= 10)
  );
  puedeRechazar = computed(() => this.motivoRechazo().trim().length >= 10);

  elegir(id: string) {
    if (this.etapa() !== 'seleccion') return;
    this.seleccionado.set(id);
  }

  seleccionar() {
    if (this.puedeSeleccionar()) this.etapa.set('aprobacion');
  }

  aprobar() {
    this.etapa.set('aprobado');
  }

  rechazar() {
    if (this.puedeRechazar()) this.etapa.set('rechazado');
  }

  reiniciar() {
    this.seleccionado.set('');
    this.justificacion.set('');
    this.motivoRechazo.set('');
    this.etapa.set('seleccion');
  }
}
