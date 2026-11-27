import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  CajaDto,
  CategoriaIngresoDto,
  CentroCostoListaDto,
  CrearCategoriaIngresoDto,
  CuentaBancariaDto,
  CuentaContableDto,
  IngresoTesoreriaDetalleCrearDto,
  IngresoTesoreriaDto,
  RegistrarIngresoTesoreriaDto,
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
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-ingresos-tesoreria',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './ingresos-tesoreria.html',
})
export class IngresosTesoreria implements OnInit {
  private readonly tesoreriaService = inject(IngresosEgresosTesoreriaService);
  private readonly cajaService = inject(CajaFondoFijoService);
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
  readonly mediosPago = MEDIOS_PAGO_TESORERIA;
  readonly etiquetaCuenta = etiquetaCuentaBancaria;
  readonly rolesRegistrar = [...MATRIZ_ACCESO_FASE3.INGRESOS_REGISTRAR];
  readonly rolesConfirmar = [...MATRIZ_ACCESO_FASE3.INGRESOS_CONFIRMAR];
  readonly rolesCategorias = [...MATRIZ_ACCESO_FASE3.CATEGORIAS_ESCRITURA];

  ingresos: IngresoTesoreriaDto[] = [];
  categorias: CategoriaIngresoDto[] = [];
  cajas: CajaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  cuentasContables: CuentaContableDto[] = [];
  centrosCosto: CentroCostoListaDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  seleccionado: IngresoTesoreriaDto | null = null;
  cargando = false;
  guardando = false;
  confirmandoRegistro = false;
  confirmandoIngreso = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  mostrarNuevaCategoria = false;
  guardandoCategoria = false;
  avisoCuentasContables = '';
  nuevaCategoria: CrearCategoriaIngresoDto = {
    codigo: '',
    nombre: '',
    cuentaContableId: 0,
    esAnticipo: false,
  };

  filtros = {
    sucursalId: null as number | null,
    fechaDesde: '',
    fechaHasta: '',
    estado: '',
    monedaCodigo: '',
    medioPagoCodigo: '',
    busqueda: '',
  };
  ordenCampo: 'fechaIngreso' | 'importe' | 'codigo' = 'fechaIngreso';
  ordenAsc = false;
  pagina = 1;
  readonly tamanoPagina = 10;

  form: {
    sucursalId: number | null;
    categoriaIngresoId: number | null;
    centroCostoId: number | null;
    terceroTipo: string;
    terceroId: number | null;
    terceroNombre: string;
    fechaIngreso: string;
    monedaCodigo: string;
    tipoCambio: number | null;
    medioPagoCodigo: string;
    cajaId: number | null;
    cuentaBancariaId: number | null;
    referencia: string;
    documentoTipo: string;
    documentoNumero: string;
    concepto: string;
    importe: number | null;
  } = this.formularioVacio();

  detallesForm: IngresoTesoreriaDetalleCrearDto[] = [];

