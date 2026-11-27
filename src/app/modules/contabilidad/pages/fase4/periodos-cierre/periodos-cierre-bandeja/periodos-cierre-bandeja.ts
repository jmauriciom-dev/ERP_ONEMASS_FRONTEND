import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MATRIZ_ACCESO_FASE4C } from '../../../../../../core/config/acceso.config';
import {
  AsientoCierreEjercicioRespuestaDto,
  AsientoContableConsultaDto,
  CerrarPeriodoContableDto,
  PeriodoContableCrearDto,
  PeriodoContableDto,
  PeriodoContableHistorialDto,
  PrevalidacionCierrePeriodoDto,
  ReabrirPeriodoContableDto,
} from '../../../../../../core/models/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import {
  AsientosContablesService,
  ErrorFinanzasService,
  PeriodosContablesService,
} from '../../../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { obtenerClaseBadgeEstado } from '../../../../../../shared/utils/estado-estilo';
import {
  ESTADOS_PERIODO_FILTRO,
  NOMBRES_MESES_PERU,
  filtrarPeriodosContables,
  formatearFechaHoraPeru,
  formatearPeriodoContable,
  puedeCerrarPeriodoContable,
  puedeCrearPeriodoContable,
  puedeReabrirPeriodoContable,
  tieneRolCierrePeriodo,
  tieneRolReaperturaPeriodo,
} from '../../../../../../shared/utils/periodos-cierre.util';
import { CierreAnualPanel } from '../components/cierre-anual-panel/cierre-anual-panel';
import { PeriodoCierreDialog } from '../components/periodo-cierre-dialog/periodo-cierre-dialog';
import { PeriodoPrevalidacionPanel } from '../components/periodo-prevalidacion-panel/periodo-prevalidacion-panel';
import { PeriodoReaperturaDialog } from '../components/periodo-reapertura-dialog/periodo-reapertura-dialog';

export interface AuditoriaOperacionPeriodoUi {
  tipoResultado: string;
  mensaje: string;
  anio: number;
  mes: number;
  ultimoEvento?: PeriodoContableHistorialDto | null;
}

@Component({
  selector: 'app-periodos-cierre-bandeja',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TieneRolDirective,
    PeriodoPrevalidacionPanel,
    PeriodoCierreDialog,
    PeriodoReaperturaDialog,
    CierreAnualPanel,
  ],
  templateUrl: './periodos-cierre-bandeja.html',
  styleUrl: './periodos-cierre-bandeja.css',
})
export class PeriodosCierreBandeja implements OnInit {
  private readonly periodosService = inject(PeriodosContablesService);
  private readonly asientosService = inject(AsientosContablesService);
  private readonly errorFinanzas = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly rolesCreacion = [...MATRIZ_ACCESO_FASE4C.PERIODOS_CREACION];
  readonly mesesCatalogo = NOMBRES_MESES_PERU;
  readonly estadosFiltro = ESTADOS_PERIODO_FILTRO;

  readonly badgeEstado = obtenerClaseBadgeEstado;
  readonly formatearPeriodo = formatearPeriodoContable;
  readonly formatearFechaHora = formatearFechaHoraPeru;

  // Datos y filtros
  periodos: PeriodoContableDto[] = [];
  filtroEjercicio: number | null = null;
  filtroMes: number | null = null;
  filtroEstado = '';

  // Creación opcional de nuevo período
  mostrarNuevoPeriodo = false;
  nuevoAnio = new Date().getFullYear();
  nuevoMes = new Date().getMonth() + 1;

  // Prevalidación seleccionada
  periodoPrevalidado: PeriodoContableDto | null = null;
  prevalidacionActual: PrevalidacionCierrePeriodoDto | null = null;

  // Diálogos de cierre y reapertura
  periodoParaCerrar: PeriodoContableDto | null = null;
  periodoParaReabrir: PeriodoContableDto | null = null;

  // Cierre anual
  anioCierreAnual = new Date().getFullYear();
  resultadoCierreAnual: AsientoCierreEjercicioRespuestaDto | null = null;

  // Estados de carga / bloqueo doble envío
  cargandoListado = false;
  creandoPeriodo = false;
  cargandoPrevalidacion = false;
  procesandoCierre = false;
  procesandoReapertura = false;
  procesandoCierreAnual = false;
  procesandoContabilizacionAnual = false;

