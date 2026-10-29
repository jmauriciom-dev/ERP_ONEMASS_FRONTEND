import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface ItemSolicitud {
  descripcion: string;
  unidad: string;
  cantidad: number;
}

export interface SolPendiente {
  codigo: string;
  fecha: string;
  area: string;
  solicitante: string;
  items: ItemSolicitud[];
}

@Component({
  selector: 'app-autorizacion-solicitudes',
  imports: [FormsModule, RouterLink],
  templateUrl: './autorizacion-solicitudes.html',
  styleUrl: './autorizacion-solicitudes.css',
})
export class AutorizacionSolicitudes {
  pendientes: SolPendiente[] = [
    {
      codigo: 'SP-2026-0012', fecha: '27/10/2026', area: 'Almacén CEDI', solicitante: 'Jefe de Almacén',
      items: [
        { descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 100 },
        { descripcion: 'Atún Florida 170 g', unidad: 'Caja', cantidad: 150 },
        { descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 100 },
      ],
    },
    {
      codigo: 'SP-2026-0013', fecha: '28/10/2026', area: 'Sistemas', solicitante: 'Jefe de Sistemas',
      items: [
        { descripcion: 'Disco duro 1 TB', unidad: 'Unidad', cantidad: 6 },
        { descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 20 },
      ],
    },
  ];

  codigoSel = signal('');
  motivo = signal('');
  decisiones = signal<Record<string, 'Aprobada' | 'Rechazada'>>({});
  rechazos = signal<Record<string, string>>({});

  sel = computed(() => this.pendientes.find((p) => p.codigo === this.codigoSel()) ?? null);
  puedeRechazar = computed(() => this.motivo().trim().length >= 10);

  seleccionar(codigo: string) {
    this.codigoSel.set(codigo);
    this.motivo.set('');
  }

  aprobar() {
    const c = this.codigoSel();
    if (!c) return;
    this.decisiones.update((d) => ({ ...d, [c]: 'Aprobada' }));
  }

  rechazar() {
    const c = this.codigoSel();
    if (!c || !this.puedeRechazar()) return;
    this.decisiones.update((d) => ({ ...d, [c]: 'Rechazada' }));
    this.rechazos.update((r) => ({ ...r, [c]: this.motivo().trim() }));
  }
}
