import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ErrorFinanzasService } from '../../../../core/services/finanzas';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import {
  DiferenciaValidacionDto,
  DiagnosticoLineaDto,
} from '../../../../core/models/finanzas/diagnostico-validacion';
import {
  construirDiferenciasValidacion,
  construirMensajeCierre,
  obtenerDiagnosticoLinea,
  obtenerExplicacionComprobanteValido,
  obtenerExplicacionDocumentosCoincidentes,
  obtenerResumenDiferencias,
} from '../../../../shared/utils/diagnostico-validacion.util';

import {
  CuentaPorPagarResumen,
  GenerarCuentaPorPagarRespuesta,
  ValidacionTresVias as ValidacionTresViasModel,
} from '../../models/validacion-tres-vias';

import { ValidacionTresViasService } from '../../services/validacion-tres-vias.service';

@Component({
  selector: 'app-validacion-tres-vias',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './validacion-tres-vias.html',
  styleUrl: './validacion-tres-vias.css',
})
export class ValidacionTresVias implements OnInit {
  private readonly route = inject(ActivatedRoute);

  private readonly validacionService = inject(ValidacionTresViasService);
  private readonly errorService = inject(ErrorFinanzasService);

  private readonly cdr = inject(ChangeDetectorRef);

  validacion: ValidacionTresViasModel | null = null;

  consultandoCuenta = false;

  cuentaExistente: CuentaPorPagarResumen | null = null;

  cargando = false;
  mensajeError = '';

  generandoCuenta = false;
  mensajeExito = '';
  ejecutandoValidacion = false;
  mensajeExitoValidacion = '';
  mensajeErrorValidacion = '';

  cuentaGenerada: GenerarCuentaPorPagarRespuesta | null = null;

