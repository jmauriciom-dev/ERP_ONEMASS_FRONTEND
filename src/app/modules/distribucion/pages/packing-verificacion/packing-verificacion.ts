import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface LineaEmpaque {
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
  pesoUnit: number;
}

@Component({
  selector: 'app-packing-verificacion',
  imports: [FormsModule, RouterLink],
  templateUrl: './packing-verificacion.html',
  styleUrl: './packing-verificacion.css',
})
export class PackingVerificacion {
  pedido = 'PR-2026-0021';
  tienda = 'Mass Barranca';
  embalajes = ['Caja de cartón', 'Paleta con film', 'Jaba plástica'];

  lineas: LineaEmpaque[] = [
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 40, pesoUnit: 20 },
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 60, pesoUnit: 11 },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 20, pesoUnit: 9 },
    { codigo: 'MAT-003', descripcion: 'Atún Florida 170 g', unidad: 'Caja', cantidad: 30, pesoUnit: 4 },
  ];

  bultos = signal<number | null>(null);
  embalaje = signal('');
  empacado = signal(false);
  verificados = signal<string[]>([]);
  conforme = signal(false);

  pesoTotal = this.lineas.reduce((s, l) => s + l.cantidad * l.pesoUnit, 0);

  puedeEmpacar = computed(() => (this.bultos() ?? 0) > 0 && this.embalaje() !== '');
  todoVerificado = computed(() => this.verificados().length === this.lineas.length);

  empacar() {
    if (this.puedeEmpacar()) this.empacado.set(true);
  }

  toggle(codigo: string) {
    if (!this.empacado() || this.conforme()) return;
    this.verificados.update((v) => (v.includes(codigo) ? v.filter((x) => x !== codigo) : [...v, codigo]));
  }

  verificar() {
    if (this.todoVerificado()) this.conforme.set(true);
  }
}
