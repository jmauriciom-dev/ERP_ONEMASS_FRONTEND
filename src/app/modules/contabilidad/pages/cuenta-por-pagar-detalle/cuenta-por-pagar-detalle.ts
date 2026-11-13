import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  CuentaPorPagarDetalle as CuentaPorPagarDetalleModel,
  CuotaCuentaPorPagar
} from '../../models/cuenta-por-pagar';
import { CuentaPorPagarService } from '../../services/cuenta-por-pagar.service';

@Component({
  selector: 'app-cuenta-por-pagar-detalle',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cuenta-por-pagar-detalle.html',
  styleUrl: './cuenta-por-pagar-detalle.css',
})
export class CuentaPorPagarDetalle implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(CuentaPorPagarService);
  private readonly cdr = inject(ChangeDetectorRef);

  cuenta: CuentaPorPagarDetalleModel | null = null;
  cargando = false;
  mensajeError = '';
  noEncontrada = false;

  get cuotasOrdenadas(): CuotaCuentaPorPagar[] {
    return [...(this.cuenta?.cuotas ?? [])].sort(
      (a, b) => a.numeroCuota - b.numeroCuota
    );
  }

  get cuotasPendientes(): CuotaCuentaPorPagar[] {
    return this.cuotasOrdenadas.filter(cuota => cuota.saldoCuota > 0);
  }

  get puedeProgramarPago(): boolean {
    return (
      this.cuenta !== null &&
      !this.cuenta.bloqueada &&
      ['Pendiente', 'ParcialmentePagada'].includes(
        this.cuenta.estado
      ) &&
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
        })
      )
      .subscribe({
        next: respuesta => {
          this.cuenta = respuesta;
          this.noEncontrada = !respuesta;
          this.cdr.detectChanges();
        },
        error: error => {
          console.error('Error al consultar cuenta por pagar:', error);
          if (error.status === 404) {
            this.noEncontrada = true;
          } else {
            this.mensajeError =
              error.error?.mensaje ??
              'No fue posible cargar el detalle de la cuenta.';
          }
          this.cdr.detectChanges();
        },
      });
  }

  formatearMovimiento(tipo: string): string {
    return tipo === 'RegistroInicial' ? 'Registro inicial' : tipo;
  }
}
