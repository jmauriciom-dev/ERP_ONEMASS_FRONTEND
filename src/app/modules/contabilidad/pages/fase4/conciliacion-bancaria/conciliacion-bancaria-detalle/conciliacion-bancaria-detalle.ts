import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { MATRIZ_ACCESO_FASE4A } from '../../../../../../core/config/acceso.config';
import {
  ConciliacionBancariaDetalleDto,
  PartidasPendientesConciliacionDto,
  RegistrarLineasExtractoDto,
  ResultadoEmparejamientoAutomaticoDto,
} from '../../../../../../core/models/finanzas';
import {
  ConciliacionBancariaService,
  ErrorFinanzasService,
} from '../../../../../../core/services/finanzas';
import { AuthService } from '../../../../../../core/services/auth';
import { TieneRolDirective } from '../../../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../../../shared/pipes/formato-moneda.pipe';
import {
  enmascararCuentaConciliacion,
  formatearPeriodoConciliacion,
} from '../../../../../../shared/utils/conciliacion-bancaria.util';
import { obtenerClaseBadgeEstado } from '../../../../../../shared/utils/estado-estilo';
import { ConciliacionEmparejamiento } from '../components/conciliacion-emparejamiento/conciliacion-emparejamiento';
import { ConciliacionImportacionLineas } from '../components/conciliacion-importacion-lineas/conciliacion-importacion-lineas';
import { ConciliacionPartidasPendientes } from '../components/conciliacion-partidas-pendientes/conciliacion-partidas-pendientes';

