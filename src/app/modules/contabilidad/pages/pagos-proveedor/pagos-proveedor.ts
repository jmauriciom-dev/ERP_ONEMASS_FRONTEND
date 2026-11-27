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
import { ActivatedRoute } from '@angular/router';
import { finalize, skip } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';

import {
  AplicacionPagoRespuestaDto,
  AplicarPagoProveedorDto,
  AsientoContableConsultaDto,
  PagoProveedorDto,
  ProgramacionPagoDetalleRespuestaDto,
} from '../../../../core/models/finanzas';
import { PagosProveedorService } from '../../../../core/services/finanzas/pagos-proveedor.service';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-pagos-proveedor',
  standalone: true,
  imports: [CommonModule, FormsModule, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './pagos-proveedor.html',
  styleUrl: './pagos-proveedor.css',
})
export class PagosProveedor implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pagosService = inject(PagosProveedorService);
  private readonly programacionesService = inject(ProgramacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  pagoIdInput: number | null = null;
  pago: PagoProveedorDto | null = null;
  programacion: ProgramacionPagoDetalleRespuestaDto | null = null;
  asientoAsociado: AsientoContableConsultaDto | null = null;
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

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(skip(1), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.pagoIdInput && this.pagoIdInput > 0) {
          this.pago = null;
          this.programacion = null;
          this.asientoAsociado = null;
          this.resultadoAplicacion = null;
          this.cargarPago(this.pagoIdInput);
        }
      });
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
    this.asientoAsociado = null;
    this.errorConcurrencia = false;

    // Verificar si se pasó una referencia bancaria real por queryParam
    const refParam =
      this.route.snapshot.queryParamMap.get('referenciaBancaria') ||
      this.route.snapshot.queryParamMap.get('referencia');

    // 1. Consultar si ya existe asiento contable para este pago (evidencia contractual de pago aplicado)
    this.pagosService
      .obtenerAsientoContable(id)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: asiento => {
          this.asientoAsociado = asiento;
          if (this.pago) {
            this.pago.estado = 'Aplicado';
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.asientoAsociado = null;
        },
      });

    // Inicializar DTO con valores contractuales reales (sin construir referencias sintéticas REF-...)
    const refInicial = refParam && refParam.trim().length > 0 ? refParam.trim().toUpperCase() : '';
    this.pago = {
      pagoProveedorId: id,
      ordenPagoId: id,
      fechaPago: new Date().toISOString(),
      monedaCodigo: 'PEN',
      importeTotal: 0,
      estado: 'Confirmado',
      referenciaBancaria: refInicial,
      rowVersion: 'AQIDBAUGBwg=',
    };

    // 2. Cargar programación asociada para comprobar cuotas y saldos reales
    this.programacionesService.obtenerPorId(id).subscribe({
      next: prog => {
        this.programacion = prog;
        if (this.pago) {
          this.pago.importeTotal = prog.importeTotal;
          this.pago.monedaCodigo = prog.monedaCodigo;
          if (prog.estado === 'Pagada') {
            this.pago.estado = 'Aplicado';
          }
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.programacion = null;
        this.cdr.detectChanges();
      },
    });
  }

  get referenciaBancariaFormateada(): string {
    const ref = this.pago?.referenciaBancaria;
    if (ref && typeof ref === 'string' && ref.trim().length > 0 && ref.trim() !== 'undefined' && ref.trim() !== 'null') {
      return ref.trim().toUpperCase();
    }
    return 'Referencia no disponible';
  }

  get yaAplicado(): boolean {
    if (this.pago?.estado === 'Aplicado') return true;
    if (this.resultadoAplicacion !== null) return true;
    if (this.asientoAsociado !== null && this.asientoAsociado !== undefined) return true;
    if (this.programacion?.estado === 'Pagada') return true;
    if (
      this.programacion?.detalles &&
      this.programacion.detalles.length > 0 &&
      this.programacion.detalles.every(d => d.cuota && d.cuota.saldoCuota <= 0)
    ) {
      return true;
    }
    return false;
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
