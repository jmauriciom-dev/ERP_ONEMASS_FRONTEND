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
import { MATRIZ_ACCESO_FASE5D } from '../../../../../../core/config/acceso.config';
import { Proveedor } from '../../../../../../core/models/compras/proveedor';
import {
  ClienteListaDto,
  CuentaBancariaDto,
  CuentaContableDto,
  CuentaPorCobrarListaDto,
  CuentaPorPagarListaDto,
  DetraccionFiltroDto,
  DetraccionMasivaRespuestaDto,
  DetraccionSpotDto,
  EntidadBancariaDto,
  OperacionSujetaDetraccionDto,
  ParametrizacionDetraccionDto,
  SimulacionDetraccionRespuestaDto,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import { ProveedorService } from '../../../../../../core/services/compras/proveedor.service';
import {
  ClientesService,
  ContextoSucursalFinanzasService,
  CuentasBancariasService,
  CuentasContablesService,
  CuentasPorCobrarService,
  CuentasPorPagarService,
  DetraccionesSpotService,
  EntidadesBancariasService,
  ErrorFinanzasService,
} from '../../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import { formatearFechaPeru } from '../../../../../../shared/utils/asientos-manuales.util';
import {
  badgeEstadoFase5,
  descargarArchivoBlob,
  usuarioTienePermisoFase5,
  validarAplicacionImporteSaldo,
} from '../../../../../../shared/utils/contabilidad-fase5.util';
import { fechaHoyIso } from '../../../../../../shared/utils/finanzas-fase3.util';

export type TabDetracciones = 'bandeja' | 'sujetas' | 'parametrizacion';

@Component({
  selector: 'app-detracciones-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './detracciones-page.html',
  styleUrl: './detracciones-page.css',
})
export class DetraccionesPage implements OnInit {
  private readonly detraccionesService = inject(DetraccionesSpotService);
  private readonly cuentasService = inject(CuentasContablesService);
  private readonly cuentasBancariasService = inject(CuentasBancariasService);
  private readonly entidadesBancariasService = inject(EntidadesBancariasService);
  private readonly clientesService = inject(ClientesService);
  private readonly proveedorService = inject(ProveedorService);
  private readonly cxcService = inject(CuentasPorCobrarService);
  private readonly cxpService = inject(CuentasPorPagarService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargarTodo$ = new Subject<number | null>();
  private readonly consultarBandeja$ = new Subject<void>();

  readonly rolesContabilidad = [...MATRIZ_ACCESO_FASE5D.DETRACCIONES_CONTABILIDAD];
  readonly rolesTesoreria = [...MATRIZ_ACCESO_FASE5D.DETRACCIONES_TESORERIA];
  readonly rolesParametrizacion = [...MATRIZ_ACCESO_FASE5D.DETRACCIONES_PARAMETRIZACION];
  readonly badgeEstado = badgeEstadoFase5;
  readonly formatearFecha = formatearFechaPeru;

  tabActivo: TabDetracciones = 'bandeja';
  modoListado: 'historial' | 'pendientes' = 'historial';

  cargando = false;
  procesandoAccion = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;
  requiereRecarga = false;

  // Catálogos
  cuentasMovimiento: CuentaContableDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  entidadesBancarias: EntidadBancariaDto[] = [];
  clientes: ClienteListaDto[] = [];
  proveedores: Proveedor[] = [];
  cuentasCobrar: CuentaPorCobrarListaDto[] = [];
  cuentasPagar: CuentaPorPagarListaDto[] = [];

  // Bandeja
  filtro: DetraccionFiltroDto = {
    ambito: '',
    estado: '',
    anio: new Date().getFullYear(),
    mes: null,
    clienteId: null,
    proveedorId: null,
    serieNumero: '',
    codigoBienServicio: '',
    fechaDepositoDesde: '',
    fechaDepositoHasta: '',
    sucursalId: null,
  };
  items: DetraccionSpotDto[] = [];
  detraccionSeleccionada: DetraccionSpotDto | null = null;
  rowVersionCuentaOrigenDetalle = '';

  // Operaciones sujetas / Masiva / Simulación
  sujetasFiltro = {
    anio: new Date().getFullYear(),
    mes: new Date().getMonth() + 1,
    ambito: 'COMPRA' as 'COMPRA' | 'VENTA',
    importeMinimo: 700,
    sucursalId: null as number | null,
  };
  operacionesSujetas: OperacionSujetaDetraccionDto[] = [];
  codigoBienCalculo = '037';
  simulacionResultado: SimulacionDetraccionRespuestaDto | null = null;
  masivaResultado: DetraccionMasivaRespuestaDto | null = null;

  // Parametrización
  parametrizaciones: ParametrizacionDetraccionDto[] = [];
  mostrarFormParam = false;
  paramEditandoId: number | null = null;
  paramForm = this.crearParamDefault();

  // Modales: deposito / aplicar / revertir
  modalModo: 'deposito' | 'aplicar' | 'revertir' | null = null;
  depForm = {
    numeroConstancia: '',
    numeroOperacion: '',
    fechaDeposito: fechaHoyIso(),
    entidadBancariaId: null as number | null,
    cuentaBancariaDetraccionesId: null as number | null,
    importeDepositado: 0,
    observacion: '',
  };
  aplForm = {
    importeAplicar: 0,
    fechaAplicacion: fechaHoyIso(),
    observacion: '',
  };
  revForm = {
    motivo: '',
    fechaReversion: fechaHoyIso(),
  };

  private focoPrevio: HTMLElement | null = null;
  @ViewChild('dialogDetCard') dialogDetCard?: ElementRef<HTMLElement>;

  get sucursalesDisponibles() {
    return this.contextoSucursal.sucursales();
  }

  get puedeContabilidad(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesContabilidad);
  }

  get puedeTesoreria(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesTesoreria);
  }

  get puedeParametrizar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesParametrizacion);
  }

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => (this.mostrarFormParam || this.modalModo !== null) && !this.procesandoAccion,
      this.destroyRef,
    );

    this.consultarBandeja$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = null;
          this.items = [];
          this.cdr.detectChanges();
        }),
        switchMap(() => {
          const obs$ =
            this.modoListado === 'pendientes'
              ? this.detraccionesService.listarPendientes(this.filtro)
              : this.detraccionesService.listarHistorial(this.filtro);
          return obs$.pipe(
            catchError((err) => {
              this.manejarError(err);
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lista) => {
        this.items = lista;
        this.cdr.detectChanges();
      });

    this.recargarTodo$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = null;
          this.requiereRecarga = false;
          this.items = [];
          this.detraccionSeleccionada = null;
          this.operacionesSujetas = [];
          this.simulacionResultado = null;
          this.masivaResultado = null;
          this.filtro.sucursalId = sucursalId;
          this.sujetasFiltro.sucursalId = sucursalId;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            bancos: this.cuentasBancariasService.listar().pipe(catchError(() => of([]))),
            entidades: this.entidadesBancariasService.listar().pipe(catchError(() => of([]))),
            clientes: this.clientesService.listar().pipe(catchError(() => of([]))),
            proveedores: this.proveedorService.getProveedores().pipe(catchError(() => of([]))),
            cxc: this.cxcService.listar({ sucursalId }).pipe(catchError(() => of([]))),
            cxp: this.cxpService.listar().pipe(catchError(() => of([]))),
            params: this.detraccionesService.listarParametrizaciones().pipe(catchError(() => of([]))),
          }).pipe(
            catchError((err) => {
              this.manejarError(err);
              this.cargando = false;
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        this.cuentasMovimiento = res.cuentas.filter((c) => c.habilitado && c.permiteMovimiento);
        this.cuentasBancarias = res.bancos.filter((b) => b.habilitado);
        this.entidadesBancarias = res.entidades.filter((e) => e.habilitado);
        this.clientes = res.clientes;
        this.proveedores = res.proveedores;
        this.cuentasCobrar = res.cxc;
        this.cuentasPagar = res.cxp;
        this.parametrizaciones = res.params;
        this.cargando = false;
        this.consultarBandeja();
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargarTodo$.next(ctx.sucursalId));
  }

  cargarCatalogosYListado(): void {
    this.recargarTodo$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  consultarBandeja(): void {
    this.consultarBandeja$.next();
  }

  exportarCsv(): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.detraccionesService
      .exportarCsv(this.filtro)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (arch) => {
          descargarArchivoBlob(arch.blob, arch.nombreArchivo);
          this.mensajeExito = `CSV descargado: ${arch.nombreArchivo}`;
        },
        error: (err) => this.manejarError(err),
      });
  }

  consultarOperacionesSujetas(): void {
    this.cargando = true;
    this.mensajeError = null;
    this.detraccionesService
      .listarOperacionesSujetas(this.sujetasFiltro)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.operacionesSujetas = lista;
        },
        error: (err) => this.manejarError(err),
      });
  }

  simularOperacion(op: OperacionSujetaDetraccionDto): void {
    if (this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.detraccionesService
      .simular({
        ambito: op.ambito,
        comprobanteId: op.comprobanteId,
        codigoBienServicio: op.codigoBienServicioSugerido || this.codigoBienCalculo,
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
        },
        error: (err) => this.manejarError(err),
      });
  }

  generarIndividual(op: OperacionSujetaDetraccionDto): void {
    if (!this.puedeContabilidad || this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.detraccionesService
      .calcularIndividual({
        ambito: op.ambito,
        comprobanteId: op.comprobanteId,
        codigoBienServicio: op.codigoBienServicioSugerido || this.codigoBienCalculo,
        sucursalId: this.sujetasFiltro.sucursalId,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (det) => {
          this.mensajeExito = `Detracción #${det.detraccionId} calculada por S/ ${det.importeCalculado.toFixed(2)}.`;
          this.consultarOperacionesSujetas();
          this.consultarBandeja();
        },
        error: (err) => this.manejarError(err),
      });
  }

  generarMasiva(): void {
    if (!this.puedeContabilidad || this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.detraccionesService
      .generarMasiva({
        anio: Number(this.sujetasFiltro.anio),
        mes: Number(this.sujetasFiltro.mes),
        ambito: this.sujetasFiltro.ambito,
        sucursalId: this.sujetasFiltro.sucursalId,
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
          this.mensajeExito = `${res.mensaje} (Generados: ${res.generados}, Existentes: ${res.existentesIdempotentes}, Omitidos: ${res.omitidosNoSujetos})`;
          this.consultarOperacionesSujetas();
          this.consultarBandeja();
        },
        error: (err) => this.manejarError(err),
      });
  }

  verDetalle(id: number): void {
    this.cargando = true;
    this.mensajeError = null;
    this.detraccionesService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (det) => {
          this.detraccionSeleccionada = det;
          this.rowVersionCuentaOrigenDetalle = det.rowVersionCuentaOrigen || '';
          if (!this.rowVersionCuentaOrigenDetalle && det.ambito === 'VENTA' && det.cuentaPorCobrarId) {
            const cxc = this.cuentasCobrar.find((c) => c.cuentaPorCobrarId === det.cuentaPorCobrarId);
            if (cxc?.rowVersion) this.rowVersionCuentaOrigenDetalle = cxc.rowVersion;
          } else if (!this.rowVersionCuentaOrigenDetalle && det.ambito === 'COMPRA' && det.cuentaPorPagarId) {
            this.cxpService
              .obtenerPorId(det.cuentaPorPagarId)
              .pipe(catchError(() => of(null)))
              .subscribe((cp) => {
                if (cp?.rowVersion) this.rowVersionCuentaOrigenDetalle = cp.rowVersion;
              });
          }
        },
        error: (err) => this.manejarError(err),
      });
  }

  contabilizar(det: DetraccionSpotDto): void {
    if (!this.puedeContabilidad || this.procesandoAccion) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.detraccionesService
      .contabilizar(det.detraccionId, det.rowVersion)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.detraccionSeleccionada = res;
          this.mensajeExito = `${res.tipoResultado || 'CONTABILIZADO'}: ${res.mensaje || 'Asiento generado para detracción.'}`;
          this.consultarBandeja();
        },
        error: (err) => this.manejarError(err),
      });
  }

  abrirModal(modo: 'deposito' | 'aplicar' | 'revertir', det: DetraccionSpotDto): void {
    if (typeof document !== 'undefined') {
      this.focoPrevio =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.detraccionSeleccionada = det;
    this.modalModo = modo;
    if (modo === 'deposito') {
      this.depForm = {
        numeroConstancia: det.numeroConstancia || '',
        numeroOperacion: det.numeroOperacion || '',
        fechaDeposito: fechaHoyIso(),
        entidadBancariaId: this.entidadesBancarias[0]?.entidadBancariaId ?? null,
        cuentaBancariaDetraccionesId: this.cuentasBancarias[0]?.cuentaBancariaId ?? null,
        importeDepositado: det.importeCalculado,
        observacion: '',
      };
    } else if (modo === 'aplicar') {
      this.aplForm = {
        importeAplicar: det.saldoPendiente,
        fechaAplicacion: fechaHoyIso(),
        observacion: `Aplicación detracción ${det.serieNumero}`,
      };
    } else {
      this.revForm = { motivo: '', fechaReversion: fechaHoyIso() };
    }
    setTimeout(() => this.dialogDetCard?.nativeElement.focus());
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
    if (!this.detraccionSeleccionada || !this.modalModo || this.procesandoAccion) return;
    const det = this.detraccionSeleccionada;

    if (this.modalModo === 'deposito') {
      if (!this.depForm.numeroConstancia.trim() || !this.depForm.numeroOperacion.trim() || this.depForm.importeDepositado <= 0) {
        this.mensajeError = 'Completa número de constancia, operación e importe depositado > 0.';
        return;
      }
      this.ejecutarPeticionModal(
        this.detraccionesService.registrarDeposito(det.detraccionId, {
          ...this.depForm,
          numeroConstancia: this.depForm.numeroConstancia.trim(),
          numeroOperacion: this.depForm.numeroOperacion.trim(),
          observacion: this.depForm.observacion.trim() || null,
          rowVersion: det.rowVersion,
        }),
        'Constancia y depósito registrados correctamente.',
      );
      return;
    }

    if (this.modalModo === 'aplicar') {
      const errVal = validarAplicacionImporteSaldo(
        Number(this.aplForm.importeAplicar),
        Number(det.saldoPendiente),
      );
      if (errVal) {
        this.mensajeError = errVal;
        return;
      }
      if (!this.rowVersionCuentaOrigenDetalle.trim()) {
        this.mensajeError = 'Falta RowVersion vigente de CxC/CxP. Recarga datos antes de aplicar.';
        this.requiereRecarga = true;
        return;
      }
      this.ejecutarPeticionModal(
        this.detraccionesService.aplicar(det.detraccionId, {
          importeAplicar: Number(this.aplForm.importeAplicar),
          fechaAplicacion: this.aplForm.fechaAplicacion || null,
          observacion: this.aplForm.observacion.trim() || null,
          rowVersionDetraccion: det.rowVersion,
          rowVersionCuentaOrigen: this.rowVersionCuentaOrigenDetalle.trim(),
        }),
        'Detracción aplicada correctamente sobre CxC/CxP.',
      );
      return;
    }

    if (this.revForm.motivo.trim().length < 5) {
      this.mensajeError = 'El motivo de reversión debe tener al menos 5 caracteres.';
      return;
    }
    this.ejecutarPeticionModal(
      this.detraccionesService.reversar(det.detraccionId, {
        motivo: this.revForm.motivo.trim(),
        fechaReversion: this.revForm.fechaReversion || null,
        rowVersion: det.rowVersion,
      }),
      'Detracción revertida correctamente.',
    );
  }

  private ejecutarPeticionModal(obs$: ReturnType<DetraccionesSpotService['obtenerPorId']>, exito: string): void {
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.detraccionSeleccionada = res;
          this.mensajeExito = exito;
          this.cerrarModal();
          this.consultarBandeja();
        },
        error: (err) => this.manejarError(err),
      });
  }

  // Parametrización SPOT
  abrirNuevaParam(): void {
    this.paramEditandoId = null;
    this.paramForm = this.crearParamDefault();
    this.mostrarFormParam = true;
  }

  editarParam(item: ParametrizacionDetraccionDto): void {
    this.paramEditandoId = item.parametrizacionDetraccionId;
    this.paramForm = {
      codigoBienServicio: item.codigoBienServicio,
      descripcion: item.descripcion,
      porcentaje: item.porcentaje,
      importeMinimoSoles: item.importeMinimoSoles,
      baseCalculo: item.baseCalculo,
      redondearAEntero: item.redondearAEntero,
      cuentaPorCobrarId: item.cuentaPorCobrarId,
      cuentaPorPagarId: item.cuentaPorPagarId,
      cuentaBancariaDetraccionesId: item.cuentaBancariaDetraccionesId,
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
      !this.paramForm.codigoBienServicio.trim() ||
      !this.paramForm.descripcion.trim() ||
      this.paramForm.porcentaje <= 0 ||
      !this.paramForm.cuentaPorCobrarId ||
      !this.paramForm.cuentaPorPagarId ||
      !this.paramForm.cuentaBancariaDetraccionesId
    ) {
      this.mensajeError = 'Completa código SUNAT, porcentaje, cuentas contables y cuenta bancaria.';
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    const base = {
      codigoBienServicio: this.paramForm.codigoBienServicio.trim(),
      descripcion: this.paramForm.descripcion.trim(),
      porcentaje: Number(this.paramForm.porcentaje),
      importeMinimoSoles: Number(this.paramForm.importeMinimoSoles),
      baseCalculo: this.paramForm.baseCalculo,
      redondearAEntero: Boolean(this.paramForm.redondearAEntero),
      cuentaPorCobrarId: Number(this.paramForm.cuentaPorCobrarId),
      cuentaPorPagarId: Number(this.paramForm.cuentaPorPagarId),
      cuentaBancariaDetraccionesId: Number(this.paramForm.cuentaBancariaDetraccionesId),
      fechaInicioVigencia: this.paramForm.fechaInicioVigencia,
      fechaFinVigencia: this.paramForm.fechaFinVigencia?.trim() || null,
      activo: Boolean(this.paramForm.activo),
    };
    const obs$ = this.paramEditandoId
      ? this.detraccionesService.actualizarParametrizacion(this.paramEditandoId, {
          ...base,
          rowVersion: this.paramForm.rowVersion,
        })
      : this.detraccionesService.crearParametrizacion(base);

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (p) => {
          this.mensajeExito = `Parametrización SPOT #${p.parametrizacionDetraccionId} guardada.`;
          this.mostrarFormParam = false;
          this.cargarCatalogosYListado();
        },
        error: (err) => this.manejarError(err),
      });
  }

  recargarTrasConcurrencia(): void {
    this.requiereRecarga = false;
    this.mensajeError = null;
    if (this.detraccionSeleccionada) {
      this.verDetalle(this.detraccionSeleccionada.detraccionId);
    }
    this.cargarCatalogosYListado();
  }

  private manejarError(err: unknown): void {
    const detalle = this.errorService.procesarError(err);
    this.mensajeError = detalle.mensaje;
    this.requiereRecarga = detalle.requiereRecargar || detalle.esConflictoRowVersion;
  }

  private crearParamDefault() {
    return {
      codigoBienServicio: '037',
      descripcion: 'Demás servicios gravados con el IGV',
      porcentaje: 12,
      importeMinimoSoles: 700,
      baseCalculo: 'TOTAL_COMPROBANTE',
      redondearAEntero: true,
      cuentaPorCobrarId: 0,
      cuentaPorPagarId: 0,
      cuentaBancariaDetraccionesId: 0,
      fechaInicioVigencia: fechaHoyIso(),
      fechaFinVigencia: '',
      activo: true,
      rowVersion: '',
    };
  }
}
