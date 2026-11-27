import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  DecisionSolicitudAccion,
  SolicitudEgresoDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  ErrorFinanzasService,
  IngresosEgresosTesoreriaService,
} from '../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { exportarTablaCsv } from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-aprobaciones-egreso',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './aprobaciones-egreso.html',
})
export class AprobacionesEgreso implements OnInit {
  private readonly tesoreriaService = inject(IngresosEgresosTesoreriaService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly rolesDecidir = [...MATRIZ_ACCESO_FASE3.SOLICITUDES_EGRESO_DECIDIR];

  solicitudes: SolicitudEgresoDto[] = [];
  sucursales: SucursalCatalogo[] = [];
  seleccionada: SolicitudEgresoDto | null = null;

  filtroEstado = 'EnAprobacion';
  busqueda = '';
  cargando = false;
  procesando = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  decision: DecisionSolicitudAccion = 'APROBAR';
  comentario = '';
  confirmandoDecision = false;

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => this.confirmandoDecision && !this.procesando,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.solicitudes = [];
          this.seleccionada = null;
          this.confirmandoDecision = false;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            solicitudes: this.tesoreriaService
              .listarSolicitudesEgreso(sucursalId)
              .pipe(catchError(() => of([]))),
            sucursales: this.catalogosService.sucursales().pipe(catchError(() => of([]))),
          }).pipe(
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.solicitudes = res.solicitudes;
          this.sucursales = res.sucursales;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  get usuarioActualId(): number | null {
    return this.auth.usuario()?.usuarioId ?? null;
  }

  get bloqueadoPorSod(): boolean {
    if (!this.seleccionada || !this.usuarioActualId) return false;
    return this.seleccionada.solicitanteUsuarioId === this.usuarioActualId;
  }

  get comentarioObligatorioFaltante(): boolean {
    return this.decision !== 'APROBAR' && this.comentario.trim().length < 3;
  }

  get puedeDecidirSeleccionada(): boolean {
    return Boolean(
      this.seleccionada &&
        this.seleccionada.estado === 'EnAprobacion' &&
        !this.bloqueadoPorSod &&
        !this.comentarioObligatorioFaltante &&
        !this.procesando,
    );
  }

  get solicitudesFiltradas(): SolicitudEgresoDto[] {
    const q = this.busqueda.trim().toLowerCase();
    return this.solicitudes.filter((s) => {
      if (this.filtroEstado && s.estado !== this.filtroEstado) return false;
      if (q) {
        const txt = `${s.codigo} ${s.beneficiarioNombre} ${s.categoriaNombre} ${s.concepto}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  cargar(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  seleccionar(sol: SolicitudEgresoDto): void {
    this.confirmandoDecision = false;
    this.comentario = '';
    this.decision = 'APROBAR';
    this.errorConcurrencia = false;
    this.tesoreriaService.obtenerSolicitudEgresoPorId(sol.solicitudEgresoId).subscribe({
      next: (det) => {
        this.seleccionada = det;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });
  }

  prepararDecision(accion: DecisionSolicitudAccion): void {
    this.decision = accion;
    this.mensajeError = '';
    if (this.bloqueadoPorSod) {
      this.mensajeError =
        'Separación de funciones: no puedes decidir una solicitud creada por ti mismo.';
      return;
    }
    if (accion !== 'APROBAR' && this.comentario.trim().length < 3) {
      this.mensajeError = 'El comentario es obligatorio para observar o rechazar una solicitud.';
      return;
    }
    this.confirmandoDecision = true;
  }

  ejecutarDecision(): void {
    if (!this.seleccionada || !this.puedeDecidirSeleccionada) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .decidirSolicitudEgreso(this.seleccionada.solicitudEgresoId, {
        rowVersion: this.seleccionada.rowVersion,
        decision: this.decision,
        comentario: this.comentario.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoDecision = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.solicitudes = this.solicitudes.map((s) =>
            s.solicitudEgresoId === actualizada.solicitudEgresoId ? actualizada : s,
          );
          this.seleccionada = actualizada;
          this.comentario = '';
          this.mensajeExito = `Solicitud ${actualizada.codigo} actualizada a estado ${actualizada.estado}.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  nombreSucursal(id: number): string {
    return this.sucursales.find((s) => s.id === id)?.codigo ?? `#${id}`;
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fecha', 'Sucursal', 'Beneficiario', 'Categoría', 'Importe', 'Moneda', 'Estado'],
      this.solicitudesFiltradas.map((s) => [
        s.codigo,
        s.fechaSolicitud,
        this.nombreSucursal(s.sucursalId),
        s.beneficiarioNombre,
        s.categoriaNombre,
        s.importeSolicitado.toFixed(2),
        s.monedaCodigo,
        s.estado,
      ]),
      'aprobaciones-egreso.csv',
    );
  }
}
