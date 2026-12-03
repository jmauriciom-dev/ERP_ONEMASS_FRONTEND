import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  CategoriaEgresoDto,
  CentroCostoListaDto,
  ComisionBancariaDto,
  CuentaBancariaDto,
  RegistrarComisionBancariaDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  BancosTesoreriaService,
  CentrosCostoService,
  CuentasBancariasService,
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
  normalizarReferencia,
} from '../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-comisiones-bancarias',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './comisiones-bancarias.html',
})
export class ComisionesBancarias implements OnInit {
  private readonly bancosService = inject(BancosTesoreriaService);
  private readonly cuentasService = inject(CuentasBancariasService);
  private readonly tesoreriaService = inject(IngresosEgresosTesoreriaService);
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
  readonly rolesRegistrar = [...MATRIZ_ACCESO_FASE3.COMISIONES_REGISTRAR];

  comisiones: ComisionBancariaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  categoriasEgreso: CategoriaEgresoDto[] = [];
  centrosCosto: CentroCostoListaDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  filtroCuentaId: number | null = null;
  busqueda = '';
  cargando = false;
  procesando = false;
  confirmando = false;
  mensajeError = '';
  mensajeExito = '';

  form = {
    cuentaBancariaId: null as number | null,
    sucursalId: null as number | null,
    centroCostoId: null as number | null,
    categoriaEgresoId: null as number | null,
    fecha: fechaHoyIso(),
    tipoCambio: null as number | null,
    importe: null as number | null,
    referencia: '',
    concepto: '',
  };

  ngOnInit(): void {
    this.contextoSucursal.registrarProtectorCambios?.(
      () => (Boolean(this.form.importe) || Boolean(this.form.referencia.trim())) && !this.procesando,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap((sucursalId) => {
          this.cargando = true;
          this.mensajeError = '';
          this.comisiones = [];
          this.confirmando = false;
          if (sucursalId && sucursalId > 0) {
            this.form.sucursalId = sucursalId;
          }
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            comisiones: this.bancosService
              .listarComisiones(this.filtroCuentaId, sucursalId)
              .pipe(catchError(() => of([]))),
            cuentas: this.cuentasService.listar().pipe(catchError(() => of([]))),
            categorias: this.tesoreriaService.listarCategoriasEgreso().pipe(catchError(() => of([]))),
            centros: this.centrosCostoService.listar().pipe(catchError(() => of([]))),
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
          this.comisiones =
            res.sucursalId != null
              ? res.comisiones.filter((c) => c.sucursalId == null || c.sucursalId === res.sucursalId)
              : res.comisiones;
          this.cuentasBancarias = res.cuentas.filter((c) => c.habilitado);
          this.categoriasEgreso = res.categorias.filter((c) => c.habilitado);
          this.centrosCosto = res.centros;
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

  get cuentaSeleccionada(): CuentaBancariaDto | null {
    return (
      this.cuentasBancarias.find((c) => c.cuentaBancariaId === Number(this.form.cuentaBancariaId)) ??
      null
    );
  }

  get requiereTipoCambio(): boolean {
    return Boolean(this.cuentaSeleccionada && this.cuentaSeleccionada.monedaCodigo !== 'PEN');
  }

  get formularioValido(): boolean {
    return Boolean(
      this.form.cuentaBancariaId &&
        this.form.sucursalId &&
        this.form.importe &&
        Number(this.form.importe) > 0 &&
        (!this.requiereTipoCambio || (this.form.tipoCambio && Number(this.form.tipoCambio) > 0)) &&
        normalizarReferencia(this.form.referencia).length >= 2 &&
        this.form.concepto.trim().length >= 2,
    );
  }

  get comisionesFiltradas(): ComisionBancariaDto[] {
    const q = this.busqueda.trim().toLowerCase();
    return this.comisiones.filter((c) => {
      if (this.filtroCuentaId && c.cuentaBancariaId !== Number(this.filtroCuentaId)) return false;
      if (q) {
        const txt = `${c.codigo} ${c.referencia} ${c.concepto}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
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

  cargarDatos(): void {
    const sucId =
      this.contextoSucursal.sucursalConsultaEfectivaId?.() ?? this.contextoSucursal.sucursalActivaId();
    this.recargar$.next(sucId);
  }

  registrarComision(): void {
    if (!this.formularioValido || this.procesando) return;

    const dto: RegistrarComisionBancariaDto = {
      cuentaBancariaId: Number(this.form.cuentaBancariaId),
      sucursalId: Number(this.form.sucursalId),
      centroCostoId: this.form.centroCostoId ? Number(this.form.centroCostoId) : null,
      categoriaEgresoId: this.form.categoriaEgresoId ? Number(this.form.categoriaEgresoId) : null,
      fecha: this.form.fecha || null,
      tipoCambio: this.requiereTipoCambio ? Number(this.form.tipoCambio) : null,
      importe: Number(this.form.importe),
      referencia: normalizarReferencia(this.form.referencia),
      concepto: this.form.concepto.trim(),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.bancosService
      .registrarComisionBancaria(dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creada) => {
          this.comisiones = [creada, ...this.comisiones];
          this.form.importe = null;
          this.form.referencia = '';
          this.form.concepto = '';
          this.mensajeExito = `Comisión bancaria ${creada.codigo} registrada (asiento esperado 6391 / 1041).`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  nombreCuenta(id: number): string {
    const cb = this.cuentasBancarias.find((c) => c.cuentaBancariaId === id);
    return cb ? this.etiquetaCuenta(cb) : `Cuenta #${id}`;
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fecha', 'Cuenta', 'Moneda', 'Importe', 'Referencia', 'Concepto', 'Estado'],
      this.comisionesFiltradas.map((c) => [
        c.codigo,
        c.fecha,
        this.nombreCuenta(c.cuentaBancariaId),
        c.monedaCodigo,
        c.importe.toFixed(2),
        c.referencia,
        c.concepto,
        c.estado,
      ]),
      'comisiones-bancarias.csv',
    );
  }
}
