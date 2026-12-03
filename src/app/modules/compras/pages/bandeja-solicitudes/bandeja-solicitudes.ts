import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

import {
  claseEstado,
  ESTADOS_SOLICITUD,
  etiquetaEstado,
} from '../../../../core/models/compras/estados-compras';
import { SolicitudPedidoLista } from '../../../../core/models/compras/solicitud-pedido';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { descargarSolicitudPedidoPdf, verSolicitudPedidoPdf } from '../../../../core/utils/solicitud-pedido-pdf';
import { SOLICITUDES_PERSONALES } from '../../../../core/config/solicitudes.config';
import { AuthService } from '../../../../core/services/auth';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import {
  MENSAJE_SESION_EXPIRADA,
  mensajeErrorSolicitudPedido,
} from '../../../../core/utils/mensaje-error-solicitud-pedido';

@Component({
  selector: 'app-bandeja-solicitudes',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './bandeja-solicitudes.html',
  styleUrl: './bandeja-solicitudes.css',
})
export class BandejaSolicitudes implements OnInit {
  readonly personal = inject(SOLICITUDES_PERSONALES);
  readonly rutaNueva = this.personal ? '/solicitudes-compra/nueva' : '/compras/solicitudes/nueva';
  private readonly servicio = inject(SolicitudPedidoService);
  readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly recargar$ = new Subject<number | null>();
  readonly puedeSolicitar = () => this.auth.tieneRol('SOLICITANTE_AREA', ROL_GENERAL_PRUEBAS);
  readonly puedeAutorizar = () => this.auth.tieneRol('JEFATURA_AREA', ROL_GENERAL_PRUEBAS);
  readonly puedeCotizar = () => this.auth.tieneRol('ANALISTA_COMPRAS', ROL_GENERAL_PRUEBAS);

  readonly estados = ESTADOS_SOLICITUD;
  readonly filtros = [{ valor: 'TODAS', etiqueta: 'Todas', clase: '' }, ...ESTADOS_SOLICITUD];

  filtro = signal('TODAS');
  busqueda = signal('');
  pagina = signal(1);
  readonly porPagina = 8;
  solicitudes = signal<SolicitudPedidoLista[]>([]);
  cargando = signal(true);
  error = signal<string | null>(null);

  coincidencias = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return this.solicitudes().filter(s =>
      `${s.numero} ${s.areaSolicitante} ${s.tipo}`.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(texto)
    );
  });

  filas = computed(() =>
    this.filtro() === 'TODAS'
      ? this.coincidencias()
      : this.coincidencias().filter((s) => s.estado === this.filtro())
  );
  totalPaginas = computed(() => Math.max(1, Math.ceil(this.filas().length / this.porPagina)));
  paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  filasPagina = computed(() => this.filas().slice(
    (this.paginaActual() - 1) * this.porPagina, this.paginaActual() * this.porPagina
  ));
  desde = computed(() => this.filas().length ? (this.paginaActual() - 1) * this.porPagina + 1 : 0);
  hasta = computed(() => Math.min(this.paginaActual() * this.porPagina, this.filas().length));

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(1);
  }

  filtrar(estado: string): void {
    this.filtro.set(estado);
    this.pagina.set(1);
  }

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando.set(true);
          this.error.set(null);
          this.solicitudes.set([]);
          this.pagina.set(1);
        }),
        switchMap((sucursalId) =>
          this.servicio.listar(undefined, sucursalId).pipe(
            catchError((err) => {
              this.manejarError(err, 'No se pudieron cargar las solicitudes.');
              this.cargando.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((datos) => {
        const sucId = this.personal
          ? this.sucursalContext.sucursalActivaId()
          : this.sucursalContext.sucursalConsultaEfectivaId();
        const filtradas =
          sucId != null
            ? datos.filter((s) => s.sucursalId === null || s.sucursalId === sucId)
            : datos;
        this.solicitudes.set(filtradas);
        this.cargando.set(false);
      });

    this.sucursalContext
      .alcanceConsulta$(this.personal ? 'POR_SUCURSAL' : 'LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  cargar(): void {
    const sucId = this.personal
      ? this.sucursalContext.sucursalActivaId()
      : this.sucursalContext.sucursalConsultaEfectivaId();
    this.recargar$.next(sucId);
  }

  cantidad(valor: string): number {
    return valor === 'TODAS'
      ? this.coincidencias().length
      : this.coincidencias().filter((s) => s.estado === valor).length;
  }

  etiqueta(estado: string): string {
    return etiquetaEstado(this.estados, estado);
  }

  clase(estado: string): string {
    return claseEstado(this.estados, estado);
  }

  puedeCorregirSolicitud(solicitud: SolicitudPedidoLista): boolean {
    if (
      solicitud.estado !== 'RECHAZADA' ||
      solicitud.sucursalId === null ||
      !this.puedeSolicitar() ||
      (!this.auth.tieneRol(ROL_GENERAL_PRUEBAS) &&
        solicitud.creadoPorUsuarioId !== this.auth.usuario()?.usuarioId)
    ) {
      return false;
    }
    return this.auth.sucursales().some(
      sucursal => sucursal.sucursalId === solicitud.sucursalId && sucursal.puedeOperar,
    );
  }

  esSoloConsulta(solicitud: SolicitudPedidoLista): boolean {
    if (solicitud.sucursalId === null) return false;
    return this.auth.sucursales().some(
      sucursal =>
        sucursal.sucursalId === solicitud.sucursalId &&
        sucursal.puedeConsultar &&
        !sucursal.puedeOperar,
    );
  }

  pdf(id: number, descargar = false): void {
    const ventana = descargar ? null : window.open('', '_blank');
    if (!descargar && !ventana) { this.error.set('Permite las ventanas emergentes para ver el PDF.'); return; }
    if (ventana) ventana.document.body.textContent = 'Cargando solicitud...';
    this.servicio.obtener(id).subscribe({
      next: solicitud => void (descargar ? descargarSolicitudPedidoPdf(solicitud) : verSolicitudPedidoPdf(solicitud, ventana))
        .catch(e => this.manejarError(e, 'No se pudo generar el PDF.')),
      error: err => { ventana?.close(); this.manejarError(err, 'No se pudo cargar la solicitud para el PDF.'); },
    });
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
