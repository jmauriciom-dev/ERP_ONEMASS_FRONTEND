import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  CategoriaEgresoDto,
  CentroCostoListaDto,
  CrearCategoriaEgresoDto,
  CrearSolicitudEgresoDto,
  CuentaContableDto,
  SolicitudEgresoDetalleCrearDto,
  SolicitudEgresoDto,
} from '../../../../../core/models/finanzas';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  CentrosCostoService,
  CuentasContablesService,
  ErrorFinanzasService,
  IngresosEgresosTesoreriaService,
} from '../../../../../core/services/finanzas';
import { ContextoSucursalFinanzasService } from '../../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import {
  exportarTablaCsv,
  fechaHoyIso,
  requiereCentroCostoCategoria,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-solicitudes-egreso',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './solicitudes-egreso.html',
})
export class SolicitudesEgreso implements OnInit {
  private readonly tesoreriaService = inject(IngresosEgresosTesoreriaService);
  private readonly cuentasContablesService = inject(CuentasContablesService);
  private readonly centrosCostoService = inject(CentrosCostoService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly contextoSucursal = inject(ContextoSucursalFinanzasService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly rolesEscribir = [...MATRIZ_ACCESO_FASE3.SOLICITUDES_EGRESO_ESCRITURA];
  readonly rolesCategorias = [...MATRIZ_ACCESO_FASE3.CATEGORIAS_ESCRITURA];

  solicitudes: SolicitudEgresoDto[] = [];
  categorias: CategoriaEgresoDto[] = [];
  centrosCosto: CentroCostoListaDto[] = [];
  cuentasContables: CuentaContableDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  seleccionada: SolicitudEgresoDto | null = null;
  cargando = false;
  guardando = false;
  confirmandoCreacion = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  mostrarNuevaCategoria = false;
  guardandoCategoria = false;
  avisoCuentasContables = '';
  nuevaCategoria: CrearCategoriaEgresoDto = {
    codigo: '',
    nombre: '',
    cuentaContableId: 0,
    requiereCentroCosto: false,
    esAnticipo: false,
  };

  filtros = {
    sucursalId: null as number | null,
    estado: '',
    monedaCodigo: '',
    busqueda: '',
  };
  pagina = 1;
  readonly tamanoPagina = 10;

  form: {
    sucursalId: number | null;
    categoriaEgresoId: number | null;
    centroCostoId: number | null;
    beneficiarioTipo: string;
    beneficiarioId: number | null;
    beneficiarioNombre: string;
    fechaSolicitud: string;
    monedaCodigo: string;
    tipoCambio: number | null;
    importeSolicitado: number | null;
    concepto: string;
    documentoSustento: string;
  } = this.formularioVacio();

  detallesForm: SolicitudEgresoDetalleCrearDto[] = [];

  ngOnInit(): void {
    this.contextoSucursal.registrarProtectorCambios?.(
      () =>
        (Boolean(this.form.concepto.trim()) || Boolean(this.form.importeSolicitado)) &&
        !this.guardando,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.solicitudes = [];
          this.seleccionada = null;
          this.pagina = 1;
          this.filtros.sucursalId = sucursalId;
          if (sucursalId && sucursalId > 0) {
            this.form.sucursalId = sucursalId;
          }
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            solicitudes: this.tesoreriaService
              .listarSolicitudesEgreso(sucursalId)
              .pipe(catchError(() => of([]))),
            categorias: this.tesoreriaService.listarCategoriasEgreso().pipe(catchError(() => of([]))),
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
          this.solicitudes = res.solicitudes;
          this.categorias = res.categorias.filter((c) => c.habilitado);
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

  get categoriaSeleccionada(): CategoriaEgresoDto | null {
    return (
      this.categorias.find((c) => c.categoriaEgresoId === Number(this.form.categoriaEgresoId)) ??
      null
    );
  }

  get exigeCentroCosto(): boolean {
    return requiereCentroCostoCategoria(this.categoriaSeleccionada);
  }

  get requiereTipoCambio(): boolean {
    return this.form.monedaCodigo !== 'PEN';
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

  get erroresFormulario(): string[] {
    const errores: string[] = [];
    if (!this.form.sucursalId) errores.push('Selecciona una sucursal.');
    if (!this.form.categoriaEgresoId) errores.push('Selecciona una categoría de egreso.');
    if (this.exigeCentroCosto) {
      const faltaCabecera = !this.form.centroCostoId;
      const detallesValidos = this.detallesForm.filter((d) => d.concepto.trim().length >= 2);
      const faltaEnDetalle =
        faltaCabecera && (detallesValidos.length === 0 || detallesValidos.some((d) => !d.centroCostoId));
      if (faltaCabecera && faltaEnDetalle) {
        errores.push('La categoría seleccionada (ej. cuenta 636) exige indicar un Centro de Costo.');
      }
    }
    if (this.form.beneficiarioNombre.trim().length < 2) {
      errores.push('Ingresa el nombre del beneficiario.');
    }
    if (!this.form.importeSolicitado || Number(this.form.importeSolicitado) <= 0) {
      errores.push('El importe solicitado debe ser mayor a 0.00.');
    }
    if (this.requiereTipoCambio && (!this.form.tipoCambio || Number(this.form.tipoCambio) <= 0)) {
      errores.push('Ingresa un tipo de cambio válido.');
    }
    if (this.form.concepto.trim().length < 2) {
      errores.push('Ingresa el concepto de la solicitud.');
    }
    if (this.form.documentoSustento.trim().length < 2) {
      errores.push('Ingresa el documento de sustento.');
    }
    return errores;
  }

  get formularioValido(): boolean {
    return this.erroresFormulario.length === 0;
  }

  get solicitudesFiltradas(): SolicitudEgresoDto[] {
    const q = this.filtros.busqueda.trim().toLowerCase();
    return this.solicitudes.filter((item) => {
      if (this.filtros.sucursalId && item.sucursalId !== Number(this.filtros.sucursalId)) {
        return false;
      }
      if (this.filtros.estado && item.estado !== this.filtros.estado) return false;
      if (this.filtros.monedaCodigo && item.monedaCodigo !== this.filtros.monedaCodigo) return false;
      if (q) {
        const txt = [
          item.codigo,
          item.categoriaNombre,
          item.beneficiarioNombre,
          item.concepto,
          item.documentoSustento,
        ]
          .join(' ')
          .toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.solicitudesFiltradas.length / this.tamanoPagina));
  }

  get solicitudesPaginadas(): SolicitudEgresoDto[] {
    const pag = Math.min(this.pagina, this.totalPaginas);
    const ini = (pag - 1) * this.tamanoPagina;
    return this.solicitudesFiltradas.slice(ini, ini + this.tamanoPagina);
  }

  cargarDatos(): void {
    const sucId =
      this.contextoSucursal.sucursalConsultaEfectivaId?.() ?? this.contextoSucursal.sucursalActivaId();
    this.recargar$.next(sucId);
  }

  agregarDetalle(): void {
    this.detallesForm.push({ concepto: '', importe: 0, centroCostoId: this.form.centroCostoId });
  }

  quitarDetalle(idx: number): void {
    this.detallesForm.splice(idx, 1);
  }

  solicitarCreacion(): void {
    this.mensajeError = '';
    if (!this.formularioValido) {
      this.mensajeError = this.erroresFormulario[0];
      return;
    }
    this.confirmandoCreacion = true;
  }

  crearSolicitud(): void {
    if (this.guardando || !this.formularioValido) return;

    const detallesValidos = this.detallesForm
      .filter((d) => d.concepto.trim().length >= 2 && Number(d.importe) > 0)
      .map((d) => ({
        concepto: d.concepto.trim(),
        importe: Number(d.importe),
        centroCostoId: d.centroCostoId ? Number(d.centroCostoId) : null,
      }));

    const dto: CrearSolicitudEgresoDto = {
      sucursalId: Number(this.form.sucursalId),
      centroCostoId: this.form.centroCostoId ? Number(this.form.centroCostoId) : null,
      categoriaEgresoId: Number(this.form.categoriaEgresoId),
      beneficiarioTipo: this.form.beneficiarioTipo,
      beneficiarioId: this.form.beneficiarioId ? Number(this.form.beneficiarioId) : null,
      beneficiarioNombre: this.form.beneficiarioNombre.trim(),
      fechaSolicitud: this.form.fechaSolicitud || null,
      monedaCodigo: this.form.monedaCodigo,
      tipoCambio: this.requiereTipoCambio ? Number(this.form.tipoCambio) : null,
      importeSolicitado: Number(this.form.importeSolicitado),
      concepto: this.form.concepto.trim(),
      documentoSustento: this.form.documentoSustento.trim(),
      detalles: detallesValidos.length > 0 ? detallesValidos : null,
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .crearSolicitudEgreso(dto)
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.confirmandoCreacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.solicitudes = [creada, ...this.solicitudes];
          this.seleccionada = creada;
          this.form = this.formularioVacio();
          this.form.sucursalId = creada.sucursalId;
          this.detallesForm = [];
          this.mensajeExito = `Solicitud ${creada.codigo} creada en estado ${creada.estado}.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  enviarAAprobacion(sol: SolicitudEgresoDto): void {
    if (this.guardando) return;
    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .enviarSolicitudAprobacion(sol.solicitudEgresoId, { rowVersion: sol.rowVersion })
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.solicitudes = this.solicitudes.map((s) =>
            s.solicitudEgresoId === actualizada.solicitudEgresoId ? actualizada : s,
          );
          this.seleccionada = actualizada;
          this.mensajeExito = `Solicitud ${actualizada.codigo} enviada a aprobación (${actualizada.estado}).`;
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

  verDetalle(sol: SolicitudEgresoDto): void {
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
    this.tesoreriaService
      .crearCategoriaEgreso({
        codigo: this.nuevaCategoria.codigo.trim().toUpperCase(),
        nombre: this.nuevaCategoria.nombre.trim(),
        cuentaContableId: Number(this.nuevaCategoria.cuentaContableId),
        requiereCentroCosto: Boolean(this.nuevaCategoria.requiereCentroCosto),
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
          this.form.categoriaEgresoId = cat.categoriaEgresoId;
          this.mostrarNuevaCategoria = false;
          this.nuevaCategoria = {
            codigo: '',
            nombre: '',
            cuentaContableId: 0,
            requiereCentroCosto: false,
            esAnticipo: false,
          };
          this.mensajeExito = `Categoría de egreso ${cat.codigo} creada.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  nombreSucursal(sucursalId: number): string {
    return this.sucursales.find((s) => s.id === sucursalId)?.codigo ?? `#${sucursalId}`;
  }

  nombreCentroCosto(id: number | null | undefined): string {
    if (!id) return '—';
    const cc = this.centrosCosto.find((x) => x.centroCostoId === id);
    return cc ? `${cc.codigo} - ${cc.nombre}` : `#${id}`;
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fecha', 'Sucursal', 'Categoría', 'Beneficiario', 'Sustento', 'Moneda', 'Importe', 'Estado'],
      this.solicitudesFiltradas.map((s) => [
        s.codigo,
        s.fechaSolicitud,
        this.nombreSucursal(s.sucursalId),
        s.categoriaNombre,
        s.beneficiarioNombre,
        s.documentoSustento,
        s.monedaCodigo,
        s.importeSolicitado.toFixed(2),
        s.estado,
      ]),
      'solicitudes-egreso.csv',
    );
  }

  private formularioVacio() {
    return {
      sucursalId: null as number | null,
      categoriaEgresoId: null as number | null,
      centroCostoId: null as number | null,
      beneficiarioTipo: 'PROVEEDOR',
      beneficiarioId: null as number | null,
      beneficiarioNombre: '',
      fechaSolicitud: fechaHoyIso(),
      monedaCodigo: 'PEN',
      tipoCambio: null as number | null,
      importeSolicitado: null as number | null,
      concepto: '',
      documentoSustento: '',
    };
  }
}
