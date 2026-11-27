import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  OnInit,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';
import { finalize } from 'rxjs';

import {
  CuentaPorPagarDetalleDto,
  CuotaCuentaPorPagarDto,
} from '../../../../core/models/finanzas/cuenta-por-pagar';
import {
  CrearProgramacionPagoDto,
} from '../../../../core/models/finanzas/programacion-pago';
import { CuentasPorPagarService } from '../../../../core/services/finanzas/cuentas-por-pagar.service';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { ContextoSucursalFinanzasService } from '../../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';

@Component({
  selector: 'app-programar-pago',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './programar-pago.html',
  styleUrl: './programar-pago.css',
})
export class ProgramarPago implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly cuentaService = inject(CuentasPorPagarService);
  private readonly programacionService = inject(ProgramacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly branchService = inject(ContextoSucursalFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  cuenta: CuentaPorPagarDetalleDto | null = null;
  cuota: CuotaCuentaPorPagarDto | null = null;
  cargando = false;
  guardando = false;
  mensajeError = '';
  mensajeExito = '';

  form: FormGroup = this.fb.group({
    fechaProgramacion: [this.formatearFechaLocal(new Date()), [Validators.required]],
    fechaPropuestaPago: ['', [Validators.required]],
    monedaCodigo: ['PEN', [Validators.required]],
    importeProgramado: [0, [Validators.required, Validators.min(0.01)]],
    prioridad: [1, [Validators.required, Validators.min(1)]],
    descuentoProntoPago: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.branchService.registrarProtectorCambios?.(
      () => this.form.dirty && !this.guardando,
      this.destroyRef,
    );

    const cuentaId = Number(
      this.route.snapshot.paramMap.get('cuentaPorPagarId'),
    );
    const cuotaId = Number(
      this.route.snapshot.queryParamMap.get('cuotaId'),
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
        }),
      )
      .subscribe({
        next: cuenta => {
          this.cuenta = cuenta;
          this.cuota =
            cuenta.cuotas.find(
              cuota => cuota.cuotaCuentaPorPagarId === cuotaId,
            ) ?? null;

          if (!this.cuota) {
            this.mensajeError =
              'La cuota indicada no pertenece a esta cuenta por pagar.';
            return;
          }

          if (this.cuenta.bloqueada) {
            this.mensajeError = 'La cuenta por pagar se encuentra bloqueada y no admite programación.';
            return;
          }

          if (this.cuota.saldoCuota <= 0) {
            this.mensajeError = 'La cuota seleccionada ya no tiene saldo pendiente por pagar.';
            return;
          }

          this.form.patchValue({
            fechaProgramacion: this.formatearFechaLocal(new Date()),
            fechaPropuestaPago: this.formatearFecha(this.cuota.fechaVencimiento),
            monedaCodigo: this.cuenta.monedaCodigo,
            importeProgramado: this.cuota.saldoCuota,
            prioridad: 1,
            descuentoProntoPago: 0,
          });
          this.cdr.detectChanges();
        },
        error: error => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
          this.cdr.detectChanges();
        },
      });
  }

  confirmar(): void {
    if (this.form.invalid || this.guardando || !this.cuenta || !this.cuota) {
      this.form.markAllAsTouched();
      return;
    }

    const formVal = this.form.getRawValue();

    // Regla de sucursal única
    const sucursales = [this.branchService.sucursalActivaId() ?? 1];
    const valSuc = this.branchService.validarProgramacionSucursalUnica(sucursales);
    if (!valSuc.valida) {
      this.mensajeError = valSuc.error ?? 'Todas las cuotas deben pertenecer a una única sucursal operable.';
      return;
    }

    const solicitud: CrearProgramacionPagoDto = {
      fechaProgramacion: formVal.fechaProgramacion,
      fechaPropuestaPago: formVal.fechaPropuestaPago,
      monedaCodigo: this.cuenta.monedaCodigo,
      detalles: [
        {
          cuotaCuentaPorPagarId: this.cuota.cuotaCuentaPorPagarId,
          importeProgramado: Number(formVal.importeProgramado),
          prioridad: Number(formVal.prioridad) || 1,
          descuentoProntoPago: Number(formVal.descuentoProntoPago) || 0,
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
        }),
      )
      .subscribe({
        next: respuesta => {
          this.mensajeExito =
            `La programación de pago ${respuesta.codigo} se creó exitosamente.`;
          this.cdr.detectChanges();
          void this.router.navigate([
            '/contabilidad/cuentas-por-pagar/programaciones',
            respuesta.programacionPagoId,
          ]);
        },
        error: error => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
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
    return fecha ? fecha.substring(0, 10) : '';
  }
}
