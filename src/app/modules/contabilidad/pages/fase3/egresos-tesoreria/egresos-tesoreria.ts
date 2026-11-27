import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import { MATRIZ_ACCESO_FASE3 } from '../../../../../core/config/acceso.config';
import { SucursalCatalogo } from '../../../../../core/models/compras/catalogos';
import {
  CajaDto,
  CuentaBancariaDto,
  EgresoTesoreriaDto,
  RegistrarEgresoTesoreriaDto,
  SolicitudEgresoDto,
} from '../../../../../core/models/finanzas';
import { AuthService } from '../../../../../core/services/auth';
import { CatalogosService } from '../../../../../core/services/compras/catalogos.service';
import {
  CajaFondoFijoService,
  CuentasBancariasService,
  ErrorFinanzasService,
  IngresosEgresosTesoreriaService,
} from '../../../../../core/services/finanzas';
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
  selector: 'app-egresos-tesoreria',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './egresos-tesoreria.html',
})
export class EgresosTesoreria implements OnInit {
  private readonly tesoreriaService = inject(IngresosEgresosTesoreriaService);
  private readonly cajaService = inject(CajaFondoFijoService);
  private readonly cuentasBancariasService = inject(CuentasBancariasService);
  private readonly catalogosService = inject(CatalogosService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly mediosPago = MEDIOS_PAGO_TESORERIA;
  readonly etiquetaCuenta = etiquetaCuentaBancaria;
  readonly rolesEjecutar = [...MATRIZ_ACCESO_FASE3.EGRESOS_EJECUTAR];

  egresos: EgresoTesoreriaDto[] = [];
  solicitudes: SolicitudEgresoDto[] = [];
  cajas: CajaDto[] = [];
  cuentasBancarias: CuentaBancariaDto[] = [];
  sucursales: SucursalCatalogo[] = [];

  seleccionado: EgresoTesoreriaDto | null = null;
  cargando = false;
  procesando = false;
  confirmandoRegistro = false;
  confirmandoEjecucion = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  filtroEstado = '';
  busqueda = '';

  form = {
    solicitudEgresoId: null as number | null,
    fechaEgreso: fechaHoyIso(),
    medioPagoCodigo: 'TRANSFERENCIA',
    cuentaBancariaId: null as number | null,
    cajaId: null as number | null,
    referencia: '',
  };

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () =>
        (Boolean(this.form.solicitudEgresoId) || Boolean(this.form.referencia.trim())) &&
        !this.procesando,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.egresos = [];
          this.solicitudes = [];
          this.cajas = [];
          this.seleccionado = null;
          this.confirmandoRegistro = false;
          this.confirmandoEjecucion = false;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          forkJoin({
            egresos: this.tesoreriaService.listarEgresos(sucursalId).pipe(catchError(() => of([]))),
            solicitudes: this.tesoreriaService
              .listarSolicitudesEgreso(sucursalId)
              .pipe(catchError(() => of([]))),
            cajas: this.cajaService.listarCajas(sucursalId).pipe(catchError(() => of([]))),
            cuentasBancarias: this.cuentasBancariasService.listar().pipe(catchError(() => of([]))),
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
          this.egresos = res.egresos;
          this.solicitudes = res.solicitudes;
          this.cajas = res.cajas;
          this.cuentasBancarias = res.cuentasBancarias;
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

  get solicitudesAprobadas(): SolicitudEgresoDto[] {
    return this.solicitudes.filter((s) => s.estado === 'Aprobada');
  }

  get solicitudSeleccionada(): SolicitudEgresoDto | null {
    return (
      this.solicitudes.find((s) => s.solicitudEgresoId === Number(this.form.solicitudEgresoId)) ??
      null
    );
  }

  get bloqueadoRegistroSod(): boolean {
    const sol = this.solicitudSeleccionada;
    if (!sol || !this.usuarioActualId) return false;
    return (
      sol.solicitanteUsuarioId === this.usuarioActualId ||
      sol.aprobadoPorUsuarioId === this.usuarioActualId
    );
  }

  get esMedioEfectivo(): boolean {
    return this.form.medioPagoCodigo === 'EFECTIVO';
  }

  get cajasDisponibles(): CajaDto[] {
    const sol = this.solicitudSeleccionada;
    return this.cajas.filter(
      (c) =>
        c.estado === 'Activa' &&
        Boolean(c.sesionAbiertaId) &&
        (!sol || (c.sucursalId === sol.sucursalId && c.monedaCodigo === sol.monedaCodigo)),
    );
  }

  get cuentasBancariasDisponibles(): CuentaBancariaDto[] {
    const sol = this.solicitudSeleccionada;
    return this.cuentasBancarias.filter(
      (c) => c.habilitado && (!sol || c.monedaCodigo === sol.monedaCodigo),
    );
  }

  get formularioValido(): boolean {
    if (!this.form.solicitudEgresoId || this.bloqueadoRegistroSod) return false;
    if (normalizarReferencia(this.form.referencia).length < 2) return false;
    if (this.esMedioEfectivo) {
      return Boolean(this.form.cajaId) && !this.form.cuentaBancariaId;
    }
    return Boolean(this.form.cuentaBancariaId) && !this.form.cajaId;
  }

  get egresosFiltrados(): EgresoTesoreriaDto[] {
    const q = this.busqueda.trim().toLowerCase();
    return this.egresos.filter((e) => {
      if (this.filtroEstado && e.estado !== this.filtroEstado) return false;
      if (q) {
        const txt = `${e.codigo} ${e.referencia} ${e.medioPagoCodigo}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  cargarDatos(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  alCambiarMedio(): void {
    if (this.esMedioEfectivo) {
      this.form.cuentaBancariaId = null;
    } else {
      this.form.cajaId = null;
    }
  }

  alCambiarSolicitud(): void {
    this.form.cajaId = null;
    this.form.cuentaBancariaId = null;
  }

  registrarEgreso(): void {
    if (this.procesando || !this.formularioValido) return;

    const dto: RegistrarEgresoTesoreriaDto = {
      solicitudEgresoId: Number(this.form.solicitudEgresoId),
      fechaEgreso: this.form.fechaEgreso || null,
      medioPagoCodigo: this.form.medioPagoCodigo,
      cuentaBancariaId: this.esMedioEfectivo ? null : Number(this.form.cuentaBancariaId),
      cajaId: this.esMedioEfectivo ? Number(this.form.cajaId) : null,
      referencia: normalizarReferencia(this.form.referencia),
    };

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .registrarEgreso(dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoRegistro = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (creado) => {
          this.egresos = [creado, ...this.egresos];
          this.seleccionado = creado;
          this.form.solicitudEgresoId = null;
          this.form.referencia = '';
          this.form.cajaId = null;
          this.form.cuentaBancariaId = null;
          this.mensajeExito = `Egreso ${creado.codigo} registrado en estado ${creado.estado}.`;
          this.cargarDatos();
        },
        error: (err) => {
          const det = this.errorService.procesarError(err);
          this.mensajeError = det.mensaje;
          this.errorConcurrencia = det.esConflictoRowVersion;
          this.cdr.detectChanges();
        },
      });
  }

  seleccionarEgreso(e: EgresoTesoreriaDto): void {
    this.confirmandoEjecucion = false;
    this.errorConcurrencia = false;
    this.tesoreriaService.obtenerEgresoPorId(e.egresoTesoreriaId).subscribe({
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

  ejecutarEgreso(): void {
    if (!this.seleccionado || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.tesoreriaService
      .ejecutarEgreso(this.seleccionado.egresoTesoreriaId, {
        rowVersion: this.seleccionado.rowVersion,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoEjecucion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizado) => {
          this.seleccionado = actualizado;
          this.egresos = this.egresos.map((x) =>
            x.egresoTesoreriaId === actualizado.egresoTesoreriaId ? actualizado : x,
          );
          this.mensajeExito = `Egreso ${actualizado.codigo} ejecutado correctamente.`;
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

  bloqueadoEjecucionSod(egreso: EgresoTesoreriaDto): boolean {
    if (!this.usuarioActualId) return false;
    const sol = this.solicitudes.find((s) => s.solicitudEgresoId === egreso.solicitudEgresoId);
    if (!sol) return false;
    return (
      sol.solicitanteUsuarioId === this.usuarioActualId ||
      sol.aprobadoPorUsuarioId === this.usuarioActualId
    );
  }

  descripcionFondo(e: EgresoTesoreriaDto): string {
    if (e.cajaId) {
      const c = this.cajas.find((x) => x.cajaId === e.cajaId);
      return c ? `Caja ${c.codigo}` : `Caja #${e.cajaId}`;
    }
    if (e.cuentaBancariaId) {
      const cb = this.cuentasBancarias.find((x) => x.cuentaBancariaId === e.cuentaBancariaId);
      return cb ? etiquetaCuentaBancaria(cb) : `Cuenta #${e.cuentaBancariaId}`;
    }
    return '—';
  }

  nombreSucursal(id: number): string {
    return this.sucursales.find((s) => s.id === id)?.codigo ?? `#${id}`;
  }

  puedeContabilizar(): boolean {
    return this.auth.tieneRol('CONTADOR', 'CONTADOR_GENERAL', 'ACCESO_GENERAL_PRUEBAS');
  }

  exportarCsv(): void {
    exportarTablaCsv(
      ['Código', 'Fecha', 'Sucursal', 'Medio', 'Fondo', 'Referencia', 'Moneda', 'Importe', 'Estado'],
      this.egresosFiltrados.map((e) => [
        e.codigo,
        e.fechaEgreso,
        this.nombreSucursal(e.sucursalId),
        e.medioPagoCodigo,
        this.descripcionFondo(e),
        e.referencia,
        e.monedaCodigo,
        e.importe.toFixed(2),
        e.estado,
      ]),
      'egresos-tesoreria.csv',
    );
  }
}
