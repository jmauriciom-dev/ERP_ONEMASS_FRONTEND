import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import {
  ActivatedRoute,
  RouterLink
} from '@angular/router';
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

  private readonly facturaService =
    inject(FacturaRecibidaService);

  private readonly cdr =
    inject(ChangeDetectorRef);

  factura: FacturaRecibidaDetalleModel | null = null;

  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    const idTexto =
      this.route.snapshot.paramMap.get('id');

    const id = Number(idTexto);

    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError =
        'El identificador de la factura no es válido.';
      return;
    }

    this.cargar(id);
  }

  cargar(id: number): void {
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
          this.cdr.detectChanges();
        },
        error: error => {
          console.error(
            'Error al consultar la factura:',
            error
          );

          this.mensajeError =
            error.error?.mensaje ??
            'No fue posible cargar la factura recibida.';

          this.cdr.detectChanges();
        },
      });
  }
}
