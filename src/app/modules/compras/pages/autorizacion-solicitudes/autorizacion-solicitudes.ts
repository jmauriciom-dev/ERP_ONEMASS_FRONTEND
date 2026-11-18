import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  SolicitudPedido,
  SolicitudPedidoLista,
} from '../../../../core/models/compras/solicitud-pedido';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { mensajeDeError } from '../../../../core/utils/mensaje-error';

@Component({
  selector: 'app-autorizacion-solicitudes',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './autorizacion-solicitudes.html',
  styleUrl: './autorizacion-solicitudes.css',
})
export class AutorizacionSolicitudes implements OnInit {
  private readonly servicio = inject(SolicitudPedidoService);
  private readonly ruta = inject(ActivatedRoute);
  private seleccionInicialPendiente = true;

  pendientes = signal<SolicitudPedidoLista[]>([]);
  busqueda = signal('');
  visibles = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    return this.pendientes().filter(s => `${s.numero} ${s.areaSolicitante}`.toLocaleLowerCase().includes(texto));
  });
  cargando = signal(true);

  seleccionadaId = signal<number | null>(null);
  detalle = signal<SolicitudPedido | null>(null);
  cargandoDetalle = signal(false);

  motivo = signal('');
  procesando = signal(false);
  resultado = signal<SolicitudPedido | null>(null); // decisión ya tomada sobre la solicitud abierta
  error = signal<string | null>(null);

  puedeRechazar = computed(() => this.motivo().trim().length >= 10 && !this.procesando());

  ngOnInit(): void {
    this.cargarPendientes();
  }

  cargarPendientes(): void {
    this.cargando.set(true);

    this.servicio.listar('PENDIENTE_AUTORIZACION').subscribe({
      next: (datos) => {
        this.pendientes.set(datos);
        this.cargando.set(false);
        if (this.seleccionInicialPendiente) {
          this.seleccionInicialPendiente = false;
          const id = Number(this.ruta.snapshot.queryParamMap.get('id'));
          if (datos.some(s => s.id === id)) this.seleccionar(id);
        }
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudieron cargar las solicitudes pendientes.'));
        this.cargando.set(false);
      },
    });
  }

  seleccionar(id: number): void {
    if (this.procesando()) return;
    this.seleccionadaId.set(id);
    this.detalle.set(null);
    this.resultado.set(null);
    this.motivo.set('');
    this.error.set(null);
    this.cargandoDetalle.set(true);

    this.servicio.obtener(id).subscribe({
      next: (s) => {
        if (this.seleccionadaId() !== id) return;
        this.detalle.set(s);
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        if (this.seleccionadaId() !== id) return;
        this.error.set(mensajeDeError(err, 'No se pudo cargar la solicitud.'));
        this.cargandoDetalle.set(false);
      },
    });
  }

  aprobar(): void {
    const id = this.seleccionadaId();
    if (id === null || this.procesando() || this.resultado() || this.detalle()?.estado !== 'PENDIENTE_AUTORIZACION') return;

    this.procesando.set(true);
    this.error.set(null);

    this.servicio.aprobar(id).subscribe({
      next: (s) => this.alTerminar(s),
      error: (err) => this.alFallar(err, 'No se pudo aprobar la solicitud.'),
    });
  }

  rechazar(): void {
    const id = this.seleccionadaId();
    if (id === null || !this.puedeRechazar() || this.resultado() || this.detalle()?.estado !== 'PENDIENTE_AUTORIZACION') return;

    this.procesando.set(true);
    this.error.set(null);

    this.servicio.rechazar(id, this.motivo().trim()).subscribe({
      next: (s) => this.alTerminar(s),
      error: (err) => this.alFallar(err, 'No se pudo rechazar la solicitud.'),
    });
  }

  private alTerminar(s: SolicitudPedido): void {
    this.resultado.set(s);
    this.procesando.set(false);
    this.cargarPendientes(); // la solicitud decidida sale de la lista
  }

  private alFallar(err: unknown, defecto: string): void {
    this.error.set(mensajeDeError(err, defecto));
    this.procesando.set(false);
  }
}
