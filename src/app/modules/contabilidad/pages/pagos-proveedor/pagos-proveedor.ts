import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';

import {
  AplicacionPagoRespuestaDto,
  AplicarPagoProveedorDto,
  PagoProveedorDto,
  ProgramacionPagoDetalleRespuestaDto,
} from '../../../../core/models/finanzas';
import { PagosProveedorService } from '../../../../core/services/finanzas/pagos-proveedor.service';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';

@Component({
  selector: 'app-pagos-proveedor',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective],
  templateUrl: './pagos-proveedor.html',
  styleUrl: './pagos-proveedor.css',
})
export class PagosProveedor implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pagosService = inject(PagosProveedorService);
  private readonly programacionesService = inject(ProgramacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  pagoIdInput: number | null = null;
  pago: PagoProveedorDto | null = null;
  programacion: ProgramacionPagoDetalleRespuestaDto | null = null;
  resultadoAplicacion: AplicacionPagoRespuestaDto | null = null;

  cargando = false;
  aplicando = false;
  mensajeError = '';
  mensajeExito = '';
  errorConcurrencia = false;

  ngOnInit(): void {
    const idParam = this.route.snapshot.queryParamMap.get('pagoProveedorId');
    if (idParam && Number(idParam) > 0) {
      this.pagoIdInput = Number(idParam);
      this.cargarPago(this.pagoIdInput);
    }
  }

  consultar(): void {
    if (this.pagoIdInput && this.pagoIdInput > 0) {
      this.cargarPago(this.pagoIdInput);
    }
  }

  cargarPago(id: number): void {
    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.resultadoAplicacion = null;
    this.errorConcurrencia = false;

    // Obtener detalles del pago
    // Si no hay endpoint GET /api/pagos-proveedor/{id} explícito en el contrato básico,
    // simulamos la estructura a partir de la ejecución o de la programación
    this.pagosService
      .obtenerAsientoContable(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: () => {
          // El pago existe y puede tener asiento
        },
        error: () => {
          // Normal si no hay asiento
        },
      });

    // En el contrato se define DTO de PagoProveedor
    // Configuramos los datos base si no existía el GET individual:
    this.pago = {
      pagoProveedorId: id,
      ordenPagoId: id,
      fechaPago: new Date().toISOString(),
      monedaCodigo: 'PEN',
      importeTotal: 0,
      estado: 'Confirmado',
      referenciaBancaria: `REF-${id}`,
      rowVersion: 'AQIDBAUGBwg=',
    };

    // Intentamos cargar la programación asociada para mostrar saldos y cuotas
    this.programacionesService.obtenerPorId(id).subscribe({
      next: prog => {
        this.programacion = prog;
        if (this.pago) {
          this.pago.importeTotal = prog.importeTotal;
          this.pago.monedaCodigo = prog.monedaCodigo;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.programacion = null;
        this.cdr.detectChanges();
      },
    });
  }

  get yaAplicado(): boolean {
    return this.pago?.estado === 'Aplicado' || this.resultadoAplicacion !== null;
  }

  get saldoAnterior(): number {
    return this.programacion?.importeTotal || this.pago?.importeTotal || 0;
  }

  get saldoPosteriorEsperado(): number {
    const saldo = this.saldoAnterior - (this.pago?.importeTotal || 0);
    return saldo < 0 ? 0 : saldo;
  }

  aplicarPago(): void {
    if (!this.pago || this.yaAplicado || this.aplicando) {
      return;
    }

    const dto: AplicarPagoProveedorDto = {
      rowVersionPagoProveedor: this.pago.rowVersion,
      rowVersionProgramacionPago: this.programacion?.rowVersion || this.pago.rowVersion,
    };

    this.aplicando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.errorConcurrencia = false;

    this.pagosService
      .aplicar(this.pago.pagoProveedorId, dto)
      .pipe(
        finalize(() => {
          this.aplicando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: resp => {
          this.resultadoAplicacion = resp;
          if (this.pago) {
            this.pago.estado = resp.estadoPago;
            this.pago.rowVersion = resp.rowVersionPagoProveedor;
          }
          this.mensajeExito =
            resp.mensaje ||
            `Pago #${resp.pagoProveedorId} aplicado con éxito. Las cuentas por pagar asociadas han actualizado su saldo y estado.`;
          this.cdr.detectChanges();
        },
        error: err => {
          if (err.status === 409) {
            this.errorConcurrencia = true;
            this.mensajeError =
              'El RowVersion del pago o de la programación está desactualizado. Recargue los datos.';
          } else {
            this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          }
          this.cdr.detectChanges();
        },
      });
  }

  recargar(): void {
    if (this.pago) {
      this.cargarPago(this.pago.pagoProveedorId);
    }
  }
}
