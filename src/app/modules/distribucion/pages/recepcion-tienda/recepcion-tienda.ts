import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface LineaRecepcion {
  codigo: string;
  descripcion: string;
  unidad: string;
  enviado: number;
}

@Component({
  selector: 'app-recepcion-tienda',
  imports: [FormsModule, RouterLink],
  templateUrl: './recepcion-tienda.html',
  styleUrl: './recepcion-tienda.css',
})
export class RecepcionTienda {
  pedido = 'PR-2026-0021';
  tienda = 'Mass Barranca';
  guia = 'T001-00001234';
  camion = 'ABC-123';
  conductor = 'Conductor 01 · Lic. Q00000001';

  lineas: LineaRecepcion[] = [
    { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', enviado: 40 },
    { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', enviado: 60 },
    { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', enviado: 20 },
    { codigo: 'MAT-003', descripcion: 'Atún Florida 170 g', unidad: 'Caja', enviado: 30 },
  ];

  recibidos = signal<Record<string, number | null>>({});
  observacion = signal('');
  confirmada = signal(false);

  completo = computed(() => this.lineas.every((l) => this.recibidos()[l.codigo] != null));
  hayDiferencias = computed(() => this.lineas.some((l) => (this.recibidos()[l.codigo] ?? l.enviado) !== l.enviado));
  puedeConfirmar = computed(
    () => this.completo() && (!this.hayDiferencias() || this.observacion().trim().length >= 10)
  );

  recibido(codigo: string): number | null {
    return this.recibidos()[codigo] ?? null;
  }

  diferencia(l: LineaRecepcion): number {
    const r = this.recibidos()[l.codigo];
    return r == null ? 0 : r - l.enviado;
  }

  setRecibido(codigo: string, valor: number | null) {
    this.recibidos.update((r) => ({ ...r, [codigo]: valor }));
  }

  todoConforme() {
    const r: Record<string, number | null> = {};
    for (const l of this.lineas) r[l.codigo] = l.enviado;
    this.recibidos.set(r);
  }

  confirmar() {
    if (this.puedeConfirmar()) this.confirmada.set(true);
  }
}
