import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

import {
  AutorizacionPagoDto,
  DecidirAutorizacionPagoDto,
  DecisionAutorizacion,
  ProgramacionPagoDetalleRespuestaDto,
  ProgramacionPagoListaDto,
} from '../../../../core/models/finanzas';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { AutorizacionesPagoService } from '../../../../core/services/finanzas/autorizaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerNombreAutorizador } from '../../../../shared/utils/autorizador.util';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-autorizaciones-pago',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './autorizaciones-pago.html',
  styleUrl: './autorizaciones-pago.css',
})
export class AutorizacionesPago implements OnInit {
  private readonly programacionService = inject(ProgramacionesPagoService);
  private readonly autorizacionService = inject(AutorizacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  readonly obtenerNombreAutorizador = obtenerNombreAutorizador;
  readonly claseBadge = obtenerClaseBadgeEstado;

  programaciones: ProgramacionPagoListaDto[] = [];
  programacionSeleccionada: ProgramacionPagoDetalleRespuestaDto | null = null;
  autorizaciones: AutorizacionPagoDto[] = [];

  autorizacionParaDecidir: AutorizacionPagoDto | null = null;
  decisionSeleccionada: DecisionAutorizacion = 'Aprobada';
  comentario: string = '';
  confirmandoDecision: boolean = false;

  cargandoLista = false;
  cargandoDetalle = false;
  procesandoDecision = false;

  mensajeExito = '';
  mensajeError = '';
  errorConcurrencia = false;
  filtroEstado = 'Pendientes';

  ngOnInit(): void {
    this.sucursalContext.registrarProtectorCambios(
      () => this.confirmandoDecision && !this.procesandoDecision,
      this.destroyRef,
    );

    this.recargar$
      .pipe(
        tap(() => {
          this.cargandoLista = true;
          this.mensajeError = '';
          this.errorConcurrencia = false;
          this.programaciones = [];
          this.programacionSeleccionada = null;
          this.autorizaciones = [];
          this.autorizacionParaDecidir = null;
          this.confirmandoDecision = false;
          this.cdr.detectChanges();
        }),
        switchMap((sucursalId) =>
          this.programacionService.listar(sucursalId).pipe(
            catchError((error) => {
              this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
              return EMPTY;
            }),
            finalize(() => {
              this.cargandoLista = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lista) => {
        this.programaciones = Array.isArray(lista) ? lista : [];
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.recargar$.next(ctx.sucursalId);
      });
  }

  cargarBandeja(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  get programacionesFiltradas(): ProgramacionPagoListaDto[] {
    if (this.filtroEstado === 'Pendientes') {
      return this.programaciones.filter(p =>
        ['PendienteAprobacion', 'EnAutorizacion'].includes(p.estado),
      );
    }
    return this.programaciones;
  }

  seleccionarProgramacion(p: ProgramacionPagoListaDto): void {
    this.cargandoDetalle = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.autorizacionParaDecidir = null;
    this.confirmandoDecision = false;
    this.errorConcurrencia = false;

    this.programacionService
      .obtenerPorId(p.programacionPagoId)
      .pipe(
        finalize(() => {
          this.cargandoDetalle = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: det => {
          this.programacionSeleccionada = det;
          this.cargarAutorizaciones(det.programacionPagoId);
          this.cdr.detectChanges();
        },
        error: error => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
          this.cdr.detectChanges();
        },
      });
  }

  cargarAutorizaciones(programacionId: number): void {
    this.autorizaciones = [];
    this.programacionService.obtenerAutorizaciones(programacionId).subscribe({
      next: auts => {
        this.autorizaciones = Array.isArray(auts) ? auts : [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.autorizaciones = [];
        this.cdr.detectChanges();
      },
    });
  }

  iniciarDecision(aut: AutorizacionPagoDto, tipo: DecisionAutorizacion): void {
    this.autorizacionParaDecidir = aut;
    this.decisionSeleccionada = tipo;
    this.comentario = '';
    this.confirmandoDecision = true;
    this.mensajeError = '';
    this.errorConcurrencia = false;
  }

  cancelarDecision(): void {
    this.autorizacionParaDecidir = null;
    this.confirmandoDecision = false;
    this.comentario = '';
    this.mensajeError = '';
  }

  get esComentarioValido(): boolean {
    if (this.decisionSeleccionada === 'Aprobada') {
      return this.comentario.length <= 500;
    }
    const comentarioLimpio = this.comentario.trim();
    return comentarioLimpio.length > 0 && comentarioLimpio.length <= 500;
  }

  ejecutarDecision(): void {
    if (
      !this.programacionSeleccionada ||
      !this.autorizacionParaDecidir ||
      !this.esComentarioValido ||
      this.procesandoDecision
    ) {
      return;
    }

    const programacionId = this.programacionSeleccionada.programacionPagoId;
    const autorizacionId = this.autorizacionParaDecidir.autorizacionPagoId;

    const dto: DecidirAutorizacionPagoDto = {
      decision: this.decisionSeleccionada,
      comentario: this.comentario.trim() || null,
      rowVersion: this.autorizacionParaDecidir.rowVersion,
    };

    this.procesandoDecision = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.autorizacionService
      .decidir(programacionId, autorizacionId, dto)
      .pipe(
        finalize(() => {
          this.procesandoDecision = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: resp => {
          this.mensajeExito =
            resp.mensaje ||
            `Decisión '${this.decisionSeleccionada}' registrada exitosamente.`;
          this.confirmandoDecision = false;
          this.autorizacionParaDecidir = null;
          this.comentario = '';
          // Refrescar detalle y lista
          this.cargarBandeja();
          this.seleccionarProgramacion({
            programacionPagoId: programacionId,
          } as ProgramacionPagoListaDto);
        },
        error: error => {
          if (error.status === 409) {
            this.errorConcurrencia = true;
            this.mensajeError =
              'La autorización fue modificada por otro usuario o ya fue decidida. Por favor recargue los datos.';
          } else if (error.status === 403) {
            this.mensajeError =
              'No tiene asignada esta autorización o existe un conflicto por separación de funciones (el creador no puede autorizar su propio pago).';
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
          }
          this.cdr.detectChanges();
        },
      });
  }

  recargarDetalle(): void {
    if (this.programacionSeleccionada) {
      this.seleccionarProgramacion({
        programacionPagoId: this.programacionSeleccionada.programacionPagoId,
      } as ProgramacionPagoListaDto);
    }
  }
}
