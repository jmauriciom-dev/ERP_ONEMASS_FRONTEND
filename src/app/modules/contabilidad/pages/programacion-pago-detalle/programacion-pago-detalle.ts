import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  AutorizacionPagoDto,
  ProgramacionPagoCuentaDto,
  ProgramacionPagoDetalleRespuestaDto,
} from '../../../../core/models/finanzas';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerNombreAutorizador } from '../../../../shared/utils/autorizador.util';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-programacion-pago-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './programacion-pago-detalle.html',
  styleUrl: './programacion-pago-detalle.css',
})
export class ProgramacionPagoDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(ProgramacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  programacion: ProgramacionPagoDetalleRespuestaDto | null = null;
  autorizaciones: AutorizacionPagoDto[] = [];
  cargando = false;
  cargandoAutorizaciones = false;
  enviandoAutorizacion = false;
  mensajeExito = '';
  mensajeError = '';
  noEncontrada = false;
  concurrenciaError = false;

  readonly obtenerNombreAutorizador = obtenerNombreAutorizador;
  readonly claseBadge = obtenerClaseBadgeEstado;

  get puedeEnviarAutorizacion(): boolean {
    return (
      this.programacion !== null &&
      ['Borrador', 'Generada', 'Observada'].includes(this.programacion.estado) &&
      !this.enviandoAutorizacion
    );
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'El identificador de la programación no es válido.';
      return;
    }

    this.cargar(id);
  }

  cargar(id: number): void {
    this.cargando = true;
    this.mensajeError = '';
    this.noEncontrada = false;
    this.concurrenciaError = false;

    this.service
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: respuesta => {
          this.programacion = respuesta;
          this.noEncontrada = !respuesta;
          if (respuesta) {
            this.cargarAutorizaciones(respuesta.programacionPagoId);
          }
          this.cdr.detectChanges();
        },
        error: error => {
          if (error.status === 404) {
            this.noEncontrada = true;
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
          }
          this.cdr.detectChanges();
        },
      });
  }

  cargarAutorizaciones(programacionId: number): void {
    this.cargandoAutorizaciones = true;
    this.service
      .obtenerAutorizaciones(programacionId)
      .pipe(
        finalize(() => {
          this.cargandoAutorizaciones = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: lista => {
          this.autorizaciones = Array.isArray(lista) ? lista : [];
          this.cdr.detectChanges();
        },
        error: () => {
          // Si no tiene autorizaciones o 404/403, dejamos lista vacía
          this.autorizaciones = [];
          this.cdr.detectChanges();
        },
      });
  }

  enviarAutorizacion(): void {
    if (!this.programacion || !this.puedeEnviarAutorizacion || this.enviandoAutorizacion) {
      return;
    }

    const programacionPagoId = this.programacion.programacionPagoId;
    this.enviandoAutorizacion = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.concurrenciaError = false;

    this.service
      .enviarAutorizacion(programacionPagoId)
      .pipe(
        finalize(() => {
          this.enviandoAutorizacion = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: resp => {
          this.mensajeExito = resp.mensaje || 'La programación fue enviada a autorización correctamente.';
          this.cargar(programacionPagoId);
        },
        error: error => {
          if (error.status === 409) {
            this.concurrenciaError = true;
          }
          this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
          this.cdr.detectChanges();
        },
      });
  }

  recargar(): void {
    if (this.programacion) {
      this.cargar(this.programacion.programacionPagoId);
    }
  }

  identificarDetalle(_index: number, item: ProgramacionPagoCuentaDto): number {
    return item.programacionPagoDetalleId;
  }

  identificarAutorizacion(_index: number, item: AutorizacionPagoDto): number {
    return item.autorizacionPagoId;
  }
}
