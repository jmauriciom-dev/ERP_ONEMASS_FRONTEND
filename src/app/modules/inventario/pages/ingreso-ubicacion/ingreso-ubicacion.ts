import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_CONFIG } from '../../../../core/config/api.config';

interface LineaIngreso {
  ordenIngresoDetalleId: number;
  sku: string;
  producto: string;
  codigoLote: string;
  fechaVencimiento: string;
  cantidadAceptada: number;
  condicionAlmacenamiento: string;
}

interface OrdenIngreso {
  ordenIngresoId: number;
  numeroOrdenIngreso: string;
  numeroOrdenCompra: string;
  proveedor: string;
  almacenId: number;
  almacen: string;
  lineas: LineaIngreso[];
}

interface Ubicacion {
  id: number;
  zona: string;
  condicionAmbiente: string;
  codigoUbicacion: string;
  bloqueadoParaConteo: boolean;
  stockFisico: number;
}

@Component({
  selector: 'app-ingreso-ubicacion',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './ingreso-ubicacion.html',
  styleUrl: './ingreso-ubicacion.css',
})
export class IngresoUbicacion implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = API_CONFIG.baseUrl;

  readonly ordenes = signal<OrdenIngreso[]>([]);
  readonly ordenSeleccionada = signal<OrdenIngreso | null>(null);
  readonly ubicaciones = signal<Ubicacion[]>([]);
  readonly asignaciones = signal<Record<number, number>>({});
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly exito = signal('');

  ngOnInit(): void { this.cargarOrdenes(); }

  cargarOrdenes(): void {
    this.cargando.set(true);
    this.error.set('');
    this.http.get<OrdenIngreso[]>(`${this.api}/inventario/ordenes-pendientes`).subscribe({
      next: ordenes => {
        this.ordenes.set(ordenes);
        this.cargando.set(false);
      },
      error: err => {
        this.error.set(err.error?.mensaje || 'No se pudieron cargar las órdenes de ingreso.');
        this.cargando.set(false);
      },
    });
  }

  seleccionarOrden(valor: string): void {
    const orden = this.ordenes().find(o => o.ordenIngresoId === Number(valor)) ?? null;
    this.ordenSeleccionada.set(orden);
    this.ubicaciones.set([]);
    this.asignaciones.set({});
    this.error.set('');
    this.exito.set('');
    if (!orden) return;
    this.http.get<Ubicacion[]>(`${this.api}/almacenes/${orden.almacenId}/ubicaciones`).subscribe({
      next: ubicaciones => this.ubicaciones.set(ubicaciones),
      error: err => this.error.set(err.error?.mensaje || 'No se pudieron cargar las ubicaciones del almacén.'),
    });
  }

  ubicacionesPara(linea: LineaIngreso): Ubicacion[] {
    const condicion = linea.condicionAlmacenamiento.trim().toUpperCase();
    return this.ubicaciones().filter(u =>
      !u.bloqueadoParaConteo && u.condicionAmbiente.trim().toUpperCase() === condicion,
    );
  }

  asignar(lineaId: number, valor: string): void {
    this.asignaciones.update(actual => ({ ...actual, [lineaId]: Number(valor) }));
  }

  puedeUbicar(): boolean {
    const orden = this.ordenSeleccionada();
    return !!orden && !this.guardando() && orden.lineas.length > 0 &&
      orden.lineas.every(l => this.ubicacionesPara(l).some(u => u.id === this.asignaciones()[l.ordenIngresoDetalleId]));
  }

  confirmar(): void {
    const orden = this.ordenSeleccionada();
    if (!orden || !this.puedeUbicar()) return;
    this.guardando.set(true);
    this.error.set('');
    this.http.post<{ mensaje: string }>(`${this.api}/almacenes/ubicar-mercaderia`, {
      ordenIngresoId: orden.ordenIngresoId,
      lineas: orden.lineas.map(l => ({
        ordenIngresoDetalleId: l.ordenIngresoDetalleId,
        ubicacionAnaquelId: this.asignaciones()[l.ordenIngresoDetalleId],
      })),
    }).subscribe({
      next: res => {
        this.exito.set(res.mensaje || 'Orden ubicada y registrada en Kardex.');
        this.ordenSeleccionada.set(null);
        this.ubicaciones.set([]);
        this.asignaciones.set({});
        this.guardando.set(false);
        this.cargarOrdenes();
      },
      error: err => {
        this.error.set(err.error?.mensaje || 'No se pudo ubicar la orden de ingreso.');
        this.guardando.set(false);
      },
    });
  }
}