  // Feedback y concurrencia 409
  mensajeErrorGlobal: string | null = null;
  requiereRecargaGlobal = false;
  periodoIdRecargaGlobal: number | null = null;
  mensajeExitoGlobal: string | null = null;
  auditoriaReciente: AuditoriaOperacionPeriodoUi | null = null;

  mensajeErrorCierre: string | null = null;
  requiereRecargaCierre = false;
  mensajeErrorReapertura: string | null = null;
  requiereRecargaReapertura = false;
  mensajeErrorCierreAnual: string | null = null;

  // Registro local del último usuario de cierre observado en respuestas del Backend por período
  usuariosCierrePorPeriodo: Record<number, number> = {};

  get rolesUsuario(): string[] {
    return this.auth.usuario()?.roles ?? [];
  }

  get puedeCrear(): boolean {
    return puedeCrearPeriodoContable(this.rolesUsuario);
  }

  get puedeCerrarAlguno(): boolean {
    return tieneRolCierrePeriodo(this.rolesUsuario);
  }

  get puedeReabrirAlguno(): boolean {
    return tieneRolReaperturaPeriodo(this.rolesUsuario);
  }

  get periodosFiltrados(): PeriodoContableDto[] {
    return filtrarPeriodosContables(this.periodos, {
      ejercicio: this.filtroEjercicio,
      mes: this.filtroMes,
      estado: this.filtroEstado,
    });
  }

  get ejerciciosDisponibles(): number[] {
    const set = new Set<number>(this.periodos.map((p) => p.anio));
    return Array.from(set).sort((a, b) => b - a);
  }

  ngOnInit(): void {
    this.cargarPeriodos();
  }

