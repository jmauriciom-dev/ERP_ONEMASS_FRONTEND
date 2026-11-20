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
  CuentaPorPagarDetalleDto,
  CuotaCuentaPorPagarDto,
} from '../../../../core/models/finanzas/cuenta-por-pagar';
import { CuentasPorPagarService } from '../../../../core/services/finanzas/cuentas-por-pagar.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-cuenta-por-pagar-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './cuenta-por-pagar-detalle.html',
  styleUrl: './cuenta-por-pagar-detalle.css',
})
export class CuentaPorPagarDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(CuentasPorPagarService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  cuenta: CuentaPorPagarDetalleDto | null = null;
  cargando = false;
  mensajeError = '';
  noEncontrada = false;

  get cuotasOrdenadas(): CuotaCuentaPorPagarDto[] {
    return [...(this.cuenta?.cuotas ?? [])].sort(
      (a, b) => a.numeroCuota - b.numeroCuota,
    );
  }

  get cuotasPendientes(): CuotaCuentaPorPagarDto[] {
    return this.cuotasOrdenadas.filter(cuota => cuota.saldoCuota > 0);
  }

  get puedeProgramarPago(): boolean {
    return (
      this.cuenta !== null &&
      !this.cuenta.bloqueada &&
      ['Pendiente', 'ParcialmentePagada'].includes(this.cuenta.estado) &&
      this.cuotasPendientes.length > 0
    );
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'El identificador de la cuenta no es válido.';
      return;
    }

    this.cargar(id);
  }

  cargar(id: number): void {
    this.cargando = true;
    this.mensajeError = '';
    this.noEncontrada = false;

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
          this.cuenta = respuesta;
          this.noEncontrada = !respuesta;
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

  formatearMovimiento(tipo: string): string {
    return tipo === 'RegistroInicial' ? 'Registro inicial' : tipo;
  }
}