@Component({
  selector: 'app-conciliacion-bancaria-detalle',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TieneRolDirective,
    FormatoMonedaPipe,
    ConciliacionEmparejamiento,
    ConciliacionImportacionLineas,
    ConciliacionPartidasPendientes,
  ],
  templateUrl: './conciliacion-bancaria-detalle.html',
  styleUrl: './conciliacion-bancaria-detalle.css',
})
export class ConciliacionBancariaDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly conciliacionService = inject(ConciliacionBancariaService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly rolesEscritura = [...MATRIZ_ACCESO_FASE4A.CONCILIACION_ESCRITURA];
  readonly claseBadge = obtenerClaseBadgeEstado;
  readonly enmascararCuenta = enmascararCuentaConciliacion;
  readonly formatearPeriodo = formatearPeriodoConciliacion;

  conciliacionId = 0;
  detalle: ConciliacionBancariaDetalleDto | null = null;
  partidas: PartidasPendientesConciliacionDto | null = null;
  resultadoAutomatico: ResultadoEmparejamientoAutomaticoDto | null = null;

  tabActiva: 'emparejamiento' | 'carga' | 'pendientes' = 'emparejamiento';
  cargando = false;
  procesando = false;
  errorConcurrencia = false;
  mensajeError = '';
  mensajeExito = '';

  confirmandoCierre = false;
  observacionCierre = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (Number.isInteger(id) && id > 0) {
      this.conciliacionId = id;
      this.cargarTodo();
    } else {
      this.mensajeError = 'El identificador de la conciliación bancaria no es válido.';
    }
  }

  get puedeOperar(): boolean {
    return this.auth.tieneRol(...MATRIZ_ACCESO_FASE4A.CONCILIACION_ESCRITURA);
  }

  get esCerrada(): boolean {
    return this.detalle?.estado === 'Cerrada';
  }

  get puedeCerrar(): boolean {
    return Boolean(
      this.detalle &&
        !this.esCerrada &&
        this.puedeOperar &&
        this.detalle.rowVersion?.trim() &&
        !this.procesando,
    );
  }

  cargarTodo(): void {
    if (!this.conciliacionId) return;
    this.cargando = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;

    forkJoin({
      detalle: this.conciliacionService.obtenerPorId(this.conciliacionId),
      partidas: this.conciliacionService.obtenerPartidasPendientes(this.conciliacionId),
    })
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: ({ detalle, partidas }) => {
          this.detalle = detalle;
          this.partidas = partidas;
          if (detalle.estado === 'Cerrada' && this.tabActiva === 'carga') {
            this.tabActiva = 'emparejamiento';
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  refrescarPartidas(): void {
    if (!this.conciliacionId) return;
    this.conciliacionService.obtenerPartidasPendientes(this.conciliacionId).subscribe({
      next: (partidas) => {
        this.partidas = partidas;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.manejarError(err);
      },
    });
  }

  registrarLineasManual(dto: RegistrarLineasExtractoDto): void {
    if (!this.detalle || this.esCerrada || !this.puedeOperar || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.conciliacionService
      .registrarLineas(this.detalle.conciliacionBancariaId, dto)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.detalle = actualizada;
          this.mensajeExito = `Se registraron ${dto.lineas.length} línea(s) en el extracto.`;
          this.tabActiva = 'emparejamiento';
          this.refrescarPartidas();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  importarCsvArchivo(evento: { archivo: File; tieneEncabezado: boolean }): void {
    if (!this.detalle || this.esCerrada || !this.puedeOperar || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.conciliacionService
      .importarCsvArchivo(
        this.detalle.conciliacionBancariaId,
        evento.archivo,
        evento.tieneEncabezado,
      )
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.detalle = actualizada;
          this.mensajeExito = `Archivo ${evento.archivo.name} importado correctamente (${actualizada.lineas.length} línea(s) acumuladas).`;
          this.tabActiva = 'emparejamiento';
          this.refrescarPartidas();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  ejecutarEmparejamientoAutomatico(toleranciaDias: number): void {
    if (!this.detalle || this.esCerrada || !this.puedeOperar || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.conciliacionService
      .emparejarAutomatico(this.detalle.conciliacionBancariaId, { toleranciaDias })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (res) => {
          this.resultadoAutomatico = res;
          this.detalle = res.conciliacion;
          this.mensajeExito = `Emparejamiento automático completado: ${res.lineasEmparejadas} línea(s) conciliada(s).`;
          this.refrescarPartidas();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  ejecutarEmparejamientoManual(evento: { lineaId: number; movimientoBancarioId: number }): void {
    if (!this.detalle || this.esCerrada || !this.puedeOperar || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.conciliacionService
      .emparejarManual(this.detalle.conciliacionBancariaId, evento.lineaId, {
        movimientoBancarioId: evento.movimientoBancarioId,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.detalle = actualizada;
          this.mensajeExito = `Línea emparejada manualmente con movimiento #${evento.movimientoBancarioId}.`;
          this.refrescarPartidas();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  ejecutarDesemparejamiento(lineaId: number): void {
    if (!this.detalle || this.esCerrada || !this.puedeOperar || this.procesando) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.conciliacionService
      .desemparejar(this.detalle.conciliacionBancariaId, lineaId)
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (actualizada) => {
          this.detalle = actualizada;
          this.mensajeExito = 'Línea desemparejada correctamente.';
          this.refrescarPartidas();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  cerrarConciliacion(): void {
    if (!this.detalle || !this.puedeCerrar) return;
    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.conciliacionService
      .cerrar(this.detalle.conciliacionBancariaId, {
        rowVersion: this.detalle.rowVersion,
        observacion: this.observacionCierre.trim() || null,
      })
      .pipe(
        finalize(() => {
          this.procesando = false;
          this.confirmandoCierre = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (cerrada) => {
          this.detalle = cerrada;
          this.observacionCierre = '';
          this.tabActiva = 'emparejamiento';
          this.mensajeExito = `Conciliación ${cerrada.codigo} cerrada definitivamente. Los saldos quedaron congelados.`;
          this.refrescarPartidas();
        },
        error: (err) => {
          this.manejarError(err);
        },
      });
  }

  private manejarError(err: unknown): void {
    const procesado = this.errorService.procesarError(err);
    this.errorConcurrencia =
      procesado.status === 409 &&
      (procesado.esConflictoRowVersion ||
        procesado.mensaje.toLowerCase().includes('cerrada') ||
        procesado.mensaje.toLowerCase().includes('modificada'));
    this.mensajeError = this.errorConcurrencia
      ? `${procesado.mensaje} Recarga los datos para obtener la versión vigente.`
      : procesado.mensaje;
    this.cdr.detectChanges();
  }
}
