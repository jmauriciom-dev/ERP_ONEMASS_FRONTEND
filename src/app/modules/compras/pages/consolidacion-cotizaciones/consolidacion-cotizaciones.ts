import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface ItemConsolidar {
  codigo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
}

export interface SolAprobada {
  codigo: string;
  area: string;
  items: ItemConsolidar[];
}

export interface Proveedor {
  id: string;
  nombre: string;
  ruc: string;
  rubro: string;
}

@Component({
  selector: 'app-consolidacion-cotizaciones',
  imports: [RouterLink],
  templateUrl: './consolidacion-cotizaciones.html',
  styleUrl: './consolidacion-cotizaciones.css',
})
export class ConsolidacionCotizaciones {
  minimoProveedores = 3;

  aprobadas: SolAprobada[] = [
    {
      codigo: 'SP-2026-0009', area: 'Almacén CEDI',
      items: [
        { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 120 },
        { codigo: 'MAT-004', descripcion: 'Detergente Bolívar 800 g', unidad: 'Caja', cantidad: 80 },
      ],
    },
    {
      codigo: 'SP-2026-0010', area: 'Almacén CEDI',
      items: [
        { codigo: 'MAT-001', descripcion: 'Aceite Primor 1 L', unidad: 'Caja', cantidad: 200 },
        { codigo: 'MAT-002', descripcion: 'Arroz Costeño 750 g', unidad: 'Saco', cantidad: 300 },
      ],
    },
  ];

  proveedores: Proveedor[] = [
    { id: 'P1', nombre: 'Distribuidora Lima Sur SAC', ruc: '20601234501', rubro: 'Abarrotes' },
    { id: 'P2', nombre: 'Comercial Andina EIRL', ruc: '20601234502', rubro: 'Abarrotes y limpieza' },
    { id: 'P3', nombre: 'Importaciones Pacífico SAC', ruc: '20601234503', rubro: 'Abarrotes' },
    { id: 'P4', nombre: 'Mayorista Norte SRL', ruc: '20601234504', rubro: 'Limpieza' },
    { id: 'P5', nombre: 'Suministros del Centro SAC', ruc: '20601234505', rubro: 'General' },
  ];

  solSel = signal<string[]>([]);
  provSel = signal<string[]>([]);
  solicitadas = signal(false);

  // Consolidar solicitudes: suma las cantidades por ítem
  consolidado = computed(() => {
    const mapa = new Map<string, ItemConsolidar>();
    for (const s of this.aprobadas) {
      if (!this.solSel().includes(s.codigo)) continue;
      for (const i of s.items) {
        const previo = mapa.get(i.codigo);
        mapa.set(i.codigo, previo ? { ...previo, cantidad: previo.cantidad + i.cantidad } : { ...i });
      }
    }
    return [...mapa.values()];
  });

  faltan = computed(() => Math.max(0, this.minimoProveedores - this.provSel().length));
  puedeSolicitar = computed(() => this.solSel().length > 0 && this.provSel().length >= this.minimoProveedores);

  toggleSol(codigo: string) {
    this.solSel.update((l) => (l.includes(codigo) ? l.filter((x) => x !== codigo) : [...l, codigo]));
    this.solicitadas.set(false);
  }

  toggleProv(id: string) {
    this.provSel.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
    this.solicitadas.set(false);
  }

  solicitar() {
    if (this.puedeSolicitar()) this.solicitadas.set(true);
  }
}
