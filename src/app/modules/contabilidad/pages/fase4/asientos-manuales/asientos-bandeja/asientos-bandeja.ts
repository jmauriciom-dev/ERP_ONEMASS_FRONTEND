import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../../core/services/sucursal-context.service';
import { MATRIZ_ACCESO_FASE4B } from '../../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../../core/models/compras/catalogos';
import {
  AsientoContableConsultaDto,
  AsientoContableFiltroDto,
  CentroCostoListaDto,
  CuentaContableDto,
  PeriodoContableDto,
  ReversarAsientoContableDto,
  ReversarAsientoRespuestaDto,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import { CatalogosService } from '../../../../../../core/services/compras/catalogos.service';
import {
  AsientosContablesService,
  CentrosCostoService,
  CuentasContablesService,
  ErrorFinanzasService,
  PeriodosContablesService,
} from '../../../../../../core/services/finanzas';
import { ContextoSucursalFinanzasService } from '../../../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import {
  ESTADOS_ASIENTO_FILTRO,
  TIPOS_OPERACION_FILTRO,
  etiquetaTipoOperacion,
  formatearFechaPeru,
  puedeContabilizarAsiento,
  puedeEditarAsiento,
  puedeReversarAsiento,
  tieneRolEscrituraAsientos,
} from '../../../../../../shared/utils/asientos-manuales.util';
import { obtenerClaseBadgeEstado } from '../../../../../../shared/utils/estado-estilo';
import { AsientoDetallePanel } from '../components/asiento-detalle-panel/asiento-detalle-panel';
import {
  AsientoManualForm,
  GuardarAsientoManualEvento,
} from '../components/asiento-manual-form/asiento-manual-form';
import { AsientoReversionDialog } from '../components/asiento-reversion-dialog/asiento-reversion-dialog';