  ngOnInit(): void {
    this.contextoSucursal.registrarProtectorCambios?.(
      () => (Boolean(this.form.concepto.trim()) || Boolean(this.form.importe)) && !this.guardando,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.ingresos = [];
          this.cajas = [];
          this.seleccionado = null;
          this.pagina = 1;
          this.filtros.sucursalId = sucursalId;
          if (sucursalId && sucursalId > 0) {
            this.form.sucursalId = sucursalId;
          }
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            ingresos: this.tesoreriaService.listarIngresos(sucursalId).pipe(catchError(() => of([]))),
            categorias: this.tesoreriaService.listarCategoriasIngreso().pipe(catchError(() => of([]))),
            cajas: this.cajaService.listarCajas(sucursalId).pipe(catchError(() => of([]))),
            cuentasBancarias: this.cuentasBancariasService.listar().pipe(catchError(() => of([]))),
            centrosCosto: this.centrosCostoService.listar().pipe(catchError(() => of([]))),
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
          this.ingresos = res.ingresos;
          this.categorias = res.categorias.filter((c) => c.habilitado);
          this.cajas = res.cajas;
          this.cuentasBancarias = res.cuentasBancarias;
          this.centrosCosto = res.centrosCosto;
          this.sucursales = res.sucursales;

          if (!this.form.sucursalId && this.sucursalesOperables.length > 0) {
            this.form.sucursalId = this.sucursalesOperables[0].sucursalId;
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
        .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
    } else {
      this.recargar$.next(this.contextoSucursal.sucursalActivaId());
    }
  }

  get esMedioEfectivo(): boolean {
    return this.form.medioPagoCodigo === 'EFECTIVO';
  }

  get requiereTipoCambio(): boolean {
    return this.form.monedaCodigo !== 'PEN';
  }

  get cajasDisponibles(): CajaDto[] {
    return this.cajas.filter(
      (c) =>
        c.estado === 'Activa' &&
        Boolean(c.sesionAbiertaId) &&
        (!this.form.sucursalId || c.sucursalId === Number(this.form.sucursalId)) &&
        c.monedaCodigo === this.form.monedaCodigo,
    );
  }

  get cuentasBancariasDisponibles(): CuentaBancariaDto[] {
    return this.cuentasBancarias.filter(
      (c) => c.habilitado && c.monedaCodigo === this.form.monedaCodigo,
    );
  }

  get sucursalesOperables(): { sucursalId: number; etiqueta: string }[] {
    const autorizadas = this.contextoSucursal.sucursales();
    if (autorizadas.length > 0 && !this.contextoSucursal.tieneAlcanceGlobalOperacion()) {
      return autorizadas
        .filter((s) => s.puedeOperar)
        .map((s) => ({ sucursalId: s.sucursalId, etiqueta: `${s.codigo} - ${s.nombre}` }));
    }
    if (this.sucursales.length > 0) {
      return this.sucursales
        .filter((s) => s.activo)
        .map((s) => ({ sucursalId: s.id, etiqueta: `${s.codigo} - ${s.nombre}` }));
    }
    return autorizadas.map((s) => ({
      sucursalId: s.sucursalId,
      etiqueta: `${s.codigo} - ${s.nombre}`,
    }));
  }

  get erroresFormulario(): string[] {
    const errores: string[] = [];
    if (!this.form.sucursalId || this.form.sucursalId <= 0) {
      errores.push('Selecciona una sucursal válida.');
    }
    if (!this.form.categoriaIngresoId || this.form.categoriaIngresoId <= 0) {
      errores.push('Selecciona una categoría de ingreso.');
    }
    if (!this.form.importe || Number(this.form.importe) <= 0) {
      errores.push('El importe debe ser mayor a 0.00.');
    }
    if (this.requiereTipoCambio && (!this.form.tipoCambio || Number(this.form.tipoCambio) <= 0)) {
      errores.push('El tipo de cambio es obligatorio y mayor a 0 para moneda distinta a PEN.');
    }
    if (this.esMedioEfectivo) {
      if (!this.form.cajaId) {
        errores.push('El medio EFECTIVO exige seleccionar una caja con sesión abierta.');
      }
      if (this.form.cuentaBancariaId) {
        errores.push('El medio EFECTIVO no permite asignar cuenta bancaria.');
      }
    } else {
      if (!this.form.cuentaBancariaId) {
        errores.push('Los medios bancarios exigen seleccionar una cuenta bancaria.');
      }
      if (this.form.cajaId) {
        errores.push('Un medio bancario no permite seleccionar caja.');
      }
    }
    if (normalizarReferencia(this.form.referencia).length < 2) {
      errores.push('Ingresa una referencia válida (mínimo 2 caracteres).');
    }
    if (!this.form.documentoNumero.trim()) {
      errores.push('Ingresa el número de documento de sustento.');
    }
    if (this.form.concepto.trim().length < 2) {
      errores.push('Ingresa el concepto del ingreso.');
    }
    return errores;
  }

  get formularioValido(): boolean {
    return this.erroresFormulario.length === 0;
  }

  get ingresosFiltrados(): IngresoTesoreriaDto[] {
    const q = this.filtros.busqueda.trim().toLowerCase();
    const filtrados = this.ingresos.filter((item) => {
      if (this.filtros.sucursalId && item.sucursalId !== Number(this.filtros.sucursalId)) {
        return false;
      }
      if (this.filtros.fechaDesde && item.fechaIngreso < this.filtros.fechaDesde) return false;
      if (this.filtros.fechaHasta && item.fechaIngreso > this.filtros.fechaHasta) return false;
      if (this.filtros.estado && item.estado !== this.filtros.estado) return false;
      if (this.filtros.monedaCodigo && item.monedaCodigo !== this.filtros.monedaCodigo) return false;
      if (this.filtros.medioPagoCodigo && item.medioPagoCodigo !== this.filtros.medioPagoCodigo) {
        return false;
      }
      if (q) {
        const texto = [
          item.codigo,
          item.categoriaNombre,
          item.terceroNombre ?? '',
          item.referencia,
          item.documentoNumero,
          item.concepto,
        ]
          .join(' ')
          .toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });

    const factor = this.ordenAsc ? 1 : -1;
    return [...filtrados].sort((a, b) => {
      if (this.ordenCampo === 'importe') return (a.importe - b.importe) * factor;
      if (this.ordenCampo === 'codigo') return a.codigo.localeCompare(b.codigo) * factor;
      const cmp = a.fechaIngreso.localeCompare(b.fechaIngreso);
      return (cmp !== 0 ? cmp : a.ingresoTesoreriaId - b.ingresoTesoreriaId) * factor;
    });
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.ingresosFiltrados.length / this.tamanoPagina));
  }

