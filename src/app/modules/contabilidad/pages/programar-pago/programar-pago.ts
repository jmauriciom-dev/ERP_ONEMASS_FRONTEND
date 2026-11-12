import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import {
  CuentaPorPagarDetalle,
  CuotaCuentaPorPagar
} from '../../models/cuenta-por-pagar';
import {
  CrearProgramacionPagoSolicitud
} from '../../models/programacion-pago';
import { CuentaPorPagarService } from '../../services/cuenta-por-pagar.service';
import { ProgramacionPagoService } from '../../services/programacion-pago.service';

@Component({
  selector: 'app-programar-pago',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './programar-pago.html',
  styleUrl: './programar-pago.css',
})
export class ProgramarPago implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cuentaService = inject(CuentaPorPagarService);
  private readonly programacionService = inject(ProgramacionPagoService);
  private readonly cdr = inject(ChangeDetectorRef);

  cuenta: CuentaPorPagarDetalle | null = null;
  cuota: CuotaCuentaPorPagar | null = null;
  fechaProgramacion = '';
  fechaPropuestaPago = '';
  importeProgramado = 0;
  prioridad = 1;
  descuentoProntoPago = 0;
  cargando = false;
  guardando = false;
  mensajeError = '';
  mensajeExito = '';

  ngOnInit(): void {
    const cuentaId = Number(
      this.route.snapshot.paramMap.get('cuentaPorPagarId')
    );
    const cuotaId = Number(
      this.route.snapshot.queryParamMap.get('cuotaId')
    );

    if (
      !Number.isInteger(cuentaId) ||
      cuentaId <= 0 ||
      !Number.isInteger(cuotaId) ||
      cuotaId <= 0
    ) {
      this.mensajeError =
        'Los identificadores de la cuenta y cuota no son válidos.';
      return;
    }

    this.cargar(cuentaId, cuotaId);
  }

  cargar(cuentaId: number, cuotaId: number): void {
    this.cargando = true;
    this.mensajeError = '';

    this.cuentaService
      .obtenerPorId(cuentaId)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: cuenta => {
          this.cuenta = cuenta;
          this.cuota =
            cuenta.cuotas.find(
              cuota => cuota.cuotaCuentaPorPagarId === cuotaId
            ) ?? null;

          if (!this.cuota) {
            this.mensajeError =
              'La cuota indicada no pertenece a esta cuenta.';
            return;
          }

          this.fechaProgramacion = this.formatearFechaLocal(new Date());
          this.fechaPropuestaPago = this.formatearFecha(
            this.cuota.fechaVencimiento
          );
          this.importeProgramado = this.cuota.saldoCuota;
          this.cdr.detectChanges();
        },
        error: error => {
          console.error(
            'Error al cargar cuenta para programar pago:',
            error
          );
          this.mensajeError =
            error.error?.mensaje ??
            'No fue posible cargar la cuenta por pagar.';
          this.cdr.detectChanges();
        },
      });
  }

  confirmar(): void {
    if (
      this.guardando ||
      !this.cuenta ||
      !this.cuota ||
      this.importeProgramado <= 0
    ) {
      return;
    }

    const solicitud: CrearProgramacionPagoSolicitud = {
      fechaProgramacion: this.fechaProgramacion,
      fechaPropuestaPago: this.fechaPropuestaPago,
      monedaCodigo: this.cuenta.monedaCodigo,
      detalles: [
        {
          cuotaCuentaPorPagarId:
            this.cuota.cuotaCuentaPorPagarId,
          importeProgramado: this.importeProgramado,
          prioridad: this.prioridad,
          descuentoProntoPago: this.descuentoProntoPago,
        },
      ],
    };

    this.guardando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.programacionService
      .crear(solicitud)
      .pipe(
        finalize(() => {
          this.guardando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.mensajeExito =
            'La programación de pago se creó correctamente.';
          this.cdr.detectChanges();
          void this.router.navigate([
            '/contabilidad/cuentas-por-pagar/programaciones',
            respuesta.programacionPagoId,
          ]);
        },
        error: (error: HttpErrorResponse) => {
          console.error(
            'Error al crear programación de pago:',
            error
          );
          this.mensajeError =
            error.status === 409
              ? 'La cuota ya tiene una programación activa'
              : error.error?.mensaje ??
                'No fue posible crear la programación de pago.';
          this.cdr.detectChanges();
        },
      });
  }

  private formatearFechaLocal(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  }

  private formatearFecha(fecha: string): string {
    return fecha.substring(0, 10);
  }
}