  cargarPeriodos(): void {
    this.cargandoListado = true;
    this.mensajeErrorGlobal = null;
    this.requiereRecargaGlobal = false;

    this.periodosService
      .listar()
      .pipe(
        finalize(() => {
          this.cargandoListado = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (lista) => {
          this.periodos = lista ?? [];
          if (this.periodos.length > 0 && !this.periodos.some((p) => p.anio === this.anioCierreAnual)) {
            this.anioCierreAnual = this.periodos[0].anio;
          }
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorGlobal = info.mensaje;
        },
      });
  }

  limpiarFiltros(): void {
    this.filtroEjercicio = null;
    this.filtroMes = null;
    this.filtroEstado = '';
  }

  crearNuevoPeriodo(): void {
    if (!this.puedeCrear || this.creandoPeriodo) return;
    this.creandoPeriodo = true;
    this.mensajeErrorGlobal = null;
    this.mensajeExitoGlobal = null;

    const dto: PeriodoContableCrearDto = {
      anio: Number(this.nuevoAnio),
      mes: Number(this.nuevoMes),
      estado: 'Abierto',
    };

    this.periodosService
      .crear(dto)
      .pipe(
        finalize(() => {
          this.creandoPeriodo = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (creado) => {
          this.mostrarNuevoPeriodo = false;
          this.mensajeExitoGlobal = `Período ${formatearPeriodoContable(creado.anio, creado.mes)} creado en estado Abierto.`;
          this.cargarPeriodos();
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorGlobal = info.mensaje;
        },
      });
  }

  prevalidarPeriodo(periodo: PeriodoContableDto, abrirSiPuedeCerrar = false): void {
    this.cargandoPrevalidacion = true;
    this.periodoPrevalidado = periodo;
    this.mensajeErrorGlobal = null;
    this.requiereRecargaGlobal = false;

    this.periodosService
      .prevalidarCierre(periodo.periodoContableId)
      .pipe(
        finalize(() => {
          this.cargandoPrevalidacion = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (res) => {
          this.prevalidacionActual = res;
          if (
            abrirSiPuedeCerrar &&
            puedeCerrarPeriodoContable(periodo, this.rolesUsuario, res)
          ) {
            this.abrirDialogoCierre(periodo);
          }
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorGlobal = info.mensaje;
          this.prevalidacionActual = null;
        },
      });
  }

  estaBloqueadoEnPrevalidacion(periodo: PeriodoContableDto): boolean {
    return Boolean(
      this.prevalidacionActual &&
        this.prevalidacionActual.periodoContableId === periodo.periodoContableId &&
        !this.prevalidacionActual.puedeCerrar,
    );
  }

  iniciarCierreDesdeFila(periodo: PeriodoContableDto): void {
    if (!this.puedeCerrarAlguno || periodo.estado !== 'Abierto') return;

    if (
      this.prevalidacionActual &&
      this.prevalidacionActual.periodoContableId === periodo.periodoContableId
    ) {
      if (this.prevalidacionActual.puedeCerrar) {
        this.abrirDialogoCierre(periodo);
      }
      return;
    }

    this.prevalidarPeriodo(periodo, true);
  }

  abrirDialogoCierre(periodo: PeriodoContableDto): void {
    if (!puedeCerrarPeriodoContable(periodo, this.rolesUsuario, this.prevalidacionActual)) {
      return;
    }
    this.mensajeErrorCierre = null;
    this.requiereRecargaCierre = false;
    this.periodoParaCerrar = periodo;
    this.cdr.markForCheck();
  }

  ejecutarCierre(dto: CerrarPeriodoContableDto): void {
    if (!this.periodoParaCerrar || this.procesandoCierre) return;
    const objetivo = this.periodoParaCerrar;
    this.procesandoCierre = true;
    this.mensajeErrorCierre = null;
    this.requiereRecargaCierre = false;
    this.mensajeExitoGlobal = null;

    this.periodosService
      .cerrar(objetivo.periodoContableId, dto)
      .pipe(
        finalize(() => {
          this.procesandoCierre = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.periodoParaCerrar = null;
          this.aplicarRespuestaOperacionPeriodo(resp);
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorCierre = info.mensaje;
          this.requiereRecargaCierre = info.status === 409;
        },
      });
  }

  recargarPeriodoParaCierre(): void {
    if (!this.periodoParaCerrar) return;
    const id = this.periodoParaCerrar.periodoContableId;
    this.procesandoCierre = true;

    this.periodosService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.procesandoCierre = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (fresco) => {
          this.requiereRecargaCierre = false;
          this.mensajeErrorCierre = null;
          this.actualizarPeriodoEnLista(fresco);
          if (fresco.estado === 'Abierto') {
            this.periodoParaCerrar = fresco;
            this.prevalidarPeriodo(fresco, false);
          } else {
            this.periodoParaCerrar = null;
            this.mensajeErrorGlobal = `El período ${formatearPeriodoContable(fresco.anio, fresco.mes)} ya fue cerrado en el servidor.`;
          }
        },
        error: (err) => {
          this.mensajeErrorCierre = this.errorFinanzas.procesarError(err).mensaje;
        },
      });
  }

  puedeReabrirFila(periodo: PeriodoContableDto): boolean {
    return puedeReabrirPeriodoContable(periodo, this.rolesUsuario);
  }

  abrirDialogoReapertura(periodo: PeriodoContableDto): void {
    if (!this.puedeReabrirFila(periodo)) return;
    this.mensajeErrorReapertura = null;
    this.requiereRecargaReapertura = false;
    this.periodoParaReabrir = periodo;
    this.cdr.markForCheck();
  }

  ejecutarReapertura(dto: ReabrirPeriodoContableDto): void {
    if (!this.periodoParaReabrir || this.procesandoReapertura) return;
    const objetivo = this.periodoParaReabrir;
    this.procesandoReapertura = true;
    this.mensajeErrorReapertura = null;
    this.requiereRecargaReapertura = false;
    this.mensajeExitoGlobal = null;

    this.periodosService
      .reabrir(objetivo.periodoContableId, dto)
      .pipe(
        finalize(() => {
          this.procesandoReapertura = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.periodoParaReabrir = null;
          this.aplicarRespuestaOperacionPeriodo(resp);
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorReapertura = info.mensaje;
          this.requiereRecargaReapertura = info.status === 409;
        },
      });
  }

  recargarPeriodoParaReapertura(): void {
    if (!this.periodoParaReabrir) return;
    const id = this.periodoParaReabrir.periodoContableId;
    this.procesandoReapertura = true;

    this.periodosService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.procesandoReapertura = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (fresco) => {
          this.requiereRecargaReapertura = false;
          this.mensajeErrorReapertura = null;
          this.actualizarPeriodoEnLista(fresco);
          if (fresco.estado === 'Cerrado') {
            this.periodoParaReabrir = fresco;
          } else {
            this.periodoParaReabrir = null;
            this.mensajeErrorGlobal = `El período ${formatearPeriodoContable(fresco.anio, fresco.mes)} ya fue reabierto por otro usuario.`;
          }
        },
        error: (err) => {
          this.mensajeErrorReapertura = this.errorFinanzas.procesarError(err).mensaje;
        },
      });
  }

  generarAsientoCierreAnual(anio: number): void {
    if (this.procesandoCierreAnual) return;
    this.procesandoCierreAnual = true;
    this.mensajeErrorCierreAnual = null;
    this.mensajeExitoGlobal = null;

    this.periodosService
      .generarAsientoCierreAnual(anio)
      .pipe(
        finalize(() => {
          this.procesandoCierreAnual = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.resultadoCierreAnual = resp;
          const etiqueta =
            resp.tipoResultado === 'EXISTENTE' ? ' (asiento existente recuperado)' : '';
          this.mensajeExitoGlobal = `${resp.mensaje}${etiqueta}`;
        },
        error: (err) => {
          this.mensajeErrorCierreAnual = this.errorFinanzas.procesarError(err).mensaje;
        },
      });
  }

  contabilizarAsientoCierre(asiento: AsientoContableConsultaDto): void {
    if (this.procesandoContabilizacionAnual) return;
    this.procesandoContabilizacionAnual = true;
    this.mensajeErrorCierreAnual = null;
    this.mensajeExitoGlobal = null;

    this.asientosService
      .contabilizar(asiento.asientoContableId, { rowVersion: asiento.rowVersion })
      .pipe(
        finalize(() => {
          this.procesandoContabilizacionAnual = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          if (this.resultadoCierreAnual) {
            this.resultadoCierreAnual = {
              ...this.resultadoCierreAnual,
              asiento: {
                ...this.resultadoCierreAnual.asiento,
                estado: resp.estado,
                rowVersion: resp.rowVersion,
              },
            };
          }
          this.mensajeExitoGlobal = resp.mensaje || `Asiento ${resp.numeroAsiento} contabilizado.`;
        },
        error: (err) => {
          const info = this.errorFinanzas.procesarError(err);
          this.mensajeErrorCierreAnual = info.mensaje;
          if (info.status === 409) {
            this.generarAsientoCierreAnual(this.anioCierreAnual);
          }
        },
      });
  }

  usuarioCierreTexto(periodo: PeriodoContableDto): string {
    if (periodo.cerradoPor) return periodo.cerradoPor;
    const uid = periodo.cerradoPorUsuarioId ?? this.usuariosCierrePorPeriodo[periodo.periodoContableId];
    return uid ? `Usuario #${uid}` : '—';
  }

  private aplicarRespuestaOperacionPeriodo(resp: {
    tipoResultado: string;
    mensaje: string;
    periodo: PeriodoContableDto;
    prevalidacion?: PrevalidacionCierrePeriodoDto | null;
    ultimoEvento?: PeriodoContableHistorialDto | null;
  }): void {
    this.actualizarPeriodoEnLista(resp.periodo);
    if (resp.prevalidacion) {
      this.prevalidacionActual = resp.prevalidacion;
    } else if (this.periodoPrevalidado?.periodoContableId === resp.periodo.periodoContableId) {
      this.periodoPrevalidado = resp.periodo;
      if (resp.periodo.estado === 'Cerrado') {
        this.prevalidacionActual = null;
      }
    }

    if (resp.ultimoEvento?.accion === 'CIERRE' && resp.ultimoEvento.usuarioId) {
      this.usuariosCierrePorPeriodo = {
        ...this.usuariosCierrePorPeriodo,
        [resp.periodo.periodoContableId]: resp.ultimoEvento.usuarioId,
      };
    }

    this.auditoriaReciente = {
      tipoResultado: resp.tipoResultado,
      mensaje: resp.mensaje,
      anio: resp.periodo.anio,
      mes: resp.periodo.mes,
      ultimoEvento: resp.ultimoEvento ?? null,
    };
    this.mensajeExitoGlobal = resp.mensaje;
  }

  private actualizarPeriodoEnLista(actualizado: PeriodoContableDto): void {
    const existe = this.periodos.some(
      (p) => p.periodoContableId === actualizado.periodoContableId,
    );
    this.periodos = existe
      ? this.periodos.map((p) =>
          p.periodoContableId === actualizado.periodoContableId ? actualizado : p,
        )
      : [actualizado, ...this.periodos];
    if (this.periodoPrevalidado?.periodoContableId === actualizado.periodoContableId) {
      this.periodoPrevalidado = actualizado;
    }
  }
}