  get ingresosPaginados(): IngresoTesoreriaDto[] {
    const pag = Math.min(this.pagina, this.totalPaginas);
    const ini = (pag - 1) * this.tamanoPagina;
    return this.ingresosFiltrados.slice(ini, ini + this.tamanoPagina);
  }

  cargarDatos(): void {
    const sucId =
      this.contextoSucursal.sucursalConsultaEfectivaId?.() ?? this.contextoSucursal.sucursalActivaId();
    this.recargar$.next(sucId);
  }

  alCambiarMedioPago(): void {
    if (this.esMedioEfectivo) {
      this.form.cuentaBancariaId = null;
    } else {
      this.form.cajaId = null;
    }
  }

  alCambiarMoneda(): void {
    if (this.form.monedaCodigo === 'PEN') {
      this.form.tipoCambio = null;
    }
    this.form.cajaId = null;
    this.form.cuentaBancariaId = null;
  }

  agregarDetalle(): void {
    this.detallesForm.push({ descripcion: '', importe: 0, centroCostoId: null });
  }

  quitarDetalle(idx: number): void {
    this.detallesForm.splice(idx, 1);
  }

  solicitarRegistro(): void {
    this.mensajeError = '';
    if (!this.formularioValido) {
      this.mensajeError = this.erroresFormulario[0];
      return;
    }
    this.confirmandoRegistro = true;
  }

