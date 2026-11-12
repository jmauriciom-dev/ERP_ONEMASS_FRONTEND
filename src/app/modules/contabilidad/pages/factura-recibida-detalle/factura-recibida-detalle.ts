import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import {
  FacturaRecibidaDetalle as FacturaRecibidaDetalleModel
} from '../../models/factura-recibida';

import {
  FacturaRecibidaService
} from '../../services/factura-recibida.service';

@Component({
  selector: 'app-factura-recibida-detalle',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './factura-recibida-detalle.html',
  styleUrl: './factura-recibida-detalle.css',
})
export class FacturaRecibidaDetalle implements OnInit {
  private readonly route =
    inject(ActivatedRoute);

  private readonly router =
    inject(Router);

  private readonly facturaService =
    inject(FacturaRecibidaService);

  private readonly cdr =
    inject(ChangeDetectorRef);

  factura: FacturaRecibidaDetalleModel | null = null;

  cargando = false;
  confirmandoAsociacion = false;
  mensajeExito = '';
  mensajeError = '';

  private documentoProveedorRecibidoId = 0;

  private readonly estadosConfirmables = new Set([
    'PendienteAsociacion',
  ]);

  ngOnInit(): void {
    const idTexto =
      this.route.snapshot.paramMap.get('id');

    const id = Number(idTexto);

    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError =
        'El identificador de la factura no es válido.';
      return;
    }

    this.documentoProveedorRecibidoId = id;
    this.cargar(id);
  }

  get puedeConfirmarAsociacion(): boolean {
    return (
      this.factura !== null &&
      this.estadosConfirmables.has(this.factura.estadoProcesamiento) &&
      this.factura.documentoProveedorRecibidoId > 0 &&
      !this.confirmandoAsociacion
    );
  }

  cargar(id: number, alCargar?: () => void): void {
    this.cargando = true;
    this.mensajeError = '';

    this.facturaService
      .obtenerPorId(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.factura = respuesta;
          alCargar?.();
          this.cdr.detectChanges();
        },
        error: (error: HttpErrorResponse) => {
          console.error(
            'Error al consultar la factura:',
            error
          );

          this.mensajeError = this.obtenerMensajeError(
            error,
            'No fue posible cargar la factura recibida.'
          );

          this.cdr.detectChanges();
        },
      });
  }

  confirmarAsociacion(): void {
    if (
      !this.factura ||
      !this.puedeConfirmarAsociacion ||
      this.documentoProveedorRecibidoId <= 0
    ) {
      return;
    }

    this.confirmandoAsociacion = true;
    this.mensajeExito = '';
    this.mensajeError = '';

    this.facturaService
      .confirmarAsociacion(this.documentoProveedorRecibidoId)
      .pipe(
        finalize(() => {
          this.confirmandoAsociacion = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.mensajeExito = respuesta.mensaje;
          this.cargar(this.documentoProveedorRecibidoId, () => {
            void this.router.navigate([
              '/contabilidad/cuentas-por-pagar/validaciones',
              respuesta.comprobanteProveedorId,
            ]);
          });
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 400) {
            this.mensajeError = this.obtenerMensajeError(
              error,
              'La solicitud de confirmación no es válida.'
            );
          } else if (error.status === 404) {
            this.mensajeError = 'No se encontró la factura recibida.';
          } else if (error.status === 409) {
            this.mensajeError =
              'La factura ya fue confirmada o existe un comprobante asociado.';
            this.cargar(this.documentoProveedorRecibidoId);
          } else if (error.status === 0) {
            this.mensajeError = 'No se pudo conectar con el servidor.';
          } else if (error.status >= 500) {
            this.mensajeError =
              'No fue posible confirmar la factura. Intenta nuevamente o revisa el estado del servidor.';
          } else {
            this.mensajeError =
              'No fue posible confirmar la factura recibida.';
          }

          this.cdr.detectChanges();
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

    if (
      typeof error.error === 'object' &&
      error.error !== null &&
      'detalle' in error.error &&
      typeof error.error.detalle === 'string'
    ) {
      return error.error.detalle;
    }

    return mensajePredeterminado;
  }
}
