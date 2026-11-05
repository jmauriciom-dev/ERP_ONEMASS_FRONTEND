import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface Camion {
  placa: string;
  tipo: string;
  capacidad: number;
  frio: boolean;
  estado: 'Disponible' | 'En ruta' | 'Mantenimiento';
}

@Component({
  selector: 'app-despacho-transporte',
  imports: [FormsModule, RouterLink],
  templateUrl: './despacho-transporte.html',
  styleUrl: './despacho-transporte.css',
})
export class DespachoTransporte {
  pedido = 'PR-2026-0021';
  tienda = 'Mass Barranca';
  guia = 'T001-00001234';
  pesoPedido = 1760;
  requiereFrio = false;

  // Maestro de flota (proceso PA.07): solo consulta, no se gestiona desde Distribución
  camiones: Camion[] = [
    { placa: 'ABC-123', tipo: 'Camión 5 t', capacidad: 5000, frio: false, estado: 'Disponible' },
    { placa: 'DEF-456', tipo: 'Camión 3 t con cámara de frío', capacidad: 3000, frio: true, estado: 'Disponible' },
    { placa: 'GHI-789', tipo: 'Camión 10 t', capacidad: 10000, frio: false, estado: 'En ruta' },
    { placa: 'JKL-012', tipo: 'Camión 1.5 t', capacidad: 1500, frio: false, estado: 'Mantenimiento' },
  ];

  conductores = ['Conductor 01 · Lic. Q00000001', 'Conductor 02 · Lic. Q00000002'];

  puntos = [
    { texto: 'Salida de CEDI Huacho', min: 0 },
    { texto: 'Tramo Panamericana Norte', min: 25 },
    { texto: 'Ingreso a Barranca', min: 50 },
    { texto: 'Llegada a Mass Barranca', min: 70 },
  ];

  placaSel = signal('');
  conductorSel = signal('');
  asignado = signal(false);
  despachado = signal(false);
  salida = signal<Date | null>(null);
  avance = signal(0);

  camionSel = computed(() => this.camiones.find((c) => c.placa === this.placaSel()) ?? null);
  puedeAsignar = computed(() => this.placaSel() !== '' && this.conductorSel() !== '');
  llego = computed(() => this.avance() === this.puntos.length);

  apto(c: Camion): boolean {
    return c.estado === 'Disponible' && c.capacidad >= this.pesoPedido && (!this.requiereFrio || c.frio);
  }

  motivoNoApto(c: Camion): string {
    if (c.estado !== 'Disponible') return c.estado;
    if (c.capacidad < this.pesoPedido) return 'Capacidad insuficiente';
    if (this.requiereFrio && !c.frio) return 'Sin cámara de frío';
    return 'Disponible';
  }

  elegir(c: Camion) {
    if (this.asignado() || !this.apto(c)) return;
    this.placaSel.set(c.placa);
  }

  asignar() {
    if (this.puedeAsignar()) this.asignado.set(true);
  }

  despachar() {
    this.despachado.set(true);
    this.salida.set(new Date());
    this.avance.set(1);
  }

  avanzar() {
    if (this.avance() < this.puntos.length) this.avance.update((a) => a + 1);
  }

  hora(min: number): string {
    const s = this.salida();
    if (!s) return '--:--';
    return new Date(s.getTime() + min * 60000).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }
}