@Component({
  selector: 'app-asientos-bandeja',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TieneRolDirective,
    FormatoMonedaPipe,
    AsientoManualForm,
    AsientoDetallePanel,
    AsientoReversionDialog,
  ],
  templateUrl: './asientos-bandeja.html',
  styleUrl: './asientos-bandeja.css',
})
export class AsientosBandeja implements OnInit {
  private readonly asientosService = inject(AsientosContablesService);
  private readonly cuentasService = inject(CuentasContablesService);
  private readonly periodosService = inject(PeriodosContablesService);
  private readonly centrosCostoService = inject(CentrosCostoService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly errorFinanzas = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consultar$ = new Subject<number>();

  @ViewChild(AsientoManualForm) formComponent?: AsientoManualForm;

  readonly rolesEscritura = [...MATRIZ_ACCESO_FASE4B.ASIENTOS_ESCRITURA];
  readonly estadosFiltro = ESTADOS_ASIENTO_FILTRO;
  readonly tiposOperacionFiltro = TIPOS_OPERACION_FILTRO;
  readonly tamanosPagina = [10, 20, 50, 100];

  readonly badgeEstado = obtenerClaseBadgeEstado;
  readonly formatearFecha = formatearFechaPeru;
  readonly etiquetaTipo = etiquetaTipoOperacion;

  // Catálogos auxiliares
  cuentas: CuentaContableDto[] = [];
  periodos: PeriodoContableDto[] = [];
  centrosCosto: CentroCostoListaDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  // Filtros de bandeja
  filtroEjercicio: number | null = new Date().getFullYear();
  filtroPeriodo = '';
  filtroFechaDesde = '';
  filtroFechaHasta = '';
  filtroEstado = '';
  filtroTipoOperacion = '';
  filtroNumeroAsiento = '';
  filtroSucursalId: number | null = null;
  paginaActual = 1;
  tamanoPagina = 20;

  // Datos paginados
  items: AsientoContableConsultaDto[] = [];
  totalRegistros = 0;
  totalPaginas = 1;
  totalDebeConsulta = 0;
  totalHaberConsulta = 0;

  // Estados de carga y acción
  cargandoListado = false;
  cargandoDetalle = false;
  guardandoFormulario = false;
  procesandoContabilizacion = false;
  procesandoReversion = false;

  // Selección, formulario y reversión
  asientoSeleccionado: AsientoContableConsultaDto | null = null;
  mostrarFormulario = false;
  asientoEnEdicion: AsientoContableConsultaDto | null = null;
  asientoParaReversar: AsientoContableConsultaDto | null = null;
  resultadoReversion: ReversarAsientoRespuestaDto | null = null;

  // Mensajes de feedback
  mensajeErrorGlobal: string | null = null;
  requiereRecargaGlobal = false;
  asientoIdRecargaGlobal: number | null = null;
  mensajeErrorFormulario: string | null = null;
  requiereRecargaFormulario = false;
  mensajeErrorReversion: string | null = null;
  requiereRecargaReversion = false;
  mensajeExitoGlobal: string | null = null;

  get rolesUsuario(): string[] {
    return this.auth.usuario()?.roles ?? [];
  }

  get puedeEscribir(): boolean {
    return tieneRolEscrituraAsientos(this.rolesUsuario);
  }

  get tieneAlcanceGlobal(): boolean {
    return this.contextoSucursal.tieneAlcanceGlobalOperacion();
  }

  get puedeVerConsolidado(): boolean {
    return this.sucursalContext.puedeUsarModoConsolidado();
  }

  get sucursalesFiltro(): SucursalCatalogo[] {
    if (this.puedeVerConsolidado) {
      return this.sucursales;
    }
    const permitidas = new Set(this.contextoSucursal.sucursales().map((s) => s.sucursalId));
    if (permitidas.size === 0) return this.sucursales;
    return this.sucursales.filter((s) => permitidas.has(s.id));
  }

  get sucursalActivaId(): number | null {
    return this.contextoSucursal.sucursalActivaId();
  }

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () =>
        this.mostrarFormulario &&
        !this.guardandoFormulario &&
        (Boolean(this.asientoEnEdicion) || Boolean(this.formComponent?.glosa?.trim())),
      this.destroyRef,
    );

