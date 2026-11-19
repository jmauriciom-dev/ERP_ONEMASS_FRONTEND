import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import {
  SolicitudPedido,
  SolicitudPedidoLista,
} from '../../../../core/models/compras/solicitud-pedido';
import { AuthService } from '../../../../core/services/auth';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import {
  MENSAJE_SESION_EXPIRADA,
  mensajeErrorSolicitudPedido,
} from '../../../../core/utils/mensaje-error-solicitud-pedido';

@Component({
  selector: 'app-autorizacion-solicitudes',
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './autorizacion-solicitudes.html',
  styleUrl: './autorizacion-solicitudes.css',
})
export class AutorizacionSolicitudes implements OnInit {
  private readonly servicio = inject(SolicitudPedidoService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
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

  tieneRolAutorizador = computed(() =>
    this.auth.tieneRol('JEFATURA_AREA', ROL_GENERAL_PRUEBAS),
  );
  asignacionTerritorial = computed(() => {
    const sucursalId = this.detalle()?.sucursalId;
    return sucursalId == null
      ? null
      : this.auth.sucursales().find(sucursal => sucursal.sucursalId === sucursalId) ?? null;
  });
  puedeOperarSolicitud = computed(() => {
    const solicitud = this.detalle();
    return !!solicitud &&
      solicitud.estado === 'PENDIENTE_AUTORIZACION' &&
      this.tieneRolAutorizador() &&
      this.asignacionTerritorial()?.puedeOperar === true;
  });
  soloConsultaTerritorial = computed(
    () => !!this.detalle() && this.asignacionTerritorial()?.puedeConsultar === true &&
      this.asignacionTerritorial()?.puedeOperar === false,
  );
  puedeRechazar = computed(
    () =>
      this.motivo().trim().length >= 10 &&
      this.puedeOperarSolicitud() &&
      !this.procesando() &&
      !this.resultado(),
  );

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
        this.manejarError(err, 'No se pudieron cargar las solicitudes pendientes.');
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
        this.manejarError(err, 'No se pudo cargar la solicitud.');
        this.cargandoDetalle.set(false);
      },
    });
  }

  aprobar(): void {
    const id = this.seleccionadaId();
    if (id === null || this.procesando() || this.resultado()) return;
    if (this.detalle()?.estado !== 'PENDIENTE_AUTORIZACION') {
      this.error.set('La solicitud ya no está pendiente de autorización.');
      return;
    }
    if (!this.puedeOperarSolicitud()) {
      this.error.set(this.mensajeBloqueoTerritorial());
      return;
    }

    this.procesando.set(true);
    this.error.set(null);

    this.servicio.aprobar(id).subscribe({
      next: (s) => this.alTerminar(s),
      error: (err) => this.alFallar(err, 'No se pudo aprobar la solicitud.'),
    });
  }

  rechazar(): void {
    const id = this.seleccionadaId();
    if (id === null || this.procesando() || this.resultado()) return;
    if (this.detalle()?.estado !== 'PENDIENTE_AUTORIZACION') {
      this.error.set('La solicitud ya no está pendiente de autorización.');
      return;
    }
    if (!this.puedeOperarSolicitud()) {
      this.error.set(this.mensajeBloqueoTerritorial());
      return;
    }
    if (this.motivo().trim().length < 10) return;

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
    this.manejarError(err, defecto);
    this.procesando.set(false);
  }

  mensajeBloqueoTerritorial(): string {
    const solicitud = this.detalle();
    if (solicitud?.sucursalId === null || solicitud?.sucursalId === undefined) {
      return 'Solicitud histórica sin sucursal. Solo lectura.';
    }
    if (this.soloConsultaTerritorial()) {
      return 'La sucursal seleccionada está disponible solo para consulta.';
    }
    return 'No tiene permiso para operar en la sucursal seleccionada.';
  }

  private manejarError(err: unknown, defecto: string): void {
    if (err instanceof HttpErrorResponse && err.status === 401) {
      this.error.set(MENSAJE_SESION_EXPIRADA);
      this.auth.salir().subscribe(() => void this.router.navigate(['/']));
      return;
    }
    this.error.set(mensajeErrorSolicitudPedido(err, defecto));
  }
}
