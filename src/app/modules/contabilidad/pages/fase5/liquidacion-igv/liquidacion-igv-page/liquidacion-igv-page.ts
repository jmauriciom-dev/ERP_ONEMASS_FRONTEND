import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../../core/services/sucursal-context.service';
import { MATRIZ_ACCESO_FASE5C } from '../../../../../../core/config/acceso.config';
import {
  CuentaContableDto,
  DocumentoIgvDetalleDto,
  LiquidacionMensualIgvDto,
  ParametrizacionIgvDto,
  PrevalidacionLiquidacionIgvDto,
  SimulacionLiquidacionIgvDto,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import {
  AsientosContablesService,
  ContextoSucursalFinanzasService,
  CuentasContablesService,
  ErrorFinanzasService,
  LiquidacionIgvService,
} from '../../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import { formatearFechaPeru } from '../../../../../../shared/utils/asientos-manuales.util';
import {
  badgeEstadoFase5,
  descargarArchivoBlob,
  usuarioTienePermisoFase5,
} from '../../../../../../shared/utils/contabilidad-fase5.util';
import { fechaHoyIso } from '../../../../../../shared/utils/finanzas-fase3.util';

export type TabLiquidacionIgv = 'bandeja' | 'parametrizacion';

@Component({
  selector: 'app-liquidacion-igv-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './liquidacion-igv-page.html',
  styleUrl: './liquidacion-igv-page.css',
})
export class LiquidacionIgvPage implements OnInit {
  private readonly igvService = inject(LiquidacionIgvService);
  private readonly cuentasService = inject(CuentasContablesService);
  private readonly asientosService = inject(AsientosContablesService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargarTodo$ = new Subject<void>();
  private readonly consultarLiqs$ = new Subject<void>();

  readonly rolesOperacion = [...MATRIZ_ACCESO_FASE5C.IGV_OPERACION];
  readonly rolesParametrizacion = [...MATRIZ_ACCESO_FASE5C.IGV_PARAMETRIZACION];
  readonly rolesCierre = [...MATRIZ_ACCESO_FASE5C.IGV_CIERRE];
  readonly rolesReapertura = [...MATRIZ_ACCESO_FASE5C.IGV_REAPERTURA];
  readonly badgeEstado = badgeEstadoFase5;
  readonly formatearFecha = formatearFechaPeru;

  tabActivo: TabLiquidacionIgv = 'bandeja';
  cargando = false;
  procesandoAccion = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;
  requiereRecarga = false;

  cuentasMovimiento: CuentaContableDto[] = [];
  parametrizaciones: ParametrizacionIgvDto[] = [];
  mostrarFormParam = false;
  paramEditandoId: number | null = null;
  paramForm = this.crearParamDefault();

  anioConsulta = new Date().getFullYear();
  mesConsulta = new Date().getMonth() + 1;
  sucursalFiltroId: number | null = null;
  estadoFiltro = '';

  prevalidacion: PrevalidacionLiquidacionIgvDto | null = null;
  simulacion: SimulacionLiquidacionIgvDto | null = null;
  liquidaciones: LiquidacionMensualIgvDto[] = [];
  liquidacionSeleccionada: LiquidacionMensualIgvDto | null = null;
  docsIncluidos: DocumentoIgvDetalleDto[] = [];
  docsObservados: DocumentoIgvDetalleDto[] = [];

  // Modales Reabrir / Revertir
  modalModo: 'reabrir' | 'revertir' | null = null;
  modalMotivo = '';
  modalFecha = fechaHoyIso();
  private focoPrevio: HTMLElement | null = null;
  @ViewChild('dialogIgvCard') dialogIgvCard?: ElementRef<HTMLElement>;

  get sucursalesDisponibles() {
    return this.contextoSucursal.sucursales();
  }

  get puedeVerConsolidado(): boolean {
    return this.sucursalContext.puedeUsarModoConsolidado();
  }

  get puedeOperar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesOperacion);
  }

  get puedeParametrizar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesParametrizacion);
  }

  get puedeCerrar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesCierre);
  }

  get puedeReabrir(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesReapertura);
  }

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => (this.mostrarFormParam || this.modalModo !== null) && !this.procesandoAccion,
      this.destroyRef,
    );

    this.consultarLiqs$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = null;
          this.liquidaciones = [];
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.igvService
            .listarLiquidaciones({
              anio: this.anioConsulta,
              sucursalId: this.sucursalFiltroId,
              estado: this.estadoFiltro || null,
            })
            .pipe(
              catchError((err) => {
                this.manejarError(err);
                return EMPTY;
              }),
              finalize(() => {
                this.cargando = false;
                this.cdr.detectChanges();
              }),
            ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        this.liquidaciones = list;
        this.cdr.detectChanges();
      });

    this.recargarTodo$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = null;
          this.requiereRecarga = false;
          this.liquidaciones = [];
          this.prevalidacion = null;
          this.simulacion = null;
          this.liquidacionSeleccionada = null;
          this.docsIncluidos = [];
          this.docsObservados = [];
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          forkJoin({
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            params: this.igvService.listarParametrizaciones().pipe(catchError(() => of([]))),
            liqs: this.igvService
              .listarLiquidaciones({
                anio: this.anioConsulta,
                sucursalId: this.sucursalFiltroId,
                estado: this.estadoFiltro || null,
              })
              .pipe(catchError(() => of([]))),
          }).pipe(
            catchError((err) => {
              this.manejarError(err);
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.cuentasMovimiento = res.cuentas.filter((c) => c.habilitado && c.permiteMovimiento);
        this.parametrizaciones = res.params;
        this.liquidaciones = res.liqs;
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.sucursalFiltroId = ctx.sucursalId;
        this.recargarTodo$.next();
      });
  }

  cargarTodo(): void {
    this.recargarTodo$.next();
  }

  consultarLiquidaciones(): void {
    this.consultarLiqs$.next();
  }

  ejecutarPrevalidacion(): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.igvService
      .obtenerPrevalidacion(this.anioConsulta, this.mesConsulta, this.sucursalFiltroId)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (pre) => {
          this.prevalidacion = pre;
        },
        error: (err) => this.manejarError(err),
      });
  }

  ejecutarSimulacion(): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.igvService
      .simular({
        anio: Number(this.anioConsulta),
        mes: Number(this.mesConsulta),
        sucursalId: this.sucursalFiltroId,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (sim) => {
          this.simulacion = sim;
        },
        error: (err) => this.manejarError(err),
      });
  }

  generarLiquidacionMensual(): void {
    if (this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    this.igvService
      .generarLiquidacion({
        anio: Number(this.anioConsulta),
        mes: Number(this.mesConsulta),
        sucursalId: this.sucursalFiltroId,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (liq) => {
          this.mensajeExito = `Liquidación IGV ${liq.mes}/${liq.anio} generada (${liq.estado}).`;
          this.verDetalleLiquidacion(liq);
          this.consultarLiquidaciones();
        },
        error: (err) => this.manejarError(err),
      });
  }

  verDetalleLiquidacion(liq: LiquidacionMensualIgvDto): void {
    this.liquidacionSeleccionada = liq;
    this.cargando = true;
    forkJoin({
      incluidos: this.igvService
        .listarDocumentosIncluidos(liq.liquidacionMensualIgvId)
        .pipe(catchError(() => of([]))),
      observados: this.igvService
        .listarDocumentosObservados(liq.liquidacionMensualIgvId)
        .pipe(catchError(() => of([]))),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe(({ incluidos, observados }) => {
        this.docsIncluidos = incluidos;
        this.docsObservados = observados;
      });
  }

  generarAsientoIgv(liq: LiquidacionMensualIgvDto): void {
    if (this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.igvService
      .generarAsiento(liq.liquidacionMensualIgvId, liq.rowVersion)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.liquidacionSeleccionada = resp;
          this.mensajeExito = `${resp.tipoResultado || 'OK'}: ${resp.mensaje || 'Asiento de IGV generado.'}`;
          this.consultarLiquidaciones();
        },
        error: (err) => this.manejarError(err),
      });
  }

  contabilizarAsientoRelacionado(liq: LiquidacionMensualIgvDto): void {
    if (!liq.asientoContableId || this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.asientosService.obtenerPorId(liq.asientoContableId).subscribe({
      next: (asiento) => {
        this.asientosService
          .contabilizar(asiento.asientoContableId, { rowVersion: asiento.rowVersion })
          .pipe(
            finalize(() => {
              this.procesandoAccion = false;
              this.cdr.detectChanges();
            }),
          )
          .subscribe({
            next: (res) => {
              this.mensajeExito = `Asiento ${res.numeroAsiento} contabilizado (${res.estado}).`;
              this.consultarLiquidaciones();
            },
            error: (err) => this.manejarError(err),
          });
      },
      error: (err) => {
        this.procesandoAccion = false;
        this.manejarError(err);
      },
    });
  }

  cerrarLiquidacion(liq: LiquidacionMensualIgvDto): void {
    if (this.procesandoAccion || !this.puedeCerrar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.igvService
      .cerrar(liq.liquidacionMensualIgvId, liq.rowVersion)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.liquidacionSeleccionada = resp;
          this.mensajeExito = `Liquidación ${resp.mes}/${resp.anio} cerrada correctamente.`;
          this.consultarLiquidaciones();
        },
        error: (err) => this.manejarError(err),
      });
  }

  abrirModal(modo: 'reabrir' | 'revertir', liq: LiquidacionMensualIgvDto): void {
    if (typeof document !== 'undefined') {
      this.focoPrevio =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.liquidacionSeleccionada = liq;
    this.modalModo = modo;
    this.modalMotivo = '';
    this.modalFecha = fechaHoyIso();
    setTimeout(() => this.dialogIgvCard?.nativeElement.focus());
  }

  cerrarModal(): void {
    this.modalModo = null;
    this.focoPrevio?.focus();
    this.focoPrevio = null;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.modalModo && !this.procesandoAccion) {
      this.cerrarModal();
    }
  }

  confirmarModal(): void {
    if (!this.liquidacionSeleccionada || !this.modalModo || this.procesandoAccion) return;
    if (this.modalMotivo.trim().length < 5) {
      this.mensajeError = 'El motivo debe tener al menos 5 caracteres.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    const obs$ =
      this.modalModo === 'reabrir'
        ? this.igvService.reabrir(this.liquidacionSeleccionada.liquidacionMensualIgvId, {
            motivo: this.modalMotivo.trim(),
            rowVersion: this.liquidacionSeleccionada.rowVersion,
          })
        : this.igvService.revertir(this.liquidacionSeleccionada.liquidacionMensualIgvId, {
            motivo: this.modalMotivo.trim(),
            fechaReversion: this.modalFecha || null,
            rowVersion: this.liquidacionSeleccionada.rowVersion,
          });

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito =
            this.modalModo === 'reabrir'
              ? `Liquidación ${resp.mes}/${resp.anio} reabierta.`
              : `Liquidación ${resp.mes}/${resp.anio} revertida.`;
          this.liquidacionSeleccionada = resp;
          this.cerrarModal();
          this.consultarLiquidaciones();
        },
        error: (err) => this.manejarError(err),
      });
  }

  descargarCsv(liq: LiquidacionMensualIgvDto): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.igvService
      .exportarCsv(liq.liquidacionMensualIgvId)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (archivo) => {
          descargarArchivoBlob(archivo.blob, archivo.nombreArchivo);
          this.mensajeExito = `CSV descargado: ${archivo.nombreArchivo}`;
        },
        error: (err) => this.manejarError(err),
      });
  }

  // Parametrización
  abrirNuevaParametrizacion(): void {
    this.paramEditandoId = null;
    this.paramForm = this.crearParamDefault();
    this.mostrarFormParam = true;
  }

  editarParametrizacion(item: ParametrizacionIgvDto): void {
    this.paramEditandoId = item.parametrizacionIgvId;
    this.paramForm = {
      tasaIgv: item.tasaIgv,
      cuentaDebitoFiscalId: item.cuentaDebitoFiscalId,
      cuentaCreditoFiscalId: item.cuentaCreditoFiscalId,
      cuentaIgvPorPagarId: item.cuentaIgvPorPagarId,
      cuentaSaldoFavorId: item.cuentaSaldoFavorId,
      fechaInicioVigencia: item.fechaInicioVigencia?.slice(0, 10) || fechaHoyIso(),
      fechaFinVigencia: item.fechaFinVigencia ? item.fechaFinVigencia.slice(0, 10) : '',
      activo: item.activo,
      rowVersion: item.rowVersion,
    };
    this.mostrarFormParam = true;
  }

  guardarParametrizacion(): void {
    if (!this.puedeParametrizar || this.procesandoAccion) return;
    if (
      this.paramForm.tasaIgv <= 0 ||
      !this.paramForm.cuentaDebitoFiscalId ||
      !this.paramForm.cuentaCreditoFiscalId ||
      !this.paramForm.cuentaIgvPorPagarId ||
      !this.paramForm.cuentaSaldoFavorId
    ) {
      this.mensajeError = 'Completa la tasa de IGV y todas las cuentas tributarias.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    const base = {
      tasaIgv: Number(this.paramForm.tasaIgv),
      cuentaDebitoFiscalId: Number(this.paramForm.cuentaDebitoFiscalId),
      cuentaCreditoFiscalId: Number(this.paramForm.cuentaCreditoFiscalId),
      cuentaIgvPorPagarId: Number(this.paramForm.cuentaIgvPorPagarId),
      cuentaSaldoFavorId: Number(this.paramForm.cuentaSaldoFavorId),
      fechaInicioVigencia: this.paramForm.fechaInicioVigencia,
      fechaFinVigencia: this.paramForm.fechaFinVigencia?.trim() || null,
      activo: Boolean(this.paramForm.activo),
    };
    const obs$ = this.paramEditandoId
      ? this.igvService.actualizarParametrizacion(this.paramEditandoId, {
          ...base,
          rowVersion: this.paramForm.rowVersion,
        })
      : this.igvService.crearParametrizacion(base);

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (p) => {
          this.mensajeExito = `Parametrización IGV #${p.parametrizacionIgvId} guardada.`;
          this.mostrarFormParam = false;
          this.cargarTodo();
        },
        error: (err) => this.manejarError(err),
      });
  }

  recargarTrasConcurrencia(): void {
    this.requiereRecarga = false;
    this.mensajeError = null;
    this.cargarTodo();
  }

  private manejarError(err: unknown): void {
    const detalle = this.errorService.procesarError(err);
    this.mensajeError = detalle.mensaje;
    this.requiereRecarga = detalle.requiereRecargar || detalle.esConflictoRowVersion;
  }

  private crearParamDefault() {
    return {
      tasaIgv: 18,
      cuentaDebitoFiscalId: 0,
      cuentaCreditoFiscalId: 0,
      cuentaIgvPorPagarId: 0,
      cuentaSaldoFavorId: 0,
      fechaInicioVigencia: fechaHoyIso(),
      fechaFinVigencia: '',
      activo: true,
      rowVersion: '',
    };
  }
}
