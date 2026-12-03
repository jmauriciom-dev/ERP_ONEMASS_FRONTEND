import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, effect, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of, Subject, switchMap, tap } from 'rxjs';
import {
  MATRIZ_ACCESO_FASE4A,
  MATRIZ_ACCESO_FASE4B,
  MATRIZ_ACCESO_FASE4C,
  MATRIZ_ACCESO_FASE4D,
  MATRIZ_ACCESO_FASE5A,
  MATRIZ_ACCESO_FASE5B,
  MATRIZ_ACCESO_FASE5C,
  MATRIZ_ACCESO_FASE5D,
  MATRIZ_ACCESO_FASE5E,
  ROLES_LECTURA_TESORERIA,
  ROL_GENERAL_PRUEBAS,
} from '../../../../core/config/acceso.config';
import { AuthService } from '../../../../core/services/auth';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import {
  BancosTesoreriaService,
  CajaFondoFijoService,
  IngresosEgresosTesoreriaService,
} from '../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';

export interface IndicadoresTesoreriaFase3 {
  ingresosPeriodoTotal: number;
  ingresosPeriodoCantidad: number;
  egresosPeriodoTotal: number;
  egresosPeriodoCantidad: number;
  cajasAbiertas: number;
  cajasConDiferencia: number;
  solicitudesPendientes: number;
  rendicionesPendientes: number;
  saldoDisponibleFondosFijos: number;
  transferenciasPendAutorizacion: number;
  transferenciasPendEjecucion: number;
  comisionesPeriodoTotal: number;
  comisionesPeriodoCantidad: number;
}

