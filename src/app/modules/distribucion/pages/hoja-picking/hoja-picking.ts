import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface LineaPicking {
  codigo: string;
  descripcion: string;
  unidad: string;
  ubicacion: string;
  barras: string;
  solicitado: number;
  recolectado: number;
}

@Component({
  selector: 'app-hoja-picking',
  imports: [FormsModule, RouterLink],
  templateUrl: './hoja-picking.html',
  styleUrl: './hoja-picking.css',
})
export class HojaPicking {
  pedido = 'PR-2026-0021';
  tienda = 'Mass Barranca';
  numeroHoja = 'PK-2026-0057';
  operarios = ['Operario CEDI 01', 'Operario CEDI 02', 'Operario CEDI 03'];

  operario = signal('');
  generada = signal(false);
  confirmada = signal(false);

  lineas = signal<LineaPicking[]>([
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', ubicacion: 'B-04-02', barras: '7750000000011', solicitado: 60, recolectado: 0 },
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', ubicacion: 'A-01-03', barras: '7750000000028', solicitado: 40, recolectado: 0 },
    { codigo: 'MAT-003', descripcion: 'Atún Florida 170 g', unidad: 'Caja', ubicacion: 'C-02-01', barras: '7750000000035', solicitado: 30, recolectado: 0 },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', ubicacion: 'B-07-01', barras: '7750000000042', solicitado: 20, recolectado: 0 },
  ]);

  progreso = computed(() => {
    const sol = this.lineas().reduce((s, l) => s + l.solicitado, 0);
    const rec = this.lineas().reduce((s, l) => s + l.recolectado, 0);
    return sol === 0 ? 0 : Math.round((rec / sol) * 100);
  });

  completo = computed(() => this.lineas().every((l) => l.recolectado === l.solicitado));
  puedeGenerar = computed(() => this.operario() !== '');

  // Generar hoja de picking: ordena las líneas por ubicación (ruta de recorrido del almacén)
  generar() {
    if (!this.puedeGenerar()) return;
    this.lineas.update((ls) => [...ls].sort((a, b) => a.ubicacion.localeCompare(b.ubicacion)));
    this.generada.set(true);
  }

  setRecolectado(codigo: string, valor: number | null) {
    this.lineas.update((ls) => ls.map((l) => (l.codigo === codigo ? { ...l, recolectado: valor ?? 0 } : l)));
  }

  // Simula la lectura con el terminal portátil (código de barras)
  escanear(codigo: string) {
    this.lineas.update((ls) => ls.map((l) => (l.codigo === codigo ? { ...l, recolectado: l.solicitado } : l)));
  }

  confirmar() {
    if (this.completo()) this.confirmada.set(true);
  }
}
