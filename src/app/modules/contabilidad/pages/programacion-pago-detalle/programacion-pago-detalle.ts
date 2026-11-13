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

  cargar(id: number): void {
    this.cargando = true;
    this.mensajeError = '';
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
          this.cdr.detectChanges();
        },
        error: error => {
          console.error(
            'Error al consultar programación de pago:',
            error
          );
          if (error.status === 404) {
            this.noEncontrada = true;
          } else {
            this.mensajeError =
              error.error?.mensaje ??
              'No fue posible cargar el detalle de la programación.';
          }
          this.cdr.detectChanges();
        },
      });
  }

  identificarDetalle(
    _indice: number,
    detalle: ProgramacionPagoCuenta
  ): number {
    return detalle.programacionPagoDetalleId;
  }
}