  private comprobanteProveedorId = 0;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'El identificador del comprobante no es válido.';
      return;
    }

    this.comprobanteProveedorId = id;
    this.cargar(id);
  }

  get puedeEjecutarValidacion(): boolean {
    return (
      this.validacion !== null &&
      this.validacion.resultadoCodigo === 'PENDIENTE' &&
      this.comprobanteProveedorId > 0 &&
      !this.ejecutandoValidacion
    );
  }

  get puedeGenerarCuentaPorPagar(): boolean {
    return Boolean(
      this.validacion &&
      this.validacion.resultadoCodigo === 'CONFORME' &&
      !this.cuentaGenerada &&
      !this.consultandoCuenta &&
      !this.generandoCuenta
    );
  }

  get diferencias(): DiferenciaValidacionDto[] {
    return construirDiferenciasValidacion(this.validacion as any);
  }

  get hayDiferenciasMonetarias(): boolean {
    return this.diferencias.some((d) => !d.coincide);
  }

  get mensajeCierre(): string {
    return construirMensajeCierre(this.validacion as any, this.diferencias);
  }

  get explicacionComprobanteValido(): string {
    return obtenerExplicacionComprobanteValido(this.validacion as any);
  }

  get explicacionDocumentosCoincidentes(): string {
    return obtenerExplicacionDocumentosCoincidentes(this.validacion as any);
  }

  get resumenDiferencias(): string {
    return obtenerResumenDiferencias(
      this.diferencias,
      this.validacion?.factura?.monedaCodigo || 'PEN'
    );
  }

  obtenerDiagnosticoLinea(linea: any): DiagnosticoLineaDto {
    return obtenerDiagnosticoLinea(linea);
  }

  generarCuentaPorPagar(): void {
    if (
      !this.validacion ||
      this.validacion.resultadoCodigo !== 'CONFORME' ||
      this.generandoCuenta
    ) {
      return;
    }

    const validacionActual = this.validacion;

    const factura = `${validacionActual.factura.serie}-` + `${validacionActual.factura.numero}`;

    const moneda = validacionActual.factura.monedaCodigo;

    const importe = validacionActual.factura.importeTotal.toFixed(2);

    const confirmado = window.confirm(
      `¿Deseas aprobar la factura ${factura} ` +
        `y generar una cuenta por pagar por ` +
        `${moneda} ${importe}?`,
    );

    if (!confirmado) {
      return;
    }

    this.generandoCuenta = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.validacionService
      .generarCuentaPorPagar(validacionActual.comprobanteProveedorId)
      .pipe(
        finalize(() => {
          this.generandoCuenta = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (respuesta) => {
          this.cuentaGenerada = respuesta;

          this.mensajeExito = `${respuesta.mensaje} ` + `Código: ${respuesta.codigo}.`;

          this.cdr.detectChanges();
        },

        error: (error) => {
          /*
           * 409 significa que el backend evitó crear
           * una obligación duplicada.
           */
          if (error.status === 409) {
            const respuesta =
              typeof error.error === 'string' ? JSON.parse(error.error) : error.error;

            this.cuentaGenerada = {
              tipo: 'EXISTENTE',

              mensaje: respuesta?.mensaje ?? 'El comprobante ya tiene una cuenta por pagar.',

              cuentaPorPagarId: respuesta?.cuentaPorPagarId ?? 0,

              codigo: respuesta?.codigo ?? 'Código no disponible',

              comprobanteProveedorId: validacionActual.comprobanteProveedorId,

              proveedorId: validacionActual.factura.proveedorId,

              monedaCodigo: validacionActual.factura.monedaCodigo,

              importeOriginal: validacionActual.factura.importeTotal,

              saldoPendiente: validacionActual.factura.importeTotal,

              cantidadCuotas: 1,
              estado: 'Pendiente',
            };

            this.mensajeError = '';

            this.mensajeExito =
              `La cuenta por pagar ya existe. ` + `Código: ${this.cuentaGenerada.codigo}.`;

            this.cdr.detectChanges();
            return;
          }

          if (error.status === 404) {
            this.mensajeError =
              'El endpoint para generar la cuenta por pagar ' + 'no está disponible en el backend.';
          } else if (error.status === 0) {
            this.mensajeError = 'No fue posible contactar al backend.';
          } else if (error.name === 'TimeoutError') {
            this.mensajeError = 'El backend tardó demasiado en responder.';
          } else {
            this.mensajeError =
              error.error?.detalle ??
              error.error?.mensaje ??
              `No fue posible generar la cuenta por pagar ` +
                `(HTTP ${error.status || 'desconocido'}).`;
          }

          this.cdr.detectChanges();
        },
      });
  }

  cargar(id: number, conservarError = false): void {
    this.cargando = true;
    if (!conservarError) {
      this.mensajeError = '';
    }

    this.validacionService
      .obtener(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (respuesta) => {
          this.validacion = respuesta;

          this.consultarCuentaPorPagar(respuesta.comprobanteProveedorId);

          this.cdr.detectChanges();
        },

        error: (error: HttpErrorResponse) => {
          if (error.status === 0) {
            this.mensajeError =
              'No se pudo conectar con el servidor.';
          } else {
            this.mensajeError = this.obtenerMensajeError(
              error,
              'No fue posible cargar la validación.'
            );
          }

          this.cdr.detectChanges();
        },
      });
  }

  ejecutarValidacion(): void {
    if (!this.puedeEjecutarValidacion) {
      return;
    }

    this.ejecutandoValidacion = true;
    this.mensajeExitoValidacion = '';
    this.mensajeErrorValidacion = '';
    this.mensajeError = '';

    this.validacionService
      .ejecutar(this.comprobanteProveedorId)
      .pipe(
        finalize(() => {
          this.ejecutandoValidacion = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.validacion = respuesta;
          this.mensajeExitoValidacion =
            'La validación de tres vías se ejecutó correctamente.';
          this.consultarCuentaPorPagar(respuesta.comprobanteProveedorId);
          this.cdr.detectChanges();
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 400) {
            this.mensajeErrorValidacion = this.obtenerMensajeError(
              error,
              'La solicitud de validación no es válida.'
            );
          } else if (error.status === 404) {
            this.mensajeErrorValidacion =
              'No se encontró el comprobante o su expediente de validación.';
          } else if (error.status === 409) {
            this.mensajeExitoValidacion =
              'La validación ya fue ejecutada previamente para este comprobante.';
            this.cargar(this.comprobanteProveedorId, true);
          } else if (
            error.status === 400 &&
            String(error.error?.mensaje ?? '').toLowerCase().includes('ya fue validado')
          ) {
            this.mensajeExitoValidacion =
              error.error?.mensaje || 'El comprobante ya fue validado previamente.';
            this.cargar(this.comprobanteProveedorId, true);
          } else if (error.status === 0) {
            this.mensajeErrorValidacion =
              'No se pudo conectar con el servidor.';
          } else if (error.status >= 500) {
            this.mensajeErrorValidacion =
              'No fue posible ejecutar la validación de tres vías.';
          } else {
            this.mensajeErrorValidacion =
              'No fue posible ejecutar la validación de tres vías.';
          }

          this.cdr.detectChanges();
        },
      });
  }
  consultarCuentaPorPagar(comprobanteProveedorId: number): void {
    this.consultandoCuenta = true;

    this.validacionService
      .obtenerCuentaPorPagar(comprobanteProveedorId)
      .pipe(
        finalize(() => {
          this.consultandoCuenta = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (respuesta) => {
          this.cuentaExistente = respuesta.existe ? respuesta.cuenta : null;

          /*
           * Si existe una cuenta, se prepara también
           * cuentaGenerada para reutilizar la tarjeta.
           */
          if (respuesta.cuenta) {
            this.cuentaGenerada = {
              tipo: 'EXISTENTE',
              mensaje: 'El comprobante ya tiene una cuenta por pagar.',
              cuentaPorPagarId: respuesta.cuenta.cuentaPorPagarId,
              codigo: respuesta.cuenta.codigo,
              comprobanteProveedorId: respuesta.cuenta.comprobanteProveedorId,
              proveedorId: respuesta.cuenta.proveedorId,
              monedaCodigo: respuesta.cuenta.monedaCodigo,
              importeOriginal: respuesta.cuenta.importeOriginal,
              saldoPendiente: respuesta.cuenta.saldoPendiente,
              fechaRegistro: respuesta.cuenta.fechaRegistro,
              fechaVencimiento: respuesta.cuenta.fechaVencimiento,
              cantidadCuotas: respuesta.cuenta.cantidadCuotas,
              estado: respuesta.cuenta.estado,
            };
          }

          this.cdr.detectChanges();
        },
        error: () => {
          /*
           * La consulta de la cuenta no debe impedir
           * ver la validación.
           */
          this.cuentaExistente = null;
          this.cdr.detectChanges();
        },
      });
  }
  formatearResultado(resultado: string): string {
    switch (resultado) {
      case 'CONFORME':
        return 'Conforme';

      case 'OBSERVADO':
        return 'Observado';

      case 'RECHAZADO':
        return 'Rechazado';

      case 'PENDIENTE':
        return 'Pendiente';

      default:
        return resultado;
    }
  }

  claseResultado(resultado: string): string {
    switch (resultado) {
      case 'CONFORME':
        return 'resultado-conforme';

      case 'OBSERVADO':
        return 'resultado-observado';

      case 'RECHAZADO':
        return 'resultado-rechazado';

      default:
        return 'resultado-pendiente';
    }
  }

  claseCoincidencia(coincide: boolean): string {
    return coincide ? 'coincide' : 'no-coincide';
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