@Component({
  selector: 'app-panel-contabilidad',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './panel-contabilidad.html',
  styleUrl: './panel-contabilidad.css',
})
export class PanelContabilidad implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly ingresosEgresosService = inject(IngresosEgresosTesoreriaService);
  private readonly cajaFondoService = inject(CajaFondoFijoService);
  private readonly bancosService = inject(BancosTesoreriaService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly disparoUsuario$ = new Subject<number | null>();
  private iniciado = false;

  readonly rolesLecturaTesoreria = [...ROLES_LECTURA_TESORERIA];
  readonly rolesConciliacionLectura = [...MATRIZ_ACCESO_FASE4A.CONCILIACION_LECTURA];
  readonly rolesAsientosLectura = [...MATRIZ_ACCESO_FASE4B.ASIENTOS_LECTURA];
  readonly rolesPeriodosLectura = [...MATRIZ_ACCESO_FASE4C.PERIODOS_LECTURA];
  readonly rolesEstadosFinancieros = [...MATRIZ_ACCESO_FASE4D.ESTADOS_FINANCIEROS_LECTURA];
  readonly rolesActivosFijosLectura = [...MATRIZ_ACCESO_FASE5A.ACTIVOS_LECTURA];
  readonly rolesNotasLectura = [...MATRIZ_ACCESO_FASE5B.NOTAS_LECTURA];
  readonly rolesIgvLectura = [...MATRIZ_ACCESO_FASE5C.IGV_LECTURA];
  readonly rolesDetraccionesLectura = [...MATRIZ_ACCESO_FASE5D.DETRACCIONES_LECTURA];
  readonly rolesLibrosElectronicosLectura = [...MATRIZ_ACCESO_FASE5E.LIBROS_ELECTRONICOS_LECTURA];
  readonly rolesTributarioPanel = Array.from(
    new Set([
      ...MATRIZ_ACCESO_FASE5B.NOTAS_LECTURA,
      ...MATRIZ_ACCESO_FASE5C.IGV_LECTURA,
      ...MATRIZ_ACCESO_FASE5D.DETRACCIONES_LECTURA,
      ...MATRIZ_ACCESO_FASE5E.LIBROS_ELECTRONICOS_LECTURA,
    ]),
  );

  indicadores: IndicadoresTesoreriaFase3 | null = null;
  cargandoIndicadores = false;
  private ultimoUsuarioCargadoId: number | null = null;

  constructor() {
    effect(() => {
      const usr = this.auth.usuario();
      const id = usr?.usuarioId ?? null;
      if (this.puedeVerIndicadoresTesoreria() && id !== this.ultimoUsuarioCargadoId) {
        this.ultimoUsuarioCargadoId = id;
        if (this.iniciado) {
          this.disparoUsuario$.next(this.sucursalContext.sucursalConsultaEfectivaId());
        } else {
          this.cargarIndicadoresReales(this.sucursalContext.sucursalConsultaEfectivaId());
        }
      } else if (!this.puedeVerIndicadoresTesoreria()) {
        this.ultimoUsuarioCargadoId = null;
        this.indicadores = null;
      }
    });
  }

  ngOnInit(): void {
    this.iniciado = true;
    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(
        tap(() => {
          this.indicadores = null;
        }),
        switchMap((ctx) => {
          if (!this.puedeVerIndicadoresTesoreria()) {
            return of(null);
          }
          return this.consultarIndicadoresObservable(ctx.sucursalId);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        if (res) {
          this.aplicarIndicadores(res.datos, res.sesionesPorCaja, res.sucursalId);
        }
      });

    this.disparoUsuario$
      .pipe(
        switchMap((sucursalId) => this.consultarIndicadoresObservable(sucursalId)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((res) => {
        if (res) {
          this.aplicarIndicadores(res.datos, res.sesionesPorCaja, res.sucursalId);
        }
      });
  }

  puedeVerIndicadoresTesoreria(): boolean {
    const usr = this.auth.usuario();
    if (!usr) return false;
    const roles = usr.roles ?? [];
    if (roles.includes(ROL_GENERAL_PRUEBAS)) return true;
    return roles.some((r) => r !== 'ADMIN_ERP' && ROLES_LECTURA_TESORERIA.includes(r));
  }

  cargarIndicadoresReales(sucursalId: number | null = this.sucursalContext.sucursalConsultaEfectivaId()): void {
    if (this.cargandoIndicadores) return;
    this.indicadores = null;
    this.consultarIndicadoresObservable(sucursalId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        if (res) {
          this.aplicarIndicadores(res.datos, res.sesionesPorCaja, res.sucursalId);
        }
      });
  }

  private consultarIndicadoresObservable(sucursalId: number | null) {
    this.cargandoIndicadores = true;

    // No existe endpoint agregado de KPIs en Fase 3: se consultan los listados GET reales
    // enviando sucursalId únicamente a los endpoints que lo soportan.
    return forkJoin({
      ingresos: this.ingresosEgresosService.listarIngresos(sucursalId).pipe(catchError(() => of([]))),
      egresos: this.ingresosEgresosService.listarEgresos(sucursalId).pipe(catchError(() => of([]))),
      solicitudes: this.ingresosEgresosService
        .listarSolicitudesEgreso(sucursalId)
        .pipe(catchError(() => of([]))),
      cajas: this.cajaFondoService.listarCajas(sucursalId).pipe(catchError(() => of([]))),
      fondos: this.cajaFondoService.listarFondosFijos(sucursalId).pipe(catchError(() => of([]))),
      rendiciones: this.cajaFondoService.listarRendiciones().pipe(catchError(() => of([]))),
      transferencias: this.bancosService.listarTransferencias(sucursalId).pipe(catchError(() => of([]))),
      comisiones: this.bancosService.listarComisiones(null, sucursalId).pipe(catchError(() => of([]))),
    }).pipe(
      switchMap((datos) => {
        const sesionesObs =
          datos.cajas.length > 0
            ? forkJoin(
                datos.cajas.map((c) =>
                  this.cajaFondoService.listarSesionesCaja(c.cajaId).pipe(catchError(() => of([]))),
                ),
              )
            : of([]);
        return sesionesObs.pipe(
          switchMap((sesionesPorCaja) => of({ datos, sesionesPorCaja, sucursalId })),
        );
      }),
      finalize(() => {
        this.cargandoIndicadores = false;
        this.cdr.detectChanges();
      }),
    );
  }

  private aplicarIndicadores(
    datos: {
      ingresos: any[];
      egresos: any[];
      solicitudes: any[];
      cajas: any[];
      fondos: any[];
      rendiciones: any[];
      transferencias: any[];
      comisiones: any[];
    },
    sesionesPorCaja: any[][],
    sucursalId: number | null,
  ): void {
    const ahora = new Date();
    const prefijoPeriodo = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;

    const fondosIds = new Set(datos.fondos.map((f) => f.fondoFijoId));
    const rendicionesFiltradas =
      sucursalId != null
        ? datos.rendiciones.filter((r) => fondosIds.has(r.fondoFijoId))
        : datos.rendiciones;
    const transferenciasFiltradas =
      sucursalId != null
        ? datos.transferencias.filter(
            (t) => t.sucursalOrigenId === sucursalId || t.sucursalDestinoId === sucursalId,
          )
        : datos.transferencias;
    const comisionesFiltradas =
      sucursalId != null
        ? datos.comisiones.filter((c) => c.sucursalId == null || c.sucursalId === sucursalId)
        : datos.comisiones;

    const ingresosPeriodo = datos.ingresos.filter((i) =>
      (i.fechaIngreso || '').startsWith(prefijoPeriodo),
    );
    const egresosPeriodo = datos.egresos.filter((e) =>
      (e.fechaEgreso || '').startsWith(prefijoPeriodo),
    );
    const comisionesPeriodo = comisionesFiltradas.filter((c) =>
      (c.fecha || '').startsWith(prefijoPeriodo),
    );

    const cajasConDiferencia = sesionesPorCaja.filter((sesiones) =>
      sesiones.some(
        (s) =>
          (s.diferencia !== null && s.diferencia !== undefined && s.diferencia !== 0) ||
          (s.arqueos ?? []).some((a: any) => a.diferencia !== 0),
      ),
    ).length;

    this.indicadores = {
      ingresosPeriodoTotal: ingresosPeriodo.reduce((acc, x) => acc + x.importe, 0),
      ingresosPeriodoCantidad: ingresosPeriodo.length,
      egresosPeriodoTotal: egresosPeriodo.reduce((acc, x) => acc + x.importe, 0),
      egresosPeriodoCantidad: egresosPeriodo.length,
      cajasAbiertas: datos.cajas.filter((c) => Boolean(c.sesionAbiertaId)).length,
      cajasConDiferencia,
      solicitudesPendientes: datos.solicitudes.filter((s) => s.estado === 'EnAprobacion').length,
      rendicionesPendientes: rendicionesFiltradas.filter(
        (r) => r.estado === 'Registrada' || r.estado === 'Observada',
      ).length,
      saldoDisponibleFondosFijos: datos.fondos.reduce(
        (acc, f) => acc + (f.saldoDisponible || 0),
        0,
      ),
      transferenciasPendAutorizacion: transferenciasFiltradas.filter(
        (t) => t.estado === 'Registrada',
      ).length,
      transferenciasPendEjecucion: transferenciasFiltradas.filter(
        (t) => t.estado === 'Autorizada',
      ).length,
      comisionesPeriodoTotal: comisionesPeriodo.reduce((acc, c) => acc + c.importe, 0),
      comisionesPeriodoCantidad: comisionesPeriodo.length,
    };
    this.cdr.detectChanges();
  }
}
