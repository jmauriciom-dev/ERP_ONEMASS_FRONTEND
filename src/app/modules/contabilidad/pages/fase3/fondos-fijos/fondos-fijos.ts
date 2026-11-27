import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  CajaDto,
  CategoriaEgresoDto,
  CentroCostoListaDto,
  CrearFondoFijoDto,
  CuentaBancariaDto,
  CuentaContableDto,
  DecisionSolicitudAccion,
  EntregaFondoFijoDto,
  EntregarFondoFijoDto,
  FondoFijoDto,
  RegistrarRendicionFondoDto,
  RendicionFondoDetalleCrearDto,
  RendicionFondoFijoDto,
  ReponerFondoFijoDto,
  ReposicionFondoFijoDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  CajaFondoFijoService,
  CentrosCostoService,
  CuentasBancariasService,
  CuentasContablesService,
  ErrorFinanzasService,
  IngresosEgresosTesoreriaService,
} from '../../../../../core/services/finanzas';
import { ContextoSucursalFinanzasService } from '../../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import {
  etiquetaCuentaBancaria,
  exportarTablaCsv,
  fechaHoyIso,
  MEDIOS_PAGO_TESORERIA,
  normalizarReferencia,
  requiereCentroCostoCategoria,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-fondos-fijos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './fondos-fijos.html',
})
export class FondosFijos implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fondoService = inject(CajaFondoFijoService);
  private readonly tesoreriaService = inject(IngresosEgresosTesoreriaService);
  private readonly cuentasBancariasService = inject(CuentasBancariasService);
  private readonly cuentasContablesService = inject(CuentasContablesService);
  private readonly centrosCostoService = inject(CentrosCostoService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly etiquetaCuenta = etiquetaCuentaBancaria;
  readonly mediosPago = MEDIOS_PAGO_TESORERIA;
  readonly rolesCrearFondo = [...MATRIZ_ACCESO_FASE3.FONDOS_MAESTRO_ESCRITURA];
  readonly rolesEntregarReponer = [...MATRIZ_ACCESO_FASE3.FONDOS_ENTREGAR_REPONER];
  readonly rolesRendir = [...MATRIZ_ACCESO_FASE3.RENDICIONES_REGISTRAR];
  readonly rolesDecidir = [...MATRIZ_ACCESO_FASE3.RENDICIONES_DECIDIR];

  tabActiva: 'fondos' | 'rendiciones' | 'reposiciones' = 'fondos';

  fondos: FondoFijoDto[] = [];
  rendiciones: RendicionFondoFijoDto[] = [];
  entregasRecientes: EntregaFondoFijoDto[] = [];
  reposicionesRecientes: ReposicionFondoFijoDto[] = [];
  cajas: CajaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  cuentasContables: CuentaContableDto[] = [];
  categoriasEgreso: CategoriaEgresoDto[] = [];
  centrosCosto: CentroCostoListaDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  fondoSeleccionado: FondoFijoDto | null = null;
  rendicionSeleccionada: RendicionFondoFijoDto | null = null;

  cargando = false;
  procesando = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  mostrarCrearFondo = false;
  avisoCuentasContables = '';
  nuevoFondo: CrearFondoFijoDto = {
    codigo: '',
    nombre: '',
    sucursalId: 0,
    responsableUsuarioId: 0,
    monedaCodigo: 'PEN',
    importeAutorizado: 1000,
    cuentaContableId: 0,
    fechaVigenciaDesde: fechaHoyIso(),
    fechaVigenciaHasta: null,
  };

  formEntrega = {
    importeEntregado: null as number | null,
    fechaEntrega: fechaHoyIso(),
    medioPagoCodigo: 'TRANSFERENCIA',
    cuentaBancariaId: null as number | null,
    cajaId: null as number | null,
    referencia: '',
  };
  confirmandoEntrega = false;

  formRendicion = {
    fondoFijoId: null as number | null,
    entregaFondoFijoId: null as number | null,
    fechaRendicion: fechaHoyIso(),
    importeDevuelto: 0,
    observacion: '',
  };
  comprobantesForm: RendicionFondoDetalleCrearDto[] = [this.comprobanteVacio()];
  confirmandoRendicion = false;

  decisionRendicion: DecisionSolicitudAccion = 'APROBAR';
  observacionDecision = '';
  confirmandoDecision = false;

  formReposicion = {
    rendicionFondoFijoId: null as number | null,
    importeRepuesto: null as number | null,
    fechaReposicion: fechaHoyIso(),
    medioPagoCodigo: 'TRANSFERENCIA',
    cuentaBancariaId: null as number | null,
    cajaId: null as number | null,
    referencia: '',
  };
  confirmandoReposicion = false;

  ngOnInit(): void {
    const tab = this.route.snapshot.data['tab'] as 'fondos' | 'rendiciones' | 'reposiciones' | undefined;
    if (tab) this.tabActiva = tab;

    this.contextoSucursal.registrarProtectorCambios?.(
      () =>
        (this.mostrarCrearFondo && Boolean(this.nuevoFondo.codigo.trim() || this.nuevoFondo.nombre.trim())) ||
        this.confirmandoEntrega ||
        this.confirmandoRendicion ||
        this.confirmandoDecision ||
        this.confirmandoReposicion,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.fondos = [];
          this.rendiciones = [];
          this.cajas = [];
          this.fondoSeleccionado = null;
          this.rendicionSeleccionada = null;
          this.mostrarCrearFondo = false;
          if (sucursalId && sucursalId > 0) {
            this.nuevoFondo.sucursalId = sucursalId;
          }
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            fondos: this.fondoService.listarFondosFijos(sucursalId).pipe(catchError(() => of([]))),
            rendiciones: this.fondoService.listarRendiciones().pipe(catchError(() => of([]))),
            cajas: this.fondoService.listarCajas(sucursalId).pipe(catchError(() => of([]))),
            cuentasBancarias: this.cuentasBancariasService.listar().pipe(catchError(() => of([]))),
            categoriasEgreso: this.tesoreriaService.listarCategoriasEgreso().pipe(catchError(() => of([]))),
            centrosCosto: this.centrosCostoService.listar().pipe(catchError(() => of([]))),
            sucursales: this.catalogosService.sucursales().pipe(catchError(() => of([]))),
            sucursalId: of(sucursalId),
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
          this.fondos = res.fondos;
          const fondosIds = new Set(res.fondos.map((f) => f.fondoFijoId));
          this.rendiciones =
            res.sucursalId != null
              ? res.rendiciones.filter((r) => fondosIds.has(r.fondoFijoId))
              : res.rendiciones;
          this.cajas = res.cajas;
          this.cuentasBancarias = res.cuentasBancarias;
          this.categoriasEgreso = res.categoriasEgreso.filter((c) => c.habilitado);
          this.centrosCosto = res.centrosCosto;
          this.sucursales = res.sucursales;

          if (!this.nuevoFondo.sucursalId && this.sucursalesOperables.length > 0) {
            this.nuevoFondo.sucursalId = this.sucursalesOperables[0].sucursalId;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });

    if (typeof this.contextoSucursal.alcanceConsulta$ === 'function') {
      this.contextoSucursal
        .alcanceConsulta$('POR_SUCURSAL')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((ctx) => {
          this.recargar$.next(ctx.sucursalId);
        });
    } else {
      this.recargar$.next(this.contextoSucursal.sucursalActivaId());
    }
  }

  get usuarioActualId(): number | null {
    return this.auth.usuario()?.usuarioId ?? null;
  }

  get cuentasFondo1021(): CuentaContableDto[] {
    const filtradas = this.cuentasContables.filter(
      (c) => c.permiteMovimiento && c.habilitado && c.codigo.startsWith('102'),
    );
    return filtradas.length > 0
      ? filtradas
      : this.cuentasContables.filter((c) => c.permiteMovimiento && c.habilitado);
  }

  get cuentasBancariasActivas(): CuentaBancariaDto[] {
    return this.cuentasBancarias.filter((c) => c.habilitado);
  }

  get cajasAbiertas(): CajaDto[] {
    return this.cajas.filter((c) => c.estado === 'Activa' && Boolean(c.sesionAbiertaId));
  }

  get totalGastadoRendicion(): number {
    const sum = this.comprobantesForm.reduce((acc, c) => acc + (Number(c.importe) || 0), 0);
    return Math.round(sum * 100) / 100;
  }

  get totalRendidoRendicion(): number {
    return (
      Math.round(
        (this.totalGastadoRendicion + (Number(this.formRendicion.importeDevuelto) || 0)) * 100,
      ) / 100
    );
  }

  get fondoParaRendicion(): FondoFijoDto | null {
    return this.fondos.find((f) => f.fondoFijoId === Number(this.formRendicion.fondoFijoId)) ?? null;
  }

  get comprobantesDuplicadosMensaje(): string | null {
    const clavesForm = new Set<string>();
    const clavesExistentes = new Set<string>();

    for (const r of this.rendiciones) {
      if (r.estado === 'Rechazada') continue;
      for (const d of r.detalles ?? []) {
        clavesExistentes.add(
          this.claveComprobante(d.rucProveedor, d.tipoDocumento, d.serieDocumento, d.numeroDocumento),
        );
      }
    }

    for (const c of this.comprobantesForm) {
      if (!c.rucProveedor.trim() || !c.serieDocumento.trim() || !c.numeroDocumento.trim()) {
        continue;
      }
      const clave = this.claveComprobante(
        c.rucProveedor,
        c.tipoDocumento,
        c.serieDocumento,
        c.numeroDocumento,
      );
      if (clavesForm.has(clave)) {
        return `Comprobante duplicado en el formulario: ${c.rucProveedor} ${c.tipoDocumento} ${c.serieDocumento}-${c.numeroDocumento}.`;
      }
      clavesForm.add(clave);
      if (clavesExistentes.has(clave)) {
        return `El comprobante ${c.rucProveedor} ${c.tipoDocumento} ${c.serieDocumento}-${c.numeroDocumento} ya existe en otra rendición activa.`;
      }
    }
    return null;
  }

  get tieneRolEntregarReponer(): boolean {
    return this.auth.tieneRol(...MATRIZ_ACCESO_FASE3.FONDOS_ENTREGAR_REPONER);
  }

  get rendicionesParaReponer(): RendicionFondoFijoDto[] {
    return this.rendiciones.filter(
      (r) => r.estado === 'Aprobada' || r.estado === 'Contabilizada',
    );
  }

  get rendicionesConSeguimientoReposicion(): RendicionFondoFijoDto[] {
    return this.rendiciones.filter(
      (r) =>
        r.estado === 'Aprobada' ||
        r.estado === 'Contabilizada' ||
        r.estado === 'Repuesta',
    );
  }

  get rendicionParaReposicion(): RendicionFondoFijoDto | null {
    return (
      this.rendiciones.find(
        (r) => r.rendicionFondoFijoId === Number(this.formReposicion.rendicionFondoFijoId),
      ) ?? null
    );
  }

  get sucursalesOperables(): { sucursalId: number; etiqueta: string }[] {
    const autorizadas = this.contextoSucursal.sucursales();
    if (autorizadas.length > 0 && !this.contextoSucursal.tieneAlcanceGlobalOperacion()) {
      return autorizadas
        .filter((s) => s.puedeOperar)
        .map((s) => ({ sucursalId: s.sucursalId, etiqueta: `${s.codigo} - ${s.nombre}` }));
    }
    return this.sucursales
      .filter((s) => s.activo)
      .map((s) => ({ sucursalId: s.id, etiqueta: `${s.codigo} - ${s.nombre}` }));
  }

  cargarTodo(): void {
    this.recargar$.next(this.contextoSucursal.sucursalActivaId());
  }

  toggleCrearFondo(): void {
    this.mostrarCrearFondo = !this.mostrarCrearFondo;
    if (!this.mostrarCrearFondo || this.cuentasContables.length > 0) return;

    this.avisoCuentasContables = '';
    this.cuentasContablesService.listar().subscribe({
      next: (cuentas) => {
        this.cuentasContables = cuentas;
        if (!this.nuevoFondo.cuentaContableId && this.cuentasFondo1021.length > 0) {
          this.nuevoFondo.cuentaContableId = this.cuentasFondo1021[0].cuentaContableId;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.avisoCuentasContables =
          'Tu rol no tiene lectura sobre /api/cuentas-contables; ingresa manualmente el ID de cuenta contable (1021).';
        this.cdr.detectChanges();
      },
    });
  }

  crearFondo(): void {
    if (
      this.procesando ||
      this.nuevoFondo.codigo.trim().length < 2 ||
      this.nuevoFondo.nombre.trim().length < 2 ||
      !this.nuevoFondo.sucursalId ||
      !this.nuevoFondo.responsableUsuarioId ||
      !this.nuevoFondo.cuentaContableId ||
      this.nuevoFondo.importeAutorizado <= 0
    ) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.fondoService
      .crearFondoFijo({
        ...this.nuevoFondo,
        codigo: this.nuevoFondo.codigo.trim().toUpperCase(),
        nombre: this.nuevoFondo.nombre.trim(),
        sucursalId: Number(this.nuevoFondo.sucursalId),
        responsableUsuarioId: Number(this.nuevoFondo.responsableUsuarioId),
        cuentaContableId: Number(this.nuevoFondo.cuentaContableId),
        importeAutorizado: Number(this.nuevoFondo.importeAutorizado),
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creado) => {
          this.fondos = [...this.fondos, creado];
          this.fondoSeleccionado = creado;
          this.mostrarCrearFondo = false;
          this.nuevoFondo.codigo = '';
          this.nuevoFondo.nombre = '';
          this.mensajeExito = `Fondo fijo ${creado.codigo} creado con importe autorizado ${creado.importeAutorizado.toFixed(2)}.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  entregarFondo(): void {
    if (!this.fondoSeleccionado || this.procesando) return;
    const esEf = this.formEntrega.medioPagoCodigo === 'EFECTIVO';
    if (
      !this.formEntrega.importeEntregado ||
      this.formEntrega.importeEntregado <= 0 ||
      normalizarReferencia(this.formEntrega.referencia).length < 2 ||
      (esEf ? !this.formEntrega.cajaId : !this.formEntrega.cuentaBancariaId)
    ) {
      return;
    }

    const dto: EntregarFondoFijoDto = {
      importeEntregado: Number(this.formEntrega.importeEntregado),
      fechaEntrega: this.formEntrega.fechaEntrega || null,
      medioPagoCodigo: this.formEntrega.medioPagoCodigo,
      cuentaBancariaId: esEf ? null : Number(this.formEntrega.cuentaBancariaId),
      cajaId: esEf ? Number(this.formEntrega.cajaId) : null,
      referencia: normalizarReferencia(this.formEntrega.referencia),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.fondoService
      .entregarFondoFijo(this.fondoSeleccionado.fondoFijoId, dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoEntrega = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (entrega) => {
          this.entregasRecientes = [entrega, ...this.entregasRecientes];
          this.formRendicion.fondoFijoId = entrega.fondoFijoId;
          this.formRendicion.entregaFondoFijoId = entrega.entregaFondoFijoId;
          this.formEntrega.importeEntregado = null;
          this.formEntrega.referencia = '';
          this.mensajeExito = `Entrega ${entrega.codigo} (ID #${entrega.entregaFondoFijoId}) registrada sin reconocer gasto todavía.`;
          this.cargarTodo();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  agregarComprobante(): void {
    this.comprobantesForm.push(this.comprobanteVacio());
  }

  quitarComprobante(idx: number): void {
    if (this.comprobantesForm.length <= 1) return;
    this.comprobantesForm.splice(idx, 1);
  }

  exigeCcEnComprobante(catId: number): boolean {
    const cat = this.categoriasEgreso.find((c) => c.categoriaEgresoId === Number(catId));
    return requiereCentroCostoCategoria(cat);
  }

  get formularioRendicionValido(): boolean {
    if (
      !this.formRendicion.fondoFijoId ||
      !this.formRendicion.entregaFondoFijoId ||
      this.comprobantesDuplicadosMensaje
    ) {
      return false;
    }
    if (this.fondoParaRendicion && this.totalRendidoRendicion > this.fondoParaRendicion.saldoDisponible) {
      return false;
    }
    return this.comprobantesForm.every(
      (c) =>
        c.categoriaEgresoId > 0 &&
        (!this.exigeCcEnComprobante(c.categoriaEgresoId) || Boolean(c.centroCostoId)) &&
        c.rucProveedor.trim().length >= 8 &&
        c.serieDocumento.trim().length >= 1 &&
        c.numeroDocumento.trim().length >= 1 &&
        c.nombreProveedor.trim().length >= 2 &&
        c.concepto.trim().length >= 2 &&
        Number(c.importe) > 0,
    );
  }

  registrarRendicion(): void {
    if (!this.formularioRendicionValido || this.procesando) return;

    const dto: RegistrarRendicionFondoDto = {
      fondoFijoId: Number(this.formRendicion.fondoFijoId),
      entregaFondoFijoId: Number(this.formRendicion.entregaFondoFijoId),
      fechaRendicion: this.formRendicion.fechaRendicion || null,
      importeDevuelto: Number(this.formRendicion.importeDevuelto) || 0,
      observacion: this.formRendicion.observacion.trim() || null,
      detalles: this.comprobantesForm.map((c) => ({
        fechaGasto: c.fechaGasto,
        categoriaEgresoId: Number(c.categoriaEgresoId),
        centroCostoId: c.centroCostoId ? Number(c.centroCostoId) : null,
        tipoDocumento: c.tipoDocumento.trim().toUpperCase(),
        serieDocumento: c.serieDocumento.trim().toUpperCase(),
        numeroDocumento: c.numeroDocumento.trim().toUpperCase(),
        rucProveedor: c.rucProveedor.trim().toUpperCase(),
        nombreProveedor: c.nombreProveedor.trim(),
        concepto: c.concepto.trim(),
        importe: Number(c.importe),
      })),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.fondoService
      .registrarRendicion(dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoRendicion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.rendiciones = [creada, ...this.rendiciones];
          this.rendicionSeleccionada = creada;
          this.comprobantesForm = [this.comprobanteVacio()];
          this.formRendicion.importeDevuelto = 0;
          this.formRendicion.observacion = '';
          this.mensajeExito = `Rendición ${creada.codigo} registrada en estado ${creada.estado}.`;
          this.cargarTodo();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  bloqueadaDecisionSod(r: RendicionFondoFijoDto | null): boolean {
    if (!r || !this.usuarioActualId) return false;
    return r.responsableUsuarioId === this.usuarioActualId;
  }

  decidirRendicion(): void {
    if (!this.rendicionSeleccionada || this.procesando || this.bloqueadaDecisionSod(this.rendicionSeleccionada)) {
      return;
    }
    if (this.decisionRendicion !== 'APROBAR' && this.observacionDecision.trim().length < 3) {
      this.mensajeError = 'Indica una observación al observar o rechazar la rendición.';
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.fondoService
      .decidirRendicion(this.rendicionSeleccionada.rendicionFondoFijoId, {
        rowVersion: this.rendicionSeleccionada.rowVersion,
        decision: this.decisionRendicion,
        observacion: this.observacionDecision.trim() || null,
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
          this.rendiciones = this.rendiciones.map((r) =>
            r.rendicionFondoFijoId === actualizada.rendicionFondoFijoId ? actualizada : r,
          );
          this.rendicionSeleccionada = actualizada;
          this.observacionDecision = '';
          this.mensajeExito = `Rendición ${actualizada.codigo} actualizada a estado ${actualizada.estado}.`;
          this.cargarTodo();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  alSeleccionarRendicionReposicion(): void {
    const r = this.rendicionParaReposicion;
    if (r) {
      this.formReposicion.importeRepuesto = r.importeGastado;
    }
    this.formReposicion.cajaId = null;
    this.formReposicion.cuentaBancariaId = null;
  }

  reponerFondo(): void {
    const r = this.rendicionParaReposicion;
    if (!r || this.procesando) return;
    const esEf = this.formReposicion.medioPagoCodigo === 'EFECTIVO';
    if (
      !this.formReposicion.importeRepuesto ||
      this.formReposicion.importeRepuesto <= 0 ||
      normalizarReferencia(this.formReposicion.referencia).length < 2 ||
      (esEf ? !this.formReposicion.cajaId : !this.formReposicion.cuentaBancariaId)
    ) {
      return;
    }

    const dto: ReponerFondoFijoDto = {
      rowVersionRendicion: r.rowVersion,
      importeRepuesto: Number(this.formReposicion.importeRepuesto),
      fechaReposicion: this.formReposicion.fechaReposicion || null,
      medioPagoCodigo: this.formReposicion.medioPagoCodigo,
      cuentaBancariaId: esEf ? null : Number(this.formReposicion.cuentaBancariaId),
      cajaId: esEf ? Number(this.formReposicion.cajaId) : null,
      referencia: normalizarReferencia(this.formReposicion.referencia),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.fondoService
      .reponerFondoFijo(r.rendicionFondoFijoId, dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoReposicion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (rep) => {
          this.reposicionesRecientes = [rep, ...this.reposicionesRecientes];
          this.formReposicion.rendicionFondoFijoId = null;
          this.formReposicion.importeRepuesto = null;
          this.formReposicion.referencia = '';
          this.mensajeExito = `Reposición ${rep.codigo} (ID #${rep.reposicionFondoFijoId}) ejecutada correctamente.`;
          this.cargarTodo();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  nombreSucursal(id: number): string {
    return this.sucursales.find((s) => s.id === id)?.codigo ?? `#${id}`;
  }

  exportarRendicionesCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fondo ID', 'Fecha', 'Entregado', 'Gastado', 'Devuelto', 'Rendido', 'Estado'],
      this.rendiciones.map((r) => [
        r.codigo,
        r.fondoFijoId,
        r.fechaRendicion,
        r.importeEntregado.toFixed(2),
        r.importeGastado.toFixed(2),
        r.importeDevuelto.toFixed(2),
        r.importeRendido.toFixed(2),
        r.estado,
      ]),
      'rendiciones-fondo-fijo.csv',
    );
  }

  private claveComprobante(ruc: string, tipo: string, serie: string, numero: string): string {
    return `${ruc.trim().toUpperCase()}|${tipo.trim().toUpperCase()}|${serie.trim().toUpperCase()}|${numero.trim().toUpperCase()}`;
  }

  private comprobanteVacio(): RendicionFondoDetalleCrearDto {
    return {
      fechaGasto: fechaHoyIso(),
      categoriaEgresoId: 0,
      centroCostoId: null,
      tipoDocumento: 'BOLETA',
      serieDocumento: '',
      numeroDocumento: '',
      rucProveedor: '',
      nombreProveedor: '',
      concepto: '',
      importe: 0,
    };
  }
}
