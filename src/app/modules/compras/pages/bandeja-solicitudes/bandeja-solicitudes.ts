import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export type EstadoSolicitud =
  | 'Pendiente de autorización'
  | 'Rechazada'
  | 'Aprobada'
  | 'En cotización'
  | 'Con orden de compra';

export interface FilaSolicitud {
  codigo: string;
  fecha: string;
  area: string;
  tipo: 'Material' | 'Servicio';
  items: number;
  estado: EstadoSolicitud;
}

@Component({
  selector: 'app-bandeja-solicitudes',
  imports: [RouterLink],
  templateUrl: './bandeja-solicitudes.html',
  styleUrl: './bandeja-solicitudes.css',
})
export class BandejaSolicitudes {
  estados: ('Todas' | EstadoSolicitud)[] = [
    'Todas',
    'Pendiente de autorización',
    'Rechazada',
    'Aprobada',
    'En cotización',
    'Con orden de compra',
  ];

  filtro = signal<'Todas' | EstadoSolicitud>('Todas');

  private base: FilaSolicitud[] = [
    { codigo: 'SP-2026-0013', fecha: '28/10/2026', area: 'Sistemas', tipo: 'Material', items: 2, estado: 'Pendiente de autorización' },
    { codigo: 'SP-2026-0012', fecha: '27/10/2026', area: 'Almacén CEDI', tipo: 'Material', items: 3, estado: 'Pendiente de autorización' },
    { codigo: 'SP-2026-0011', fecha: '26/10/2026', area: 'Mantenimiento', tipo: 'Servicio', items: 1, estado: 'Rechazada' },
    { codigo: 'SP-2026-0010', fecha: '23/10/2026', area: 'Almacén CEDI', tipo: 'Material', items: 2, estado: 'Aprobada' },
    { codigo: 'SP-2026-0009', fecha: '22/10/2026', area: 'Almacén CEDI', tipo: 'Material', items: 2, estado: 'Aprobada' },
    { codigo: 'SP-2026-0007', fecha: '20/10/2026', area: 'Sistemas', tipo: 'Material', items: 1, estado: 'En cotización' },
    { codigo: 'SP-2026-0008', fecha: '15/10/2026', area: 'Almacén CEDI', tipo: 'Material', items: 4, estado: 'Con orden de compra' },
  ];

  filas = computed(() =>
    this.filtro() === 'Todas' ? this.base : this.base.filter((f) => f.estado === this.filtro())
  );

  cantidad(e: 'Todas' | EstadoSolicitud): number {
    return e === 'Todas' ? this.base.length : this.base.filter((f) => f.estado === e).length;
  }

  claseEstado(e: EstadoSolicitud): string {
    switch (e) {
      case 'Pendiente de autorización': return 'pendiente';
      case 'Rechazada': return 'rechazada';
      case 'Aprobada': return 'aprobada';
      case 'En cotización': return 'cotizacion';
      default: return 'oc';
    }
  }
}
