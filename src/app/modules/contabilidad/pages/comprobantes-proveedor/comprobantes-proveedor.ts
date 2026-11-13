import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { finalize } from 'rxjs';
import {
  RouterLink
} from '@angular/router';

import {
  FacturaRecibidaLista
} from '../../models/factura-recibida';

import {
  FacturaRecibidaService
} from '../../services/factura-recibida.service';

@Component({
  selector: 'app-comprobantes-proveedor',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink
  ],
  templateUrl: './comprobantes-proveedor.html',
  styleUrl: './comprobantes-proveedor.css',
})
export class ComprobantesProveedor implements OnInit {
  private readonly facturaService =
    inject(FacturaRecibidaService);



  private readonly cdr =
    inject(ChangeDetectorRef);

  facturas: FacturaRecibidaLista[] = [];

  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    if (this.cargando) {
      return;
    }

    this.cargando = true;
    this.mensajeError = '';

    this.facturaService
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          console.log(
            'Respuesta de facturas:',
            respuesta
          );

          this.facturas =
            Array.isArray(respuesta)
              ? respuesta
              : [];

          this.cdr.detectChanges();
        },
        error: error => {
          console.error(
            'Error al listar facturas:',
            error
          );

          if (error.name === 'TimeoutError') {
            this.mensajeError =
              'El backend tardó demasiado en responder. ' +
              'Presiona Actualizar para intentarlo nuevamente.';
          } else {
            this.mensajeError =
              error.error?.mensaje ??
              'No fue posible cargar las facturas recibidas.';
          }

          this.cdr.detectChanges();
        },
      });
  }

  

  formatearEstado(estado: string): string {
    switch (estado) {
      case 'PendienteAsociacion':
        return 'Pendiente de asociación';

      case 'ProveedorNoIdentificado':
        return 'Proveedor no identificado';

      case 'XmlInvalido':
        return 'XML inválido';

      case 'ErrorProcesamiento':
        return 'Error de procesamiento';

      case 'Procesado':
        return 'Procesado';

      case 'Recibido':
        return 'Recibido';

      default:
        return estado;
    }
  }

  claseEstado(estado: string): string {
    switch (estado) {
      case 'PendienteAsociacion':
        return 'estado-pendiente';

      case 'Procesado':
        return 'estado-procesado';

      case 'ProveedorNoIdentificado':
      case 'XmlInvalido':
      case 'ErrorProcesamiento':
        return 'estado-error';

      default:
        return 'estado-recibido';
    }
  }

  identificarFactura(
    _indice: number,
    factura: FacturaRecibidaLista
  ): number {
    return factura.documentoProveedorRecibidoId;
  }
}
