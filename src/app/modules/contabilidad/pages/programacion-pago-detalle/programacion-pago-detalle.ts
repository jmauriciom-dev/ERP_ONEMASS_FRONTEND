import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import {
  AutorizacionPago,
  ProgramacionPagoCuenta,
  ProgramacionPagoDetalle as ProgramacionPagoDetalleModel
} from '../../models/programacion-pago';
import { ProgramacionPagoService } from '../../services/programacion-pago.service';

@Component({
  selector: 'app-programacion-pago-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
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
            (forzarAutorizaciones || this.debeConsultarAutorizaciones(respuesta.estado))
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

  formatearDecision(decision: string): string {
    return decision || 'Pendiente';
  }

  claseDecision(decision: string): string {
    switch (decision) {
      case 'Autorizada':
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
    return ['EnAutorizacion', 'Autorizada', 'Rechazada', 'Ejecutada'].includes(
      estado
    );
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