    this.consultar$
      .pipe(
        tap((pagina) => {
          this.paginaActual = pagina;
          this.cargandoListado = true;
          this.mensajeErrorGlobal = null;
          this.requiereRecargaGlobal = false;
          this.items = [];
          this.cdr.markForCheck();
        }),
        switchMap(() => {
          const filtro: AsientoContableFiltroDto = {
            ejercicio: this.filtroEjercicio || null,
            periodo: this.filtroPeriodo.trim() || null,
            fechaDesde: this.filtroFechaDesde || null,
            fechaHasta: this.filtroFechaHasta || null,
            estado: this.filtroEstado || null,
            tipoOperacion: this.filtroTipoOperacion || null,
            numeroAsiento: this.filtroNumeroAsiento.trim() || null,
            sucursalId: this.filtroSucursalId || null,
            pagina: this.paginaActual,
            tamanoPagina: this.tamanoPagina,
          };
          return this.asientosService.listar(filtro).pipe(
            catchError((err) => {
              const info = this.errorFinanzas.procesarError(err);
              this.mensajeErrorGlobal = info.mensaje;
              this.items = [];
              this.totalRegistros = 0;
              this.totalPaginas = 1;
              return EMPTY;
            }),
            finalize(() => {
              this.cargandoListado = false;
              this.cdr.markForCheck();
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((resp) => {
        this.items = resp.items ?? [];
        this.paginaActual = resp.pagina || 1;
        this.tamanoPagina = resp.tamanoPagina || this.tamanoPagina;
        this.totalRegistros = resp.totalRegistros ?? this.items.length;
        this.totalPaginas = Math.max(resp.totalPaginas || 1, 1);
        this.totalDebeConsulta = resp.totalDebeConsulta ?? 0;
        this.totalHaberConsulta = resp.totalHaberConsulta ?? 0;
        this.cdr.markForCheck();
      });

    this.cargarCatalogos();
    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.filtroSucursalId = ctx.sucursalId;
        this.asientoSeleccionado = null;
        this.mostrarFormulario = false;
        this.asientoEnEdicion = null;
        this.asientoParaReversar = null;
        this.resultadoReversion = null;
        this.consultarListado(1);
      });

    const idParam = this.route.snapshot.paramMap.get('id');
    const idQuery = this.route.snapshot.queryParamMap.get('asientoId');
    const idInicial = Number(idParam || idQuery);
    if (Number.isFinite(idInicial) && idInicial > 0) {
      this.abrirDetalle(idInicial);
    }
  }

  puedeEditarFila(asiento: AsientoContableConsultaDto): boolean {
    return puedeEditarAsiento(asiento, this.rolesUsuario);
  }

  puedeContabilizarFila(asiento: AsientoContableConsultaDto): boolean {
    return puedeContabilizarAsiento(asiento, this.rolesUsuario);
  }

  puedeReversarFila(asiento: AsientoContableConsultaDto): boolean {
    return puedeReversarAsiento(asiento, this.rolesUsuario);
  }

  nombreSucursal(sucursalId: number | null | undefined, fallbackNombre?: string | null): string {
    if (fallbackNombre) return fallbackNombre;
    if (!sucursalId) return 'Corporativo';
    const suc = this.sucursales.find((s) => s.id === sucursalId);
    return suc ? `${suc.codigo} — ${suc.nombre}` : `Sucursal #${sucursalId}`;
  }

  cargarCatalogos(): void {
    forkJoin({
      cuentas: this.cuentasService.listar().pipe(catchError(() => of([] as CuentaContableDto[]))),
      periodos: this.periodosService
        .listar()
        .pipe(catchError(() => of([] as PeriodoContableDto[]))),
      centrosCosto: this.centrosCostoService
        .listar()
        .pipe(catchError(() => of([] as CentroCostoListaDto[]))),
      sucursales: this.catalogosService
        .sucursales()
        .pipe(catchError(() => of([] as SucursalCatalogo[]))),
    }).subscribe((res) => {
      this.cuentas = res.cuentas;
      this.periodos = res.periodos;
      this.centrosCosto = res.centrosCosto;
      this.sucursales = res.sucursales;
      this.cdr.markForCheck();
    });
  }

  consultarListado(pagina = 1): void {
    this.consultar$.next(pagina);
  }

  limpiarFiltros(): void {
    this.filtroEjercicio = new Date().getFullYear();
    this.filtroPeriodo = '';
    this.filtroFechaDesde = '';
    this.filtroFechaHasta = '';
    this.filtroEstado = '';
    this.filtroTipoOperacion = '';
    this.filtroNumeroAsiento = '';
    this.filtroSucursalId = this.sucursalContext.sucursalConsultaEfectivaId();
    this.consultarListado(1);
  }

  abrirNuevoFormulario(): void {
    if (!this.puedeEscribir) return;
    this.asientoEnEdicion = null;
    this.mensajeErrorFormulario = null;
    this.requiereRecargaFormulario = false;
    this.mostrarFormulario = true;
    this.cdr.markForCheck();
  }

  abrirEditar(asiento: AsientoContableConsultaDto): void {
    if (!this.puedeEditarFila(asiento)) return;
    this.mensajeErrorGlobal = null;
    this.mensajeErrorFormulario = null;
    this.requiereRecargaFormulario = false;
    this.asientoEnEdicion = asiento;
    this.mostrarFormulario = true;

    // Si la fila viene resumida, asegura detalle completo desde Backend
    this.asientosService.obtenerPorId(asiento.asientoContableId).subscribe({
      next: (completo) => {
        this.asientoEnEdicion = completo;
        this.asientoSeleccionado = completo;
        this.cdr.markForCheck();
      },
      error: (err) => {
        const info = this.errorFinanzas.procesarError(err);
        this.mensajeErrorFormulario = info.mensaje;
        this.cdr.markForCheck();
      },
    });
  }

  abrirDetalle(asientoContableId: number): void {
    this.cargandoDetalle = true;
    this.mensajeErrorGlobal = null;
    this.requiereRecargaGlobal = false;
    this.resultadoReversion = null;

    this.asientosService
      .obtenerPorId(asientoContableId)
      .pipe(
        finalize(() => {
          this.cargandoDetalle = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (asiento) => {
          this.asientoSeleccionado = asiento;
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorGlobal = info.mensaje;
          if (info.status === 404) {
            this.asientoSeleccionado = null;
          }
        },
      });
  }

  cerrarDetalle(): void {
    this.asientoSeleccionado = null;
    this.resultadoReversion = null;
  }

  cerrarFormulario(): void {
    this.mostrarFormulario = false;
    this.asientoEnEdicion = null;
    this.mensajeErrorFormulario = null;
    this.requiereRecargaFormulario = false;
  }

  guardarFormulario(evento: GuardarAsientoManualEvento): void {
    if (this.guardandoFormulario) return;
    this.guardandoFormulario = true;
    this.mensajeErrorFormulario = null;
    this.requiereRecargaFormulario = false;
    this.mensajeExitoGlobal = null;

    if (evento.esEdicion && evento.asientoContableId && evento.payloadEditar) {
      this.asientosService
        .editarManual(evento.asientoContableId, evento.payloadEditar)
        .pipe(
          finalize(() => {
            this.guardandoFormulario = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: (actualizado) => {
            this.asientoSeleccionado = actualizado;
            this.asientoEnEdicion = null;
            this.mostrarFormulario = false;
            this.mensajeExitoGlobal = `Asiento ${actualizado.numeroAsiento} actualizado en estado ${actualizado.estado}.`;
            this.consultarListado(this.paginaActual);
          },
          error: (err) => {
            const info = this.errorFinanzas.procesarError(err);
            this.mensajeErrorFormulario = info.mensaje;
            this.requiereRecargaFormulario = info.status === 409;
          },
        });
      return;
    }

    if (evento.payloadCrear) {
      this.asientosService
        .crearManual(evento.payloadCrear)
        .pipe(
          finalize(() => {
            this.guardandoFormulario = false;
            this.cdr.markForCheck();
          }),
        )
        .subscribe({
          next: (creado) => {
            this.asientoSeleccionado = creado;
            this.mostrarFormulario = false;
            this.mensajeExitoGlobal = `Asiento ${creado.numeroAsiento} registrado en estado ${creado.estado}.`;
            this.consultarListado(1);
          },
          error: (err) => {
            const info = this.errorFinanzas.procesarError(err);
            this.mensajeErrorFormulario = info.mensaje;
            this.requiereRecargaFormulario = info.status === 409;
          },
        });
    } else {
      this.guardandoFormulario = false;
    }
  }

  recargarFormularioDesdeServidor(asientoContableId: number): void {
    this.guardandoFormulario = true;
    this.mensajeErrorFormulario = null;
    this.asientosService
      .obtenerPorId(asientoContableId)
      .pipe(
        finalize(() => {
          this.guardandoFormulario = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (fresco) => {
          this.requiereRecargaFormulario = false;
          this.asientoEnEdicion = fresco;
          this.asientoSeleccionado = fresco;
          this.formComponent?.aplicarAsientoRecargado(fresco);
          this.consultarListado(this.paginaActual);
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorFormulario = info.mensaje;
        },
      });
  }

  contabilizarAsiento(asiento: AsientoContableConsultaDto): void {
    if (this.procesandoContabilizacion || !this.puedeContabilizarFila(asiento)) return;
    this.procesandoContabilizacion = true;
    this.mensajeErrorGlobal = null;
    this.requiereRecargaGlobal = false;
    this.asientoIdRecargaGlobal = null;
    this.mensajeExitoGlobal = null;

    this.asientosService
      .contabilizar(asiento.asientoContableId, { rowVersion: asiento.rowVersion })
      .pipe(
        finalize(() => {
          this.procesandoContabilizacion = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          const sufijo =
            resp.tipoResultado === 'EXISTENTE' ? ' (respuesta idempotente)' : '';
          this.mensajeExitoGlobal =
            `${resp.mensaje || `Asiento ${resp.numeroAsiento} contabilizado.`}${sufijo}`;
          this.abrirDetalle(resp.asientoContableId);
          this.consultarListado(this.paginaActual);
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorGlobal = info.mensaje;
          if (info.status === 409) {
            this.requiereRecargaGlobal = true;
            this.asientoIdRecargaGlobal = asiento.asientoContableId;
          }
        },
      });
  }

  abrirModalReversion(asiento: AsientoContableConsultaDto): void {
    if (!this.puedeReversarFila(asiento)) return;
    this.mensajeErrorReversion = null;
    this.requiereRecargaReversion = false;
    this.asientoParaReversar = asiento;
    this.cdr.markForCheck();
  }

  cerrarModalReversion(): void {
    this.asientoParaReversar = null;
    this.mensajeErrorReversion = null;
    this.requiereRecargaReversion = false;
  }

  ejecutarReversion(dto: ReversarAsientoContableDto): void {
    if (!this.asientoParaReversar || this.procesandoReversion) return;
    const idOriginal = this.asientoParaReversar.asientoContableId;
    this.procesandoReversion = true;
    this.mensajeErrorReversion = null;
    this.requiereRecargaReversion = false;
    this.mensajeExitoGlobal = null;

    this.asientosService
      .reversar(idOriginal, dto)
      .pipe(
        finalize(() => {
          this.procesandoReversion = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.asientoParaReversar = null;
          this.resultadoReversion = resp;
          this.mensajeExitoGlobal = `${resp.mensaje} (${resp.asientoReversion.numeroAsiento})`;
          this.asientosService.obtenerPorId(resp.asientoOriginalId).subscribe({
            next: (originalActualizado) => {
              this.asientoSeleccionado = originalActualizado;
              this.cdr.markForCheck();
            },
          });
          this.consultarListado(this.paginaActual);
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorReversion = info.mensaje;
          this.requiereRecargaReversion = info.status === 409;
        },
      });
  }

  recargarAsientoParaReversion(): void {
    if (!this.asientoParaReversar) return;
    const id = this.asientoParaReversar.asientoContableId;
    this.procesandoReversion = true;
    this.asientosService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.procesandoReversion = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (fresco) => {
          this.requiereRecargaReversion = false;
          this.mensajeErrorReversion = null;
          this.asientoSeleccionado = fresco;
          if (this.puedeReversarFila(fresco)) {
            this.asientoParaReversar = fresco;
          } else {
            this.asientoParaReversar = null;
            this.mensajeErrorGlobal = `El asiento ${fresco.numeroAsiento} ya fue modificado o reversado anteriormente.`;
          }
          this.consultarListado(this.paginaActual);
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorReversion = info.mensaje;
        },
      });
  }

  recargarTrasConcurrenciaGlobal(): void {
    const id = this.asientoIdRecargaGlobal;
    this.requiereRecargaGlobal = false;
    this.mensajeErrorGlobal = null;
    this.asientoIdRecargaGlobal = null;
    if (id) {
      this.abrirDetalle(id);
    }
    this.consultarListado(this.paginaActual);
  }

  abrirDetalleDesdeTablaConContabilizar(asiento: AsientoContableConsultaDto): void {
    this.abrirDetalle(asiento.asientoContableId);
  }
}
