import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  AutorizacionPago,
  DecisionFinalAutorizacion,
  DecidirAutorizacionPagoSolicitud,
  ProgramacionPagoCuenta,
  ProgramacionPagoDetalle as ProgramacionPagoDetalleModel
} from '../../models/programacion-pago';
import { ProgramacionPagoService } from '../../services/programacion-pago.service';

@Component({
  selector: 'app-programacion-pago-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './programacion-pago-detalle.html',
  styleUrl: './programacion-pago-detalle.css',
})
export class ProgramacionPagoDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(ProgramacionPagoService);
  private readonly cdr = inject(ChangeDetectorRef);

  programacion: ProgramacionPagoDetalleModel | null = null;
  cargando = false;
  enviandoAutorizacion = false;
  cargandoAutorizaciones = false;
  autorizaciones: AutorizacionPago[] = [];
  mensajeExito = '';
  mensajeError = '';
  noEncontrada = false;
  autorizacionSeleccionada: AutorizacionPago | null = null;
  decisionSeleccionada: DecisionFinalAutorizacion | null = null;
  comentarioDecision = '';
  decidiendoAutorizacion = false;
  mensajeExitoDecision = '';
  mensajeErrorDecision = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError =
        'El identificador de la programación no es válido.';
      return;
    }

    this.cargar(id);
  }

  get puedeEnviarAutorizacion(): boolean {
    return (
      this.programacion !== null &&
      this.programacion.habilitado &&
      ['Borrador', 'Generada'].includes(this.programacion.estado) &&
      !this.enviandoAutorizacion
    );
  }

  cargar(
    id: number,
    conservarExito = false,
    forzarAutorizaciones = false,
    conservarError = false
  ): void {
    this.cargando = true;
    if (!conservarError) {
      this.mensajeError = '';
    }
    if (!conservarExito) {
      this.mensajeExito = '';
    }
    this.noEncontrada = false;

    this.service
      .obtener(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.programacion = respuesta;
          this.noEncontrada = !respuesta;

          if (
            respuesta &&
            (forzarAutorizaciones ||
              this.debeConsultarAutorizaciones(respuesta.estado))
          ) {
            this.cargarAutorizaciones(id);
          } else {
            this.autorizaciones = [];
          }

          this.cdr.detectChanges();
        },
        error: (error: HttpErrorResponse) => {
          console.error(
            'Error al consultar programación de pago:',
            error
          );

          if (error.status === 404) {
            this.noEncontrada = true;
          } else {
            this.mensajeError = this.obtenerMensajeError(
              error,
              'No fue posible cargar el detalle de la programación.'
            );
          }

          this.cdr.detectChanges();
        },
      });
  }

  enviarAutorizacion(): void {
    if (!this.programacion || !this.puedeEnviarAutorizacion) {
      return;
    }

    const programacionPagoId = this.programacion.programacionPagoId;
    this.enviandoAutorizacion = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.service
      .enviarAAutorizacion(programacionPagoId)
      .pipe(
        finalize(() => {
          this.enviandoAutorizacion = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.mensajeExito =
            'La programación fue enviada a autorización correctamente.';
          this.cargar(programacionPagoId, true, true);
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 409) {
            this.mensajeError =
              'La programación ya fue enviada o tiene una autorización pendiente.';
            this.cargar(programacionPagoId, true, true, true);
          } else if (error.status === 404) {
            this.mensajeError = 'No se encontró la programación de pago.';
          } else if (error.status === 0) {
            this.mensajeError = 'No se pudo conectar con el servidor.';
          } else if (error.status === 400) {
            this.mensajeError = this.obtenerMensajeError(
              error,
              'La solicitud no es válida.'
            );
          } else if (error.status >= 500) {
            this.mensajeError =
              'No fue posible enviar la programación a autorización.';
          } else {
            this.mensajeError =
              'No fue posible enviar la programación a autorización.';
          }

          this.cdr.detectChanges();
        },
      });
  }

  puedeDecidir(autorizacion: AutorizacionPago): boolean {
    return (
      this.programacion !== null &&
      this.programacion.habilitado &&
      this.programacion.estado === 'EnAutorizacion' &&
      autorizacion.habilitado &&
      autorizacion.decision === 'Pendiente' &&
      this.programacion.programacionPagoId > 0 &&
      autorizacion.autorizacionPagoId > 0 &&
      !this.decidiendoAutorizacion
    );
  }

  seleccionarDecision(
    autorizacion: AutorizacionPago,
    decision: DecisionFinalAutorizacion
  ): void {
    if (!this.puedeDecidir(autorizacion)) {
      return;
    }

    this.autorizacionSeleccionada = autorizacion;
    this.decisionSeleccionada = decision;
    this.comentarioDecision = '';
    this.mensajeErrorDecision = '';
    this.mensajeExitoDecision = '';
  }

  cancelarDecision(): void {
    if (this.decidiendoAutorizacion) {
      return;
    }

    this.autorizacionSeleccionada = null;
    this.decisionSeleccionada = null;
    this.comentarioDecision = '';
    this.mensajeErrorDecision = '';
  }

  confirmarDecision(): void {
    const autorizacion = this.autorizacionSeleccionada;
    const decision = this.decisionSeleccionada;
    const programacion = this.programacion;

    if (
      !autorizacion ||
      !decision ||
      !programacion ||
      !this.puedeDecidir(autorizacion) ||
      this.decidiendoAutorizacion
    ) {
      return;
    }

    const comentario = this.comentarioDecision.trim();

    if (
      (decision === 'Rechazada' || decision === 'Observada') &&
      comentario.length === 0
    ) {
      this.mensajeErrorDecision =
        'El comentario es obligatorio para rechazar u observar una autorización.';
      return;
    }

    if (comentario.length > 500) {
      this.mensajeErrorDecision =
        'El comentario no puede superar los 500 caracteres.';
      return;
    }

    const solicitud: DecidirAutorizacionPagoSolicitud = {
      decision,
      comentario: comentario || null,
      rowVersion: autorizacion.rowVersion ?? null,
    };

    this.decidiendoAutorizacion = true;
    this.mensajeErrorDecision = '';
    this.mensajeExitoDecision = '';

    this.service
      .decidirAutorizacion(
        programacion.programacionPagoId,
        autorizacion.autorizacionPagoId,
        solicitud
      )
      .pipe(
        finalize(() => {
          this.decidiendoAutorizacion = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.mensajeExitoDecision = respuesta.mensaje;
          this.programacion = {
            ...programacion,
            estado: respuesta.estadoProgramacion,
          };
          this.autorizaciones = this.autorizaciones.map(
            autorizacionActual =>
              autorizacionActual.autorizacionPagoId ===
              respuesta.autorizacionPagoId
                ? {
                    ...autorizacionActual,
                    decision: respuesta.decision,
                    fechaDecision: respuesta.fechaDecision,
                    comentario: respuesta.comentario,
                    rowVersion: respuesta.rowVersion,
                    habilitado: false,
                  }
                : autorizacionActual
          );
          this.autorizacionSeleccionada = null;
          this.decisionSeleccionada = null;
          this.comentarioDecision = '';
          this.cargar(programacion.programacionPagoId, true, true);
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 400) {
            this.mensajeErrorDecision = this.obtenerMensajeError(
              error,
              'La decisión de autorización no es válida.'
            );
          } else if (error.status === 403) {
            this.mensajeErrorDecision =
              'El usuario actual no tiene permiso para decidir esta autorización.';
          } else if (error.status === 404) {
            this.mensajeErrorDecision =
              'No se encontró la programación o la autorización solicitada.';
          } else if (error.status === 409) {
            this.mensajeErrorDecision = this.obtenerMensajeError(
              error,
              'La autorización ya fue decidida o la programación cambió de estado.'
            );
            this.cargar(
              programacion.programacionPagoId,
              true,
              true,
              true
            );
          } else if (error.status === 0) {
            this.mensajeErrorDecision =
              'No se pudo conectar con el servidor.';
          } else if (error.status >= 500) {
            this.mensajeErrorDecision =
              'No fue posible registrar la decisión de autorización.';
          } else {
            this.mensajeErrorDecision =
              'No fue posible registrar la decisión de autorización.';
          }

          this.cdr.detectChanges();
        },
      });
  }

  formatearDecision(decision: string): string {
    return decision || 'Pendiente';
  }

  nombreDecision(decision: DecisionFinalAutorizacion): string {
    return decision;
  }

  claseDecision(decision: string): string {
    switch (decision) {
      case 'Aprobada':
        return 'decision decision--autorizada';
      case 'Rechazada':
        return 'decision decision--rechazada';
      case 'Observada':
        return 'decision decision--observada';
      default:
        return 'decision decision--pendiente';
    }
  }

  identificarDetalle(
    _indice: number,
    detalle: ProgramacionPagoCuenta
  ): number {
    return detalle.programacionPagoDetalleId;
  }

  private debeConsultarAutorizaciones(estado: string): boolean {
    return [
      'EnAutorizacion',
      'Autorizada',
      'Rechazada',
      'Ejecutada',
      'Observada',
    ].includes(estado);
  }

  private cargarAutorizaciones(programacionPagoId: number): void {
    this.cargandoAutorizaciones = true;

    this.service
      .obtenerAutorizaciones(programacionPagoId)
      .pipe(
        finalize(() => {
          this.cargandoAutorizaciones = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: autorizaciones => {
          this.autorizaciones = Array.isArray(autorizaciones)
            ? autorizaciones
            : [];
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error al consultar autorizaciones:', error);
          this.mensajeError = this.obtenerMensajeError(
            error,
            'No fue posible cargar las autorizaciones.'
          );
        },
      });
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajePredeterminado: string
  ): string {
    if (
      typeof error.error === 'object' &&
      error.error !== null &&
      'mensaje' in error.error &&
      typeof error.error.mensaje === 'string'
    ) {
      return error.error.mensaje;
    }

    return mensajePredeterminado;
  }
}
