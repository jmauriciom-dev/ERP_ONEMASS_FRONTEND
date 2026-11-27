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
import { MATRIZ_ACCESO_FASE5B } from '../../../../../../core/config/acceso.config';
import { Proveedor } from '../../../../../../core/models/compras/proveedor';
import {
  AmbitoNotaCreditoDebito,
  AplicacionNotaCreditoDebitoDto,
  ClienteListaDto,
  ComprobanteProveedorListaDto,
  ComprobanteVentaListaDto,
  CuentaContableDto,
  CuentaPorCobrarListaDto,
  CuentaPorPagarListaDto,
  GuardarNotaCreditoDebitoDto,
  LineaNotaCreditoDebitoDto,
  NotaCreditoDebitoDto,
  NotaCreditoDebitoFiltroDto,
  PeriodoContableDto,
  TipoNotaCreditoDebito,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import { ProveedorService } from '../../../../../../core/services/compras/proveedor.service';
import {
  ClientesService,
  ComprobantesProveedorService,
  ComprobantesVentaService,
  CuentasContablesService,
  CuentasPorCobrarService,
  CuentasPorPagarService,
  ErrorFinanzasService,
  NotasCreditoDebitoService,
  PeriodosContablesService,
} from '../../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import { formatearFechaPeru } from '../../../../../../shared/utils/asientos-manuales.util';
import {
  CATALOGO_09_MOTIVOS_NC,
  CATALOGO_10_MOTIVOS_ND,
  badgeEstadoFase5,
  usuarioTienePermisoFase5,
  validarAplicacionImporteSaldo,
  validarNotaCreditoDebitoPrevia,
} from '../../../../../../shared/utils/contabilidad-fase5.util';
import { fechaHoyIso } from '../../../../../../shared/utils/finanzas-fase3.util';

export interface DocumentoOrigenOpcion {
  comprobanteId: number;
  ambito: AmbitoNotaCreditoDebito;
  serieNumero: string;
  fechaEmision: string;
  terceroId: number;
  terceroNombre: string;
  terceroRuc: string;
  monedaCodigo: string;
  importeTotal: number;
  cuentaOrigenId: number | null;
  codigoCuentaOrigen: string | null;
  saldoDisponible: number;
  rowVersionCuentaOrigen: string | null;
}

@Component({
  selector: 'app-notas-credito-debito-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './notas-credito-debito-page.html',
  styleUrl: './notas-credito-debito-page.css',
})
export class NotasCreditoDebitoPage implements OnInit {
  private readonly notasService = inject(NotasCreditoDebitoService);
  private readonly comprobantesVentaService = inject(ComprobantesVentaService);
  private readonly comprobantesProveedorService = inject(ComprobantesProveedorService);
  private readonly cxcService = inject(CuentasPorCobrarService);
  private readonly cxpService = inject(CuentasPorPagarService);
  private readonly clientesService = inject(ClientesService);
  private readonly proveedorService = inject(ProveedorService);
  private readonly cuentasService = inject(CuentasContablesService);
  private readonly periodosService = inject(PeriodosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();
  private readonly consultarNotas$ = new Subject<number>();

  readonly rolesOperacion = [...MATRIZ_ACCESO_FASE5B.NOTAS_OPERACION];
  readonly badgeEstado = badgeEstadoFase5;
  readonly formatearFecha = formatearFechaPeru;

  cargando = false;
  procesandoAccion = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;
  requiereRecarga = false;

  // Catálogos reales
  cuentasMovimiento: CuentaContableDto[] = [];
  clientes: ClienteListaDto[] = [];
  proveedores: Proveedor[] = [];
  comprobantesVenta: ComprobanteVentaListaDto[] = [];
  comprobantesProveedor: ComprobanteProveedorListaDto[] = [];
  cuentasCobrar: CuentaPorCobrarListaDto[] = [];
  cuentasPagar: CuentaPorPagarListaDto[] = [];
  periodosAbiertos: PeriodoContableDto[] = [];

  // Bandeja paginada
  filtro: NotaCreditoDebitoFiltroDto = {
    ambito: '',
    tipoNota: '',
    estado: '',
    clienteId: null,
    proveedorId: null,
    fechaDesde: '',
    fechaHasta: '',
    serieNumero: '',
    monedaCodigo: '',
    pagina: 1,
    tamanoPagina: 20,
  };
  filtroComprobanteOriginal = '';
  items: NotaCreditoDebitoDto[] = [];
  totalRegistros = 0;
  totalPaginas = 1;
  paginaActual = 1;

  // Detalle + Aplicaciones
  notaSeleccionada: NotaCreditoDebitoDto | null = null;
  aplicacionesNota: AplicacionNotaCreditoDebitoDto[] = [];

  // Formulario Crear / Editar BORRADOR
  mostrarFormulario = false;
  editandoNotaId: number | null = null;
  editandoRowVersion = '';
  busquedaComprobante = '';
  documentoOrigenSeleccionado: DocumentoOrigenOpcion | null = null;
  form = this.crearFormularioInicial();

  // Modal Aplicar
  modalAplicarAbierto = false;
  aplicarMonto = 0;
  aplicarFecha = fechaHoyIso();
  aplicarObservacion = '';
  aplicarRowVersionCuenta = '';

  // Modal Revertir
  modalRevertirAbierto = false;
  revertirMotivo = '';
  revertirFecha = fechaHoyIso();
  revertirPeriodoId: number | null = null;

  private focoPrevioModal: HTMLElement | null = null;
  @ViewChild('dialogAplicarCard') dialogAplicarCard?: ElementRef<HTMLElement>;
  @ViewChild('dialogRevertirCard') dialogRevertirCard?: ElementRef<HTMLElement>;

  get puedeOperar(): boolean {
    return usuarioTienePermisoFase5(this.auth.usuario()?.roles, this.rolesOperacion);
  }

  get motivosSunatDisponibles() {
    return this.form.tipoNota === 'NOTA_CREDITO'
      ? CATALOGO_09_MOTIVOS_NC
      : CATALOGO_10_MOTIVOS_ND;
  }

  get documentosOrigenFiltrados(): DocumentoOrigenOpcion[] {
    const query = this.busquedaComprobante.trim().toLowerCase();
    const lista: DocumentoOrigenOpcion[] =
      this.form.ambito === 'VENTA'
        ? this.comprobantesVenta.map((cv) => {
            const cxc = this.cuentasCobrar.find(
              (c) => c.comprobanteVentaId === cv.comprobanteVentaId,
            );
            return {
              comprobanteId: cv.comprobanteVentaId,
              ambito: 'VENTA' as const,
              serieNumero: `${cv.serie}-${cv.numero}`,
              fechaEmision: cv.fechaEmision,
              terceroId: cv.clienteId,
              terceroNombre: cv.clienteRazonSocial || `Cliente #${cv.clienteId}`,
              terceroRuc: cv.clienteDocumento || '',
              monedaCodigo: cv.monedaCodigo || 'PEN',
              importeTotal: cv.importeTotal,
              cuentaOrigenId: cxc?.cuentaPorCobrarId ?? cv.cuentaPorCobrarId ?? null,
              codigoCuentaOrigen: cxc?.codigo ?? null,
              saldoDisponible: cxc ? cxc.saldoPendiente : cv.importeTotal,
              rowVersionCuentaOrigen: cxc?.rowVersion ?? null,
            };
          })
        : this.comprobantesProveedor.map((cp) => {
            const cxp = this.cuentasPagar.find(
              (c) => c.comprobanteProveedorId === cp.comprobanteProveedorId,
            );
            return {
              comprobanteId: cp.comprobanteProveedorId,
              ambito: 'COMPRA' as const,
              serieNumero: `${cp.serie}-${cp.numero}`,
              fechaEmision: cp.fechaEmision,
              terceroId: cp.proveedorId,
              terceroNombre: cp.proveedorNombre,
              terceroRuc: cp.proveedorRuc,
              monedaCodigo: cp.monedaCodigo || 'PEN',
              importeTotal: cp.importeTotal,
              cuentaOrigenId: cxp?.cuentaPorPagarId ?? null,
              codigoCuentaOrigen: cxp?.codigo ?? null,
              saldoDisponible: cxp ? cxp.saldoPendiente : cp.importeTotal,
              rowVersionCuentaOrigen: null,
            };
          });

    if (!query) return lista.slice(0, 30);
    return lista
      .filter(
        (d) =>
          d.serieNumero.toLowerCase().includes(query) ||
          d.terceroNombre.toLowerCase().includes(query) ||
          d.terceroRuc.toLowerCase().includes(query),
      )
      .slice(0, 30);
  }

  get baseImponiblePreview(): number {
    return Number(
      this.form.lineas
        .reduce((acc, l) => acc + Number(l.cantidad || 0) * Number(l.valorUnitario || 0), 0)
        .toFixed(2),
    );
  }

  get igvPreview(): number {
    const pct = Number(this.form.porcentajeIgv || 0) / 100;
    return Number(
      this.form.lineas
        .filter((l) => l.afectoIgv)
        .reduce(
          (acc, l) => acc + Number(l.cantidad || 0) * Number(l.valorUnitario || 0) * pct,
          0,
        )
        .toFixed(2),
    );
  }

  get totalNotaPreview(): number {
    return Number((this.baseImponiblePreview + this.igvPreview).toFixed(2));
  }

  get saldoProyectadoCuentaOrigen(): number {
    const saldoActual = Number(this.documentoOrigenSeleccionado?.saldoDisponible ?? 0);
    if (this.form.tipoNota === 'NOTA_CREDITO') {
      return Number(Math.max(0, saldoActual - this.totalNotaPreview).toFixed(2));
    }
    return Number((saldoActual + this.totalNotaPreview).toFixed(2));
  }

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => this.mostrarFormulario && !this.procesandoAccion,
      this.destroyRef,
    );

    this.consultarNotas$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = null;
          this.requiereRecarga = false;
          this.items = [];
          this.cdr.detectChanges();
        }),
        switchMap((pagina) => {
          const filtroActual: NotaCreditoDebitoFiltroDto = {
            ...this.filtro,
            pagina,
            comprobanteVentaOrigenId:
              this.filtro.ambito === 'VENTA' && Number(this.filtroComprobanteOriginal) > 0
                ? Number(this.filtroComprobanteOriginal)
                : null,
            comprobanteProveedorOrigenId:
              this.filtro.ambito === 'COMPRA' && Number(this.filtroComprobanteOriginal) > 0
                ? Number(this.filtroComprobanteOriginal)
                : null,
          };
          return this.notasService.listar(filtroActual).pipe(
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
      .subscribe((pag) => {
        this.items = pag.items;
        this.totalRegistros = pag.totalRegistros;
        this.totalPaginas = pag.totalPaginas || 1;
        this.paginaActual = pag.pagina || 1;
        this.cdr.detectChanges();
      });

    this.recargar$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = null;
          this.requiereRecarga = false;
          this.items = [];
          this.notaSeleccionada = null;
          this.aplicacionesNota = [];
          this.mostrarFormulario = false;
          this.documentoOrigenSeleccionado = null;
          this.filtro.sucursalId = sucursalId;
          this.paginaActual = 1;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            clientes: this.clientesService.listar().pipe(catchError(() => of([]))),
            proveedores: this.proveedorService.getProveedores().pipe(catchError(() => of([]))),
            compVenta: this.comprobantesVentaService.listar(sucursalId).pipe(catchError(() => of([]))),
            compProv: this.comprobantesProveedorService.listar().pipe(catchError(() => of([]))),
            cxc: this.cxcService.listar({ sucursalId }).pipe(catchError(() => of([]))),
            cxp: this.cxpService.listar().pipe(catchError(() => of([]))),
            periodos: this.periodosService.listar().pipe(catchError(() => of([]))),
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
        this.clientes = res.clientes;
        this.proveedores = res.proveedores;
        this.comprobantesVenta = res.compVenta;
        this.comprobantesProveedor = res.compProv;
        this.cuentasCobrar = res.cxc;
        this.cuentasPagar = res.cxp;
        this.periodosAbiertos = res.periodos.filter((p) => p.estado === 'Abierto');
        if (!this.revertirPeriodoId && this.periodosAbiertos.length > 0) {
          this.revertirPeriodoId = this.periodosAbiertos[0].periodoContableId;
        }
        this.cargando = false;
        this.consultarListado(1);
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  cargarCatalogosYListado(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  consultarListado(pagina = 1): void {
    this.consultarNotas$.next(pagina);
  }

  limpiarFiltros(): void {
    this.filtro = {
      ambito: '',
      tipoNota: '',
      estado: '',
      clienteId: null,
      proveedorId: null,
      fechaDesde: '',
      fechaHasta: '',
      serieNumero: '',
      monedaCodigo: '',
      sucursalId: this.sucursalContext.sucursalConsultaEfectivaId(),
      pagina: 1,
      tamanoPagina: 20,
    };
    this.filtroComprobanteOriginal = '';
    this.consultarListado(1);
  }

  abrirNuevaNota(): void {
    this.editandoNotaId = null;
    this.editandoRowVersion = '';
    this.documentoOrigenSeleccionado = null;
    this.busquedaComprobante = '';
    this.form = this.crearFormularioInicial();
    this.mostrarFormulario = true;
    this.mensajeError = null;
    this.requiereRecarga = false;
  }

  abrirEditarNota(nota: NotaCreditoDebitoDto): void {
    if (nota.estado !== 'BORRADOR') return;
    this.editandoNotaId = nota.notaCreditoDebitoId;
    this.editandoRowVersion = nota.rowVersion;
    this.form = {
      ambito: nota.ambito,
      tipoNota: nota.tipoNota,
      codigoMotivoSunat: nota.codigoMotivoSunat,
      serie: nota.serie,
      numero: nota.numero,
      fechaEmision: nota.fechaEmision?.slice(0, 10) || fechaHoyIso(),
      fechaContable: nota.fechaContable?.slice(0, 10) || fechaHoyIso(),
      comprobanteOrigenId: nota.comprobanteOrigenId,
      motivoSustento: nota.motivoSustento,
      monedaCodigo: nota.monedaCodigo || 'PEN',
      tipoCambio: nota.tipoCambio ?? null,
      porcentajeIgv: nota.porcentajeIgv ?? 18,
      aplicacionTotal: false,
      lineas:
        nota.lineas && nota.lineas.length > 0
          ? nota.lineas.map((l) => ({ ...l }))
          : [this.crearLineaVacia()],
    };
    this.seleccionarComprobanteOrigenPorId(nota.comprobanteOrigenId);
    this.mostrarFormulario = true;
    this.mensajeError = null;
    this.requiereRecarga = false;
  }

  onCambioAmbitoOTipoFormulario(): void {
    const motivos = this.motivosSunatDisponibles;
    if (!motivos.some((m) => m.codigo === this.form.codigoMotivoSunat)) {
      this.form.codigoMotivoSunat = motivos[0]?.codigo ?? '01';
    }
    this.documentoOrigenSeleccionado = null;
    this.form.comprobanteOrigenId = 0;
  }

  seleccionarComprobanteOrigenPorId(comprobanteId: number | null): void {
    const id = Number(comprobanteId || 0);
    this.form.comprobanteOrigenId = id;
    const encontrado =
      this.documentosOrigenFiltrados.find((d) => d.comprobanteId === id) ?? null;
    this.documentoOrigenSeleccionado = encontrado;
    if (encontrado) {
      this.form.monedaCodigo = encontrado.monedaCodigo || 'PEN';
      if (encontrado.ambito === 'COMPRA' && encontrado.cuentaOrigenId && !encontrado.rowVersionCuentaOrigen) {
        this.cxpService
          .obtenerPorId(encontrado.cuentaOrigenId)
          .pipe(catchError(() => of(null)))
          .subscribe((det) => {
            if (det && this.documentoOrigenSeleccionado?.comprobanteId === id) {
              this.documentoOrigenSeleccionado = {
                ...this.documentoOrigenSeleccionado,
                saldoDisponible: det.saldoPendiente,
                rowVersionCuentaOrigen: det.rowVersion ?? null,
              };
              this.cdr.detectChanges();
            }
          });
      }
    }
  }

  agregarLinea(): void {
    this.form.lineas.push(this.crearLineaVacia());
  }

  quitarLinea(index: number): void {
    if (this.form.lineas.length <= 1) return;
    this.form.lineas.splice(index, 1);
  }

  guardarNota(): void {
    if (this.procesandoAccion || !this.puedeOperar) return;
    const errorLocal = validarNotaCreditoDebitoPrevia({
      tipoNota: this.form.tipoNota,
      comprobanteOrigenId: this.form.comprobanteOrigenId,
      serie: this.form.serie,
      numero: this.form.numero,
      codigoMotivoSunat: this.form.codigoMotivoSunat,
      motivoSustento: this.form.motivoSustento,
      monedaCodigo: this.form.monedaCodigo,
      tipoCambio: this.form.tipoCambio,
      importeTotal: this.totalNotaPreview,
      saldoDisponibleOrigen: this.documentoOrigenSeleccionado?.saldoDisponible ?? null,
    });
    if (errorLocal) {
      this.mensajeError = errorLocal;
      return;
    }

    if (this.form.lineas.some((l) => !l.cuentaContableId || !l.descripcion.trim() || l.cantidad <= 0 || l.valorUnitario <= 0)) {
      this.mensajeError =
        'Cada línea debe tener cuenta contable, descripción, cantidad > 0 y valor unitario > 0.';
      return;
    }

    const dto: GuardarNotaCreditoDebitoDto = {
      ambito: this.form.ambito,
      tipoNota: this.form.tipoNota,
      codigoMotivoSunat: this.form.codigoMotivoSunat,
      serie: this.form.serie.trim().toUpperCase(),
      numero: this.form.numero.trim(),
      fechaEmision: this.form.fechaEmision,
      fechaContable: this.form.fechaContable,
      comprobanteOrigenId: Number(this.form.comprobanteOrigenId),
      motivoSustento: this.form.motivoSustento.trim(),
      monedaCodigo: this.form.monedaCodigo,
      tipoCambio:
        this.form.monedaCodigo === 'PEN' ? null : Number(this.form.tipoCambio || 1),
      porcentajeIgv: Number(this.form.porcentajeIgv),
      aplicacionTotal: Boolean(this.form.aplicacionTotal),
      lineas: this.form.lineas.map((l) => ({
        cuentaContableId: Number(l.cuentaContableId),
        descripcion: l.descripcion.trim(),
        cantidad: Number(l.cantidad),
        valorUnitario: Number(l.valorUnitario),
        afectoIgv: Boolean(l.afectoIgv),
      })),
    };

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.requiereRecarga = false;

    const obs$ = this.editandoNotaId
      ? this.notasService.actualizar(this.editandoNotaId, {
          ...dto,
          rowVersion: this.editandoRowVersion,
        })
      : this.notasService.crear(dto);

    obs$
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = this.editandoNotaId
            ? `Nota ${resp.serie}-${resp.numero} actualizada correctamente.`
            : `Nota ${resp.serie}-${resp.numero} creada en estado ${resp.estado}.`;
          this.mostrarFormulario = false;
          this.verDetalle(resp.notaCreditoDebitoId);
          this.consultarListado(this.paginaActual);
        },
        error: (err) => this.manejarError(err),
      });
  }

  verDetalle(id: number): void {
    this.cargando = true;
    this.mensajeError = null;
    forkJoin({
      nota: this.notasService.obtenerPorId(id),
      aplicaciones: this.notasService.listarAplicaciones(id).pipe(catchError(() => of([]))),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: ({ nota, aplicaciones }) => {
          this.notaSeleccionada = nota;
          this.aplicacionesNota = aplicaciones;
          if (nota.ambito === 'VENTA' && nota.cuentaPorCobrarId && !nota.rowVersionCuentaOrigen) {
            const cxc = this.cuentasCobrar.find((c) => c.cuentaPorCobrarId === nota.cuentaPorCobrarId);
            if (cxc) this.aplicarRowVersionCuenta = cxc.rowVersion;
          } else if (nota.ambito === 'COMPRA' && nota.cuentaPorPagarId) {
            this.cxpService
              .obtenerPorId(nota.cuentaPorPagarId)
              .pipe(catchError(() => of(null)))
              .subscribe((det) => {
                if (det?.rowVersion) {
                  this.aplicarRowVersionCuenta = det.rowVersion;
                }
              });
          }
        },
        error: (err) => this.manejarError(err),
      });
  }

  emitirNota(nota: NotaCreditoDebitoDto): void {
    if (this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.notasService
      .emitir(nota.notaCreditoDebitoId, nota.rowVersion)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.notaSeleccionada = resp;
          this.mensajeExito = `Nota ${resp.serie}-${resp.numero} emitida correctamente.`;
          this.consultarListado(this.paginaActual);
        },
        error: (err) => this.manejarError(err),
      });
  }

  contabilizarNota(nota: NotaCreditoDebitoDto): void {
    if (this.procesandoAccion || !this.puedeOperar) return;
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.mensajeExito = null;
    this.notasService
      .contabilizar(nota.notaCreditoDebitoId, nota.rowVersion)
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = `${resp.tipoResultado}: ${resp.mensaje}`;
          this.verDetalle(nota.notaCreditoDebitoId);
          this.consultarListado(this.paginaActual);
        },
        error: (err) => this.manejarError(err),
      });
  }

  abrirModalAplicar(nota: NotaCreditoDebitoDto): void {
    if (typeof document !== 'undefined') {
      this.focoPrevioModal =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.notaSeleccionada = nota;
    this.aplicarMonto = Number(nota.saldoDisponible || 0);
    this.aplicarFecha = fechaHoyIso();
    this.aplicarObservacion = `Aplicación nota ${nota.serie}-${nota.numero}`;
    if (nota.rowVersionCuentaOrigen) {
      this.aplicarRowVersionCuenta = nota.rowVersionCuentaOrigen;
    }
    this.modalAplicarAbierto = true;
    setTimeout(() => this.dialogAplicarCard?.nativeElement.focus());
  }

  cerrarModalAplicar(): void {
    this.modalAplicarAbierto = false;
    this.focoPrevioModal?.focus();
    this.focoPrevioModal = null;
  }

  confirmarAplicar(): void {
    if (!this.notaSeleccionada || this.procesandoAccion) return;
    const errVal = validarAplicacionImporteSaldo(
      Number(this.aplicarMonto),
      Number(this.notaSeleccionada.saldoDisponible || 0),
    );
    if (errVal) {
      this.mensajeError = errVal;
      return;
    }
    if (!this.aplicarRowVersionCuenta.trim()) {
      this.mensajeError =
        'Falta RowVersion vigente de la cuenta origen (CxC/CxP). Recarga datos antes de aplicar.';
      this.requiereRecarga = true;
      return;
    }

    this.procesandoAccion = true;
    this.mensajeError = null;
    this.notasService
      .aplicar(this.notaSeleccionada.notaCreditoDebitoId, {
        montoAplicar: Number(this.aplicarMonto),
        fechaAplicacion: this.aplicarFecha || null,
        observacion: this.aplicarObservacion.trim() || null,
        rowVersionNota: this.notaSeleccionada.rowVersion,
        rowVersionCuentaOrigen: this.aplicarRowVersionCuenta.trim(),
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = `Nota ${resp.serie}-${resp.numero} aplicada correctamente.`;
          this.cerrarModalAplicar();
          this.verDetalle(resp.notaCreditoDebitoId);
          this.consultarListado(this.paginaActual);
        },
        error: (err) => this.manejarError(err),
      });
  }

  abrirModalRevertir(nota: NotaCreditoDebitoDto): void {
    if (typeof document !== 'undefined') {
      this.focoPrevioModal =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    this.notaSeleccionada = nota;
    this.revertirMotivo = '';
    this.revertirFecha = fechaHoyIso();
    this.modalRevertirAbierto = true;
    setTimeout(() => this.dialogRevertirCard?.nativeElement.focus());
  }

  cerrarModalRevertir(): void {
    this.modalRevertirAbierto = false;
    this.focoPrevioModal?.focus();
    this.focoPrevioModal = null;
  }

  confirmarRevertir(): void {
    if (!this.notaSeleccionada || this.procesandoAccion) return;
    if (this.revertirMotivo.trim().length < 5) {
      this.mensajeError = 'El motivo de reversión es obligatorio (mínimo 5 caracteres).';
      return;
    }
    this.procesandoAccion = true;
    this.mensajeError = null;
    this.notasService
      .revertir(this.notaSeleccionada.notaCreditoDebitoId, {
        motivo: this.revertirMotivo.trim(),
        fechaReversion: this.revertirFecha || null,
        periodoReversionId: this.revertirPeriodoId,
        rowVersion: this.notaSeleccionada.rowVersion,
      })
      .pipe(
        finalize(() => {
          this.procesandoAccion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.mensajeExito = `Nota ${resp.serie}-${resp.numero} revertida correctamente.`;
          this.cerrarModalRevertir();
          this.verDetalle(resp.notaCreditoDebitoId);
          this.consultarListado(this.paginaActual);
        },
        error: (err) => this.manejarError(err),
      });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.procesandoAccion) return;
    if (this.modalAplicarAbierto) this.cerrarModalAplicar();
    if (this.modalRevertirAbierto) this.cerrarModalRevertir();
  }

  recargarTrasConcurrencia(): void {
    this.requiereRecarga = false;
    this.mensajeError = null;
    if (this.notaSeleccionada) {
      this.verDetalle(this.notaSeleccionada.notaCreditoDebitoId);
    }
    this.consultarListado(this.paginaActual);
  }

  rutaComprobanteOriginal(nota: NotaCreditoDebitoDto): string[] {
    return nota.ambito === 'VENTA'
      ? [
          '/contabilidad/ventas-cxc/comprobantes',
          String(nota.comprobanteVentaOrigenId ?? nota.comprobanteOrigenId),
        ]
      : ['/contabilidad/cuentas-por-pagar/comprobantes'];
  }

  rutaCuentaOrigen(nota: NotaCreditoDebitoDto): string[] | null {
    if (nota.ambito === 'VENTA' && nota.cuentaPorCobrarId) {
      return ['/contabilidad/ventas-cxc/cuentas-por-cobrar', String(nota.cuentaPorCobrarId)];
    }
    if (nota.ambito === 'COMPRA' && nota.cuentaPorPagarId) {
      return ['/contabilidad/cuentas-por-pagar/cuentas', String(nota.cuentaPorPagarId)];
    }
    return null;
  }

  private manejarError(err: unknown): void {
    const detalle = this.errorService.procesarError(err);
    this.mensajeError = detalle.mensaje;
    this.requiereRecarga = detalle.requiereRecargar || detalle.esConflictoRowVersion;
  }

  private crearLineaVacia(): LineaNotaCreditoDebitoDto {
    return {
      cuentaContableId: 0,
      descripcion: '',
      cantidad: 1,
      valorUnitario: 0,
      afectoIgv: true,
    };
  }

  private crearFormularioInicial() {
    return {
      ambito: 'VENTA' as AmbitoNotaCreditoDebito,
      tipoNota: 'NOTA_CREDITO' as TipoNotaCreditoDebito,
      codigoMotivoSunat: '04',
      serie: 'FC01',
      numero: '',
      fechaEmision: fechaHoyIso(),
      fechaContable: fechaHoyIso(),
      comprobanteOrigenId: 0,
      motivoSustento: '',
      monedaCodigo: 'PEN',
      tipoCambio: null as number | null,
      porcentajeIgv: 18,
      aplicacionTotal: false,
      lineas: [this.crearLineaVacia()],
    };
  }
}
