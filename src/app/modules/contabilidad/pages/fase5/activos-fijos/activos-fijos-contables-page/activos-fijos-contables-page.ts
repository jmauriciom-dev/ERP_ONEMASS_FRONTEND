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
import { MATRIZ_ACCESO_FASE5A } from '../../../../../../core/config/acceso.config';
import {
  ActivoPendienteCapitalizacionDto,
  CapitalizarActivoContableDto,
  CentroCostoListaDto,
  CronogramaDepreciacionDto,
  CuentaContableDto,
  CuotaCronogramaDepreciacionDto,
  DepreciacionMasivaRespuestaDto,
  DepreciarActivoRequestDto,
  HistorialActivoContableDto,
  MetodoDepreciacionActivo,
  ParametrizacionActivoFijoDto,
  PoliticaInicioDepreciacion,
  SimulacionDepreciacionRespuestaDto,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import {
  ActivosFijosContablesService,
  CentrosCostoService,
  ContextoSucursalFinanzasService,
  CuentasContablesService,
  ErrorFinanzasService,
} from '../../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import { ActivoFijo } from '../../../../../inventario/models/activo-fijo.model';
import { ActivoFijoService } from '../../../../../inventario/services/activo-fijo.service';
import {
  CLASES_ACTIVO_FIJO_CATALOGO,
  POLITICAS_INICIO_DEPRECIACION,
  badgeEstadoFase5,
  etiquetaClaseActivo,
  etiquetaMotivoLibroOmitidoDepreciacion,
  usuarioTienePermisoFase5,
} from '../../../../../../shared/utils/contabilidad-fase5.util';
import { formatearFechaPeru } from '../../../../../../shared/utils/asientos-manuales.util';
import { fechaHoyIso } from '../../../../../../shared/utils/finanzas-fase3.util';

export type TabActivosFijosFase5 =
  | 'pendientes'
  | 'gestion'
  | 'depreciacion'
  | 'cronograma'
  | 'parametrizacion';

@Component({
  selector: 'app-activos-fijos-contables-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './activos-fijos-contables-page.html',
  styleUrl: './activos-fijos-contables-page.css',
})
export class ActivosFijosContablesPage implements OnInit {
  private readonly activosContablesService = inject(ActivosFijosContablesService);
  private readonly activoInventarioService = inject(ActivoFijoService);
  private readonly cuentasService = inject(CuentasContablesService);
  private readonly centrosCostoService = inject(CentrosCostoService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargarTodo$ = new Subject<number | null>();
  private readonly cargarPendientes$ = new Subject<number | null>();

  readonly rolesOperacion = [...MATRIZ_ACCESO_FASE5A.ACTIVOS_OPERACION];
  readonly rolesParametrizacion = [...MATRIZ_ACCESO_FASE5A.ACTIVOS_PARAMETRIZACION];
  readonly clasesCatalogo = CLASES_ACTIVO_FIJO_CATALOGO;
  readonly politicasInicio = POLITICAS_INICIO_DEPRECIACION;
  readonly badgeEstado = badgeEstadoFase5;
  readonly etiquetaClase = etiquetaClaseActivo;
  readonly etiquetaMotivoOmitido = etiquetaMotivoLibroOmitidoDepreciacion;
  readonly formatearFecha = formatearFechaPeru;

  tabActivo: TabActivosFijosFase5 = 'pendientes';

  cargando = false;
  procesandoAccion = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;
  requiereRecarga = false;

  // Catálogos reales
  cuentasMovimiento: CuentaContableDto[] = [];
  centrosCosto: CentroCostoListaDto[] = [];
  activosInventario: ActivoFijo[] = [];
  activosSeleccionablesLista: {
    id: number;
    codigoPatrimonial: string;
    nombre: string;
    estado: string;
  }[] = [];

  // Parametrizaciones
  parametrizaciones: ParametrizacionActivoFijoDto[] = [];
  filtroClaseParamId: number | null = null;
  soloActivasParam = false;
  mostrarFormParam = false;
  paramEditandoId: number | null = null;
  paramForm = this.crearFormParamDefault();

  // Pendientes y Capitalización
  pendientes: ActivoPendienteCapitalizacionDto[] = [];
  filtroClasePendienteId: number | null = null;
  activoCapitalizar: ActivoPendienteCapitalizacionDto | null = null;
  ultimaRespuestaCapitalizacion: {
    tipoResultado: string;
    mensaje: string;
    asientoContableId?: number | null;
    numeroAsiento?: string | null;
  } | null = null;
  capForm = {
    fechaCapitalizacion: fechaHoyIso(),
    fechaInicioDepreciacion: fechaHoyIso(),
    cuentaOrigenId: 0,
    centroCostoId: null as number | null,
    costosAdicionalesCapitalizables: 0,
    valorResidual: 0,
    vidaUtilMeses: 48,
    metodoDepreciacion: 'LINEA_RECTA' as MetodoDepreciacionActivo,
    politicaInicioDepreciacion: 'MES_CAPITALIZACION' as PoliticaInicioDepreciacion,
    documentoOrigen: '',
    observacion: '',
  };

  // Activo seleccionado para Gestión Posterior / Cronograma / Historial / Depreciación individual
  activoSeleccionadoId: number | null = null;
  cargandoDetalleActivo = false;
  cronogramaActivo: CronogramaDepreciacionDto | null = null;
  historialActivo: HistorialActivoContableDto | null = null;

  mejoraForm = {
    fechaMejora: fechaHoyIso(),
    montoMejora: 0,
    cuentaOrigenId: 0,
    vidaUtilAdicionalMeses: 0,
    documentoOrigen: '',
    descripcion: '',
    observacion: '',
  };

  transferForm = {
    centroCostoDestinoId: 0,
    fechaTransferencia: fechaHoyIso(),
    motivo: '',
    observacion: '',
  };

  suspensionForm = {
    fechaEfectiva: fechaHoyIso(),
    motivo: '',
  };

  // Depreciación
  depAnio = new Date().getFullYear();
  depMes = new Date().getMonth() + 1;
  depClaseFiltroId: number | null = null;
  depSucursalFiltroId: number | null = null;
  simulacionResultado: SimulacionDepreciacionRespuestaDto | null = null;
  masivaResultado: DepreciacionMasivaRespuestaDto | null = null;
  depreciacionIndividualResultado: {
    tipoResultado: string;
    mensaje: string;
    asientoContableId?: number | null;
    numeroAsiento?: string | null;
  } | null = null;

  // Modal Reversión Depreciación
  cuotaParaReversar: CuotaCronogramaDepreciacionDto | null = null;
  reversionMotivo = '';
  reversionFecha = fechaHoyIso();
  private focoPrevioModal: HTMLElement | null = null;

  @ViewChild('dialogReversionCard') dialogReversionCard?: ElementRef<HTMLElement>;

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

  get parametrizacionAplicableCapitalizacion(): ParametrizacionActivoFijoDto | null {
    if (!this.activoCapitalizar) return null;
    if (this.activoCapitalizar.parametrizacionAplicable) {
      return this.activoCapitalizar.parametrizacionAplicable;
    }
    return (
      this.parametrizaciones.find(
        (p) => p.activo && p.claseActivoId === this.activoCapitalizar!.claseActivoId,
      ) ?? null
    );
  }

  get baseDepreciableCapitalizacionPreview(): number {
    if (!this.activoCapitalizar) return 0;
    const costoTotal =
      Number(this.activoCapitalizar.valorAdquisicion || 0) +
      Number(this.capForm.costosAdicionalesCapitalizables || 0);
    return Math.max(0, Number((costoTotal - Number(this.capForm.valorResidual || 0)).toFixed(2)));
  }

  get totalAsientoCapitalizacionPreview(): number {
    if (!this.activoCapitalizar) return 0;
    return Number(
      (
        Number(this.activoCapitalizar.valorAdquisicion || 0) +
        Number(this.capForm.costosAdicionalesCapitalizables || 0)
      ).toFixed(2),
    );
  }

  get cuentasActivoFiltradas(): CuentaContableDto[] {
    return this.cuentasMovimiento.filter(
      (c) => !c.codigo || c.codigo.startsWith('33') || c.codigo.startsWith('34') || c.codigo.startsWith('10') || c.codigo.startsWith('46') || c.codigo.startsWith('42') || c.permiteMovimiento,
    );
  }

  private actualizarActivosSeleccionables(): void {
    const mapa = new Map<
      number,
      { id: number; codigoPatrimonial: string; nombre: string; estado: string }
    >();
    for (const a of this.activosInventario) {
      mapa.set(a.id, {
        id: a.id,
        codigoPatrimonial: a.codigoPatrimonial,
        nombre: a.nombre,
        estado: a.estado,
      });
    }
    for (const p of this.pendientes) {
      if (!mapa.has(p.activoFijoId)) {
        mapa.set(p.activoFijoId, {
          id: p.activoFijoId,
          codigoPatrimonial: p.codigoPatrimonial,
          nombre: p.nombre,
          estado: p.estado,
        });
      }
    }
    for (const it of this.simulacionResultado?.items ?? []) {
      if (!mapa.has(it.activoFijoId)) {
        mapa.set(it.activoFijoId, {
          id: it.activoFijoId,
          codigoPatrimonial: it.codigoPatrimonial,
          nombre: it.nombre,
          estado: 'ACTIVO',
        });
      }
    }
    for (const om of this.simulacionResultado?.omitidos ?? []) {
      if (!mapa.has(om.activoFijoId)) {
        mapa.set(om.activoFijoId, {
          id: om.activoFijoId,
          codigoPatrimonial: om.codigoPatrimonial || `AF-${om.activoFijoId}`,
          nombre: om.nombre || `Activo #${om.activoFijoId}`,
          estado: om.codigoMotivo,
        });
      }
    }
    this.activosSeleccionablesLista = Array.from(mapa.values());
  }

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () =>
        (this.mostrarFormParam ||
          this.activoCapitalizar !== null ||
          this.cuotaParaReversar !== null) &&
        !this.procesandoAccion,
      this.destroyRef,
    );

    this.cargarPendientes$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = null;
          this.pendientes = [];
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          this.activosContablesService
            .listarPendientesCapitalizacion(this.filtroClasePendienteId, sucursalId)
            .pipe(
              catchError((err) => {
                this.manejarErrorHttp(err);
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
      .subscribe((lista) => {
        const sucId = this.sucursalContext.sucursalConsultaEfectivaId();
        this.pendientes =
          sucId != null
            ? lista.filter((p) => p.sucursalId == null || p.sucursalId === sucId)
            : lista;
        this.actualizarActivosSeleccionables();
        this.cdr.detectChanges();
      });

    this.recargarTodo$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = null;
          this.requiereRecarga = false;
          this.pendientes = [];
          this.activosInventario = [];
          this.activosSeleccionablesLista = [];
          this.activoCapitalizar = null;
          this.activoSeleccionadoId = null;
          this.cronogramaActivo = null;
          this.historialActivo = null;
          this.simulacionResultado = null;
          this.masivaResultado = null;
          this.depreciacionIndividualResultado = null;
          this.depSucursalFiltroId = sucursalId;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            centrosCosto: this.centrosCostoService.listar().pipe(catchError(() => of([]))),
            parametrizaciones: this.activosContablesService
              .listarParametrizaciones(this.filtroClaseParamId, this.soloActivasParam)
              .pipe(catchError(() => of([]))),
            pendientes: this.activosContablesService
              .listarPendientesCapitalizacion(this.filtroClasePendienteId, sucursalId)
              .pipe(catchError(() => of([]))),
            activos: this.auth.tieneRol('CONTROL_PATRIMONIAL', 'ACCESO_GENERAL_PRUEBAS')
              ? this.activoInventarioService.listar(sucursalId).pipe(catchError(() => of([])))
              : of([]),
            sucursalId: of(sucursalId),
          }).pipe(
            catchError((err) => {
              this.manejarErrorHttp(err);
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
        this.centrosCosto = res.centrosCosto;
        this.parametrizaciones = res.parametrizaciones;
        this.pendientes =
          res.sucursalId != null
            ? res.pendientes.filter((p) => p.sucursalId == null || p.sucursalId === res.sucursalId)
            : res.pendientes;
        this.activosInventario = res.activos;
        this.actualizarActivosSeleccionables();

        if (!this.activoSeleccionadoId && this.activosSeleccionablesLista.length > 0) {
          this.activoSeleccionadoId = this.activosSeleccionablesLista[0].id;
          this.cargarCronogramaYHistorial(this.activoSeleccionadoId);
        }
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargarTodo$.next(ctx.sucursalId));
  }

  seleccionarTab(tab: TabActivosFijosFase5): void {
    this.tabActivo = tab;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;
  }

  cargarTodoInicial(): void {
    this.recargarTodo$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  cargarPendientes(): void {
    this.cargarPendientes$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  cargarParametrizaciones(): void {
    this.cargando = true;
    this.mensajeError = null;
    this.activosContablesService
      .listarParametrizaciones(this.filtroClaseParamId, this.soloActivasParam)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.parametrizaciones = lista;
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  abrirNuevaParametrizacion(): void {
    this.paramEditandoId = null;
    this.paramForm = this.crearFormParamDefault();
    this.mostrarFormParam = true;
    this.mensajeError = null;
    this.requiereRecarga = false;
  }

  editarParametrizacion(item: ParametrizacionActivoFijoDto): void {
    this.paramEditandoId = item.parametrizacionActivoFijoId;
    this.paramForm = {
      claseActivoId: item.claseActivoId,
      cuentaActivoId: item.cuentaActivoId,
      cuentaDepreciacionAcumuladaId: item.cuentaDepreciacionAcumuladaId,
      cuentaGastoDepreciacionId: item.cuentaGastoDepreciacionId,
      cuentaOrigenCapitalizacionPorDefectoId: item.cuentaOrigenCapitalizacionPorDefectoId ?? null,
      centroCostoId: item.centroCostoId ?? null,
      vidaUtilMeses: item.vidaUtilMeses,
      metodoDepreciacion: item.metodoDepreciacion,
      politicaInicioDepreciacion: item.politicaInicioDepreciacion,
      valorResidualPorDefecto: item.valorResidualPorDefecto,
      porcentajeValorResidual: item.porcentajeValorResidual,
      fechaInicioVigencia: item.fechaInicioVigencia?.slice(0, 10) || fechaHoyIso(),
      fechaFinVigencia: item.fechaFinVigencia ? item.fechaFinVigencia.slice(0, 10) : '',
      activo: item.activo,
      rowVersion: item.rowVersion,
    };
    this.mostrarFormParam = true;
    this.mensajeError = null;
    this.requiereRecarga = false;
  }

  guardarParametrizacion(): void {
    if (this.procesandoAccion || !this.puedeParametrizar) return;
    if (
      !this.paramForm.claseActivoId ||
      !this.paramForm.cuentaActivoId ||
      !this.paramForm.cuentaDepreciacionAcumuladaId ||
      !this.paramForm.cuentaGastoDepreciacionId ||
      this.paramForm.vidaUtilMeses <= 0
    ) {
      this.mensajeError =
        'Completa la clase de activo, las cuentas contables válidas y la vida útil mayor a cero.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    const baseDto = {
      claseActivoId: Number(this.paramForm.claseActivoId),
      cuentaActivoId: Number(this.paramForm.cuentaActivoId),
      cuentaDepreciacionAcumuladaId: Number(this.paramForm.cuentaDepreciacionAcumuladaId),
      cuentaGastoDepreciacionId: Number(this.paramForm.cuentaGastoDepreciacionId),
      cuentaOrigenCapitalizacionPorDefectoId:
        this.paramForm.cuentaOrigenCapitalizacionPorDefectoId
          ? Number(this.paramForm.cuentaOrigenCapitalizacionPorDefectoId)
          : null,
      centroCostoId: this.paramForm.centroCostoId ? Number(this.paramForm.centroCostoId) : null,
      vidaUtilMeses: Number(this.paramForm.vidaUtilMeses),
      metodoDepreciacion: this.paramForm.metodoDepreciacion,
      politicaInicioDepreciacion: this.paramForm.politicaInicioDepreciacion,
      valorResidualPorDefecto: Number(this.paramForm.valorResidualPorDefecto || 0),
      porcentajeValorResidual: Number(this.paramForm.porcentajeValorResidual || 0),
      fechaInicioVigencia: this.paramForm.fechaInicioVigencia,
      fechaFinVigencia: this.paramForm.fechaFinVigencia?.trim() || null,
      activo: Boolean(this.paramForm.activo),
    };

    const obs$ = this.paramEditandoId
      ? this.activosContablesService.actualizarParametrizacion(this.paramEditandoId, {
          ...baseDto,
          rowVersion: this.paramForm.rowVersion,
        })
      : this.activosContablesService.crearParametrizacion(baseDto);

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (guardada) => {
          this.mensajeExito = this.paramEditandoId
            ? `Parametrización #${guardada.parametrizacionActivoFijoId} actualizada correctamente.`
            : `Parametrización #${guardada.parametrizacionActivoFijoId} registrada correctamente.`;
          this.mostrarFormParam = false;
          this.cargarParametrizaciones();
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  abrirCapitalizacion(activo: ActivoPendienteCapitalizacionDto): void {
    this.activoCapitalizar = activo;
    this.ultimaRespuestaCapitalizacion = null;
    this.mensajeError = null;
    this.requiereRecarga = false;

    const param =
      activo.parametrizacionAplicable ??
      this.parametrizaciones.find((p) => p.activo && p.claseActivoId === activo.claseActivoId) ??
      null;

    this.capForm = {
      fechaCapitalizacion: fechaHoyIso(),
      fechaInicioDepreciacion: fechaHoyIso(),
      cuentaOrigenId:
        param?.cuentaOrigenCapitalizacionPorDefectoId ?? this.cuentasMovimiento[0]?.cuentaContableId ?? 0,
      centroCostoId: activo.centroCostoId ?? param?.centroCostoId ?? null,
      costosAdicionalesCapitalizables: 0,
      valorResidual: Number(activo.valorResidual ?? param?.valorResidualPorDefecto ?? 0),
      vidaUtilMeses: Number(activo.vidaUtilMeses ?? param?.vidaUtilMeses ?? 48),
      metodoDepreciacion: param?.metodoDepreciacion ?? 'LINEA_RECTA',
      politicaInicioDepreciacion: param?.politicaInicioDepreciacion ?? 'MES_CAPITALIZACION',
      documentoOrigen: activo.documentoOrigen ?? '',
      observacion: `Capitalización contable de ${activo.codigoPatrimonial}`,
    };
  }

  yaCapitalizado(activo: ActivoPendienteCapitalizacionDto | null): boolean {
    if (!activo) return false;
    return (
      Boolean(activo.asientoCapitalizacionId) &&
      activo.estado !== 'PENDIENTE_CAPITALIZAR'
    );
  }

  ejecutarCapitalizacion(): void {
    if (!this.activoCapitalizar || this.procesandoAccion || !this.puedeOperar) return;
    if (this.yaCapitalizado(this.activoCapitalizar)) {
      this.mensajeError =
        'Este activo ya fue capitalizado. Bloqueamos la capitalización duplicada.';
      return;
    }
    if (!this.capForm.cuentaOrigenId || this.capForm.vidaUtilMeses <= 0) {
      this.mensajeError = 'Selecciona una cuenta de contrapartida y una vida útil válida.';
      return;
    }

    const dto: CapitalizarActivoContableDto = {
      rowVersion: this.activoCapitalizar.rowVersion,
      fechaCapitalizacion: this.capForm.fechaCapitalizacion,
      fechaInicioDepreciacion: this.capForm.fechaInicioDepreciacion,
      cuentaOrigenId: Number(this.capForm.cuentaOrigenId),
      centroCostoId: this.capForm.centroCostoId ? Number(this.capForm.centroCostoId) : null,
      costosAdicionalesCapitalizables: Number(this.capForm.costosAdicionalesCapitalizables || 0),
      valorResidual: Number(this.capForm.valorResidual || 0),
      vidaUtilMeses: Number(this.capForm.vidaUtilMeses),
      metodoDepreciacion: this.capForm.metodoDepreciacion,
      politicaInicioDepreciacion: this.capForm.politicaInicioDepreciacion,
      documentoOrigen: this.capForm.documentoOrigen?.trim() || null,
      observacion: this.capForm.observacion?.trim() || null,
    };

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    this.activosContablesService
      .capitalizar(this.activoCapitalizar.activoFijoId, dto)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.ultimaRespuestaCapitalizacion = {
            tipoResultado: resp.tipoResultado,
            mensaje: resp.mensaje,
            asientoContableId: resp.asientoContableId,
            numeroAsiento: resp.numeroAsiento,
          };
          this.mensajeExito = `${resp.tipoResultado}: ${resp.mensaje}`;
          if (this.activoCapitalizar && resp.rowVersion) {
            this.activoCapitalizar = {
              ...this.activoCapitalizar,
              rowVersion: resp.rowVersion,
              asientoCapitalizacionId: resp.asientoContableId,
              numeroAsientoCapitalizacion: resp.numeroAsiento,
              estado: resp.estadoActivo || 'ACTIVO',
            };
          }
          this.activoSeleccionadoId = resp.activoFijoId;
          this.cargarPendientes();
          this.cargarCronogramaYHistorial(resp.activoFijoId);
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  cargarCronogramaYHistorial(activoId: number | null): void {
    if (!activoId || activoId <= 0) {
      this.cronogramaActivo = null;
      this.historialActivo = null;
      return;
    }

    this.cargandoDetalleActivo = true;
    this.mensajeError = null;
    this.requiereRecarga = false;

    forkJoin({
      cronograma: this.activosContablesService
        .obtenerCronograma(activoId)
        .pipe(catchError(() => of(null))),
      historial: this.activosContablesService
        .obtenerHistorialContable(activoId)
        .pipe(catchError(() => of(null))),
    })
      .pipe(
        finalize(() => {
          this.cargandoDetalleActivo = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe(({ cronograma, historial }) => {
        this.cronogramaActivo = cronograma;
        this.historialActivo = historial;
      });
  }

  registrarMejora(): void {
    if (!this.historialActivo || this.procesandoAccion || !this.puedeOperar) return;
    if (this.mejoraForm.montoMejora <= 0 || !this.mejoraForm.cuentaOrigenId || this.mejoraForm.descripcion.trim().length < 3) {
      this.mensajeError = 'Ingresa monto > 0, cuenta de origen y descripción de la mejora.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    this.activosContablesService
      .registrarMejora(this.historialActivo.activoFijoId, {
        rowVersion: this.historialActivo.rowVersion,
        fechaMejora: this.mejoraForm.fechaMejora,
        montoMejora: Number(this.mejoraForm.montoMejora),
        cuentaOrigenId: Number(this.mejoraForm.cuentaOrigenId),
        vidaUtilAdicionalMeses: this.mejoraForm.vidaUtilAdicionalMeses || 0,
        documentoOrigen: this.mejoraForm.documentoOrigen?.trim() || null,
        descripcion: this.mejoraForm.descripcion.trim(),
        observacion: this.mejoraForm.observacion?.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = `${resp.mensaje} (Asiento ${resp.numeroAsiento || resp.asientoContableId})`;
          this.mejoraForm.montoMejora = 0;
          this.mejoraForm.descripcion = '';
          this.cargarCronogramaYHistorial(this.historialActivo!.activoFijoId);
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  transferirCentroCosto(): void {
    if (!this.historialActivo || this.procesandoAccion || !this.puedeOperar) return;
    if (!this.transferForm.centroCostoDestinoId || this.transferForm.motivo.trim().length < 5) {
      this.mensajeError = 'Selecciona centro de costo destino e ingresa un motivo (>= 5 caracteres).';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    this.activosContablesService
      .transferirCentroCosto(this.historialActivo.activoFijoId, {
        rowVersion: this.historialActivo.rowVersion,
        centroCostoDestinoId: Number(this.transferForm.centroCostoDestinoId),
        fechaTransferencia: this.transferForm.fechaTransferencia,
        motivo: this.transferForm.motivo.trim(),
        observacion: this.transferForm.observacion?.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = resp.mensaje;
          this.transferForm.motivo = '';
          this.cargarCronogramaYHistorial(this.historialActivo!.activoFijoId);
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  alternarSuspensionDepreciacion(suspender: boolean): void {
    if (!this.historialActivo || this.procesandoAccion || !this.puedeOperar) return;
    if (this.suspensionForm.motivo.trim().length < 5) {
      this.mensajeError = 'Ingresa un motivo válido (mínimo 5 caracteres) para cambiar la suspensión.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    const payload = {
      rowVersion: this.historialActivo.rowVersion,
      fechaEfectiva: this.suspensionForm.fechaEfectiva,
      motivo: this.suspensionForm.motivo.trim(),
    };
    const obs$ = suspender
      ? this.activosContablesService.suspenderDepreciacion(
          this.historialActivo.activoFijoId,
          payload,
        )
      : this.activosContablesService.reanudarDepreciacion(
          this.historialActivo.activoFijoId,
          payload,
        );

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = resp.mensaje;
          this.suspensionForm.motivo = '';
          this.cargarCronogramaYHistorial(this.historialActivo!.activoFijoId);
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  simularDepreciacion(): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    this.activosContablesService
      .simularDepreciacion({
        anio: Number(this.depAnio),
        mes: Number(this.depMes),
        claseActivoId: this.depClaseFiltroId ? Number(this.depClaseFiltroId) : null,
        sucursalId: this.depSucursalFiltroId ? Number(this.depSucursalFiltroId) : null,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.simulacionResultado = res;
          this.actualizarActivosSeleccionables();
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  depreciarActivoIndividual(): void {
    if (!this.activoSeleccionadoId || this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    const dto: DepreciarActivoRequestDto = {
      anio: Number(this.depAnio),
      mes: Number(this.depMes),
      rowVersion: this.historialActivo?.rowVersion ?? null,
    };

    this.activosContablesService
      .depreciarIndividual(this.activoSeleccionadoId, dto)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.depreciacionIndividualResultado = {
            tipoResultado: res.tipoResultado,
            mensaje: res.mensaje,
            asientoContableId: res.asientoContableId,
            numeroAsiento: res.numeroAsiento,
          };
          this.mensajeExito = `${res.tipoResultado}: ${res.mensaje}`;
          this.cargarCronogramaYHistorial(this.activoSeleccionadoId);
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  ejecutarDepreciacionMasiva(): void {
    if (this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    this.activosContablesService
      .depreciarMasiva({
        anio: Number(this.depAnio),
        mes: Number(this.depMes),
        claseActivoId: this.depClaseFiltroId ? Number(this.depClaseFiltroId) : null,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.masivaResultado = res;
          this.mensajeExito = `${res.mensaje} (Creados: ${res.creados}, Existentes: ${res.existentes}, Omitidos: ${res.omitidos}, Errores: ${res.errores})`;
          if (this.activoSeleccionadoId) {
            this.cargarCronogramaYHistorial(this.activoSeleccionadoId);
          }
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  abrirModalReversionDepreciacion(cuota: CuotaCronogramaDepreciacionDto): void {
    if (!cuota.depreciacionActivoId || !cuota.rowVersion || cuota.estado === 'REVERTIDA') return;
    if (typeof document !== 'undefined') {
      this.focoPrevioModal =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.cuotaParaReversar = cuota;
    this.reversionMotivo = '';
    this.reversionFecha = fechaHoyIso();
    this.mensajeError = null;
    setTimeout(() => this.dialogReversionCard?.nativeElement.focus());
  }

  cerrarModalReversion(): void {
    this.cuotaParaReversar = null;
    this.focoPrevioModal?.focus();
    this.focoPrevioModal = null;
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.cuotaParaReversar && !this.procesandoAccion) {
      this.cerrarModalReversion();
    }
  }

  confirmarReversionDepreciacion(): void {
    if (!this.cuotaParaReversar?.depreciacionActivoId || !this.cuotaParaReversar.rowVersion) return;
    if (this.reversionMotivo.trim().length < 5) {
      this.mensajeError = 'El motivo de reversión debe tener al menos 5 caracteres.';
      return;
    }
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.requiereRecarga = false;

    this.activosContablesService
      .reversarDepreciacion(this.cuotaParaReversar.depreciacionActivoId, {
        rowVersion: this.cuotaParaReversar.rowVersion,
        motivo: this.reversionMotivo.trim(),
        fechaReversion: this.reversionFecha || null,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = resp.mensaje;
          const activoId = resp.activoFijoId || this.activoSeleccionadoId;
          this.cerrarModalReversion();
          if (activoId) this.cargarCronogramaYHistorial(activoId);
        },
        error: (err) => this.manejarErrorHttp(err),
      });
  }

  recargarDatosTrasConcurrencia(): void {
    this.requiereRecarga = false;
    this.mensajeError = null;
    if (this.tabActivo === 'parametrizacion') {
      this.cargarParametrizaciones();
    } else if (this.tabActivo === 'pendientes') {
      this.cargarPendientes();
    } else if (this.activoSeleccionadoId) {
      this.cargarCronogramaYHistorial(this.activoSeleccionadoId);
    } else {
      this.cargarTodoInicial();
    }
  }

  etiquetaCuenta(id: number | null | undefined, codigo?: string | null, nombre?: string | null): string {
    if (codigo && nombre) return `${codigo} — ${nombre}`;
    const encontrada = this.cuentasMovimiento.find((c) => c.cuentaContableId === id);
    return encontrada ? `${encontrada.codigo} — ${encontrada.nombre}` : id ? `Cuenta #${id}` : '—';
  }

  private manejarErrorHttp(err: unknown): void {
    const detalle = this.errorService.procesarError(err);
    this.mensajeError = detalle.mensaje;
    this.requiereRecarga = detalle.requiereRecargar || detalle.esConflictoRowVersion;
  }

  private crearFormParamDefault() {
    return {
      claseActivoId: 1,
      cuentaActivoId: 0,
      cuentaDepreciacionAcumuladaId: 0,
      cuentaGastoDepreciacionId: 0,
      cuentaOrigenCapitalizacionPorDefectoId: null as number | null,
      centroCostoId: null as number | null,
      vidaUtilMeses: 48,
      metodoDepreciacion: 'LINEA_RECTA' as MetodoDepreciacionActivo,
      politicaInicioDepreciacion: 'MES_CAPITALIZACION' as PoliticaInicioDepreciacion,
      valorResidualPorDefecto: 0,
      porcentajeValorResidual: 0,
      fechaInicioVigencia: fechaHoyIso(),
      fechaFinVigencia: '',
      activo: true,
      rowVersion: '',
    };
  }
}