  registrar(): void {
    if (this.guardando || !this.formularioValido) return;

    const detallesValidos = this.detallesForm
      .filter((d) => d.descripcion.trim().length >= 2 && Number(d.importe) > 0)
      .map((d) => ({
        descripcion: d.descripcion.trim(),
        importe: Number(d.importe),
        centroCostoId: d.centroCostoId ? Number(d.centroCostoId) : null,
      }));

    const dto: RegistrarIngresoTesoreriaDto = {
      categoriaIngresoId: Number(this.form.categoriaIngresoId),
      terceroTipo: this.form.terceroTipo,
      terceroId: this.form.terceroId ? Number(this.form.terceroId) : null,
      terceroNombre: this.form.terceroNombre.trim() || null,
      sucursalId: Number(this.form.sucursalId),
      centroCostoId: this.form.centroCostoId ? Number(this.form.centroCostoId) : null,
      fechaIngreso: this.form.fechaIngreso || null,
      monedaCodigo: this.form.monedaCodigo,
      tipoCambio: this.requiereTipoCambio ? Number(this.form.tipoCambio) : null,
      importe: Number(this.form.importe),
      medioPagoCodigo: this.form.medioPagoCodigo,
      cuentaBancariaId: this.esMedioEfectivo ? null : Number(this.form.cuentaBancariaId),
      cajaId: this.esMedioEfectivo ? Number(this.form.cajaId) : null,
      referencia: normalizarReferencia(this.form.referencia),
      documentoTipo: this.form.documentoTipo,
      documentoNumero: this.form.documentoNumero.trim(),
      concepto: this.form.concepto.trim(),
      detalles: detallesValidos.length > 0 ? detallesValidos : null,
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .registrarIngreso(dto)
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.confirmandoRegistro = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creado) => {
          this.ingresos = [creado, ...this.ingresos];
          this.seleccionado = creado;
          this.form = this.formularioVacio();
          this.form.sucursalId = creado.sucursalId;
          this.detallesForm = [];
          this.mensajeExito = `Ingreso ${creado.codigo} registrado en estado ${creado.estado}.`;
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

  verDetalle(item: IngresoTesoreriaDto): void {
    this.confirmandoIngreso = false;
    this.errorConcurrencia = false;
    this.tesoreriaService.obtenerIngresoPorId(item.ingresoTesoreriaId).subscribe({
      next: (det) => {
        this.seleccionado = det;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
        this.cdr.detectChanges();
      },
    });
  }

  confirmarIngreso(): void {
    if (!this.seleccionado || this.guardando) return;
    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .confirmarIngreso(this.seleccionado.ingresoTesoreriaId, {
        rowVersion: this.seleccionado.rowVersion,
      })
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.confirmandoIngreso = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizado) => {
          this.seleccionado = actualizado;
          this.ingresos = this.ingresos.map((i) =>
            i.ingresoTesoreriaId === actualizado.ingresoTesoreriaId ? actualizado : i,
          );
          this.mensajeExito = `Ingreso ${actualizado.codigo} confirmado correctamente.`;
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

  toggleNuevaCategoria(): void {
    this.mostrarNuevaCategoria = !this.mostrarNuevaCategoria;
    if (!this.mostrarNuevaCategoria || this.cuentasContables.length > 0) return;

    this.avisoCuentasContables = '';
    this.cuentasContablesService.listar().subscribe({
      next: (cuentas) => {
        this.cuentasContables = cuentas.filter((c) => c.permiteMovimiento && c.habilitado);
        this.cdr.detectChanges();
      },
      error: () => {
        this.avisoCuentasContables =
          'Tu rol no tiene lectura sobre /api/cuentas-contables; ingresa manualmente el ID de cuenta contable.';
        this.cdr.detectChanges();
      },
    });
  }

  crearCategoria(): void {
    if (
      this.guardandoCategoria ||
      this.nuevaCategoria.codigo.trim().length < 2 ||
      this.nuevaCategoria.nombre.trim().length < 2 ||
      !this.nuevaCategoria.cuentaContableId
    ) {
      return;
    }

    this.guardandoCategoria = true;
    this.mensajeError = '';

    this.tesoreriaService
      .crearCategoriaIngreso({
        codigo: this.nuevaCategoria.codigo.trim().toUpperCase(),
        nombre: this.nuevaCategoria.nombre.trim(),
        cuentaContableId: Number(this.nuevaCategoria.cuentaContableId),
        esAnticipo: Boolean(this.nuevaCategoria.esAnticipo),
      })
      .pipe(
        finalize(() => {
          this.guardandoCategoria = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (cat) => {
          this.categorias = [...this.categorias, cat];
          this.form.categoriaIngresoId = cat.categoriaIngresoId;
          this.mostrarNuevaCategoria = false;
          this.nuevaCategoria = { codigo: '', nombre: '', cuentaContableId: 0, esAnticipo: false };
          this.mensajeExito = `Categoría ${cat.codigo} - ${cat.nombre} creada.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  cambiarOrden(campo: 'fechaIngreso' | 'importe' | 'codigo'): void {
    if (this.ordenCampo === campo) {
      this.ordenAsc = !this.ordenAsc;
    } else {
      this.ordenCampo = campo;
      this.ordenAsc = campo === 'codigo';
    }
  }

  nombreSucursal(sucursalId: number): string {
    const s = this.sucursales.find((x) => x.id === sucursalId);
    return s ? s.codigo : `#${sucursalId}`;
  }

  descripcionOrigen(item: IngresoTesoreriaDto): string {
    if (item.cajaId) {
      const c = this.cajas.find((x) => x.cajaId === item.cajaId);
      return c ? `Caja ${c.codigo}` : `Caja #${item.cajaId}`;
    }
    if (item.cuentaBancariaId) {
      const cb = this.cuentasBancarias.find((x) => x.cuentaBancariaId === item.cuentaBancariaId);
      return cb ? etiquetaCuentaBancaria(cb) : `Cuenta #${item.cuentaBancariaId}`;
    }
    return '—';
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fecha', 'Sucursal', 'Categoría', 'Tercero', 'Medio', 'Origen', 'Referencia', 'Moneda', 'Importe', 'Estado'],
      this.ingresosFiltrados.map((i) => [
        i.codigo,
        i.fechaIngreso,
        this.nombreSucursal(i.sucursalId),
        i.categoriaNombre,
        i.terceroNombre || i.terceroTipo,
        i.medioPagoCodigo,
        this.descripcionOrigen(i),
        i.referencia,
        i.monedaCodigo,
        i.importe.toFixed(2),
        i.estado,
      ]),
      'ingresos-tesoreria.csv',
    );
  }

  limpiarFiltros(): void {
    this.filtros = {
      sucursalId: null,
      fechaDesde: '',
      fechaHasta: '',
      estado: '',
      monedaCodigo: '',
      medioPagoCodigo: '',
      busqueda: '',
    };
    this.pagina = 1;
  }

  private formularioVacio() {
    return {
      sucursalId: null as number | null,
      categoriaIngresoId: null as number | null,
      centroCostoId: null as number | null,
      terceroTipo: 'TERCERO',
      terceroId: null as number | null,
      terceroNombre: '',
      fechaIngreso: fechaHoyIso(),
      monedaCodigo: 'PEN',
      tipoCambio: null as number | null,
      medioPagoCodigo: 'TRANSFERENCIA',
      cajaId: null as number | null,
      cuentaBancariaId: null as number | null,
      referencia: '',
      documentoTipo: 'RECIBO',
      documentoNumero: '',
      concepto: '',
      importe: null as number | null,
    };
  }
}
