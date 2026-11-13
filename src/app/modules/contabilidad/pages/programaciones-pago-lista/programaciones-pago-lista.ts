import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ProgramacionPagoLista } from '../../models/programacion-pago';
import { ProgramacionPagoService } from '../../services/programacion-pago.service';

@Component({
  selector: 'app-programaciones-pago-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './programaciones-pago-lista.html',
  styleUrl: './programaciones-pago-lista.css',
})
export class ProgramacionesPagoLista implements OnInit {
  private readonly service = inject(ProgramacionPagoService);
  private readonly cdr = inject(ChangeDetectorRef);

  programaciones: ProgramacionPagoLista[] = [];
  textoFiltro = '';
  estadoFiltro = '';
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

    this.service
      .listar()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: respuesta => {
          this.programaciones = Array.isArray(respuesta)
            ? respuesta
            : [];
          this.cdr.detectChanges();
        },
        error: error => {
          console.error(
            'Error al listar programaciones de pago:',
            error
          );
          this.mensajeError =
            error.error?.mensaje ??
            'No fue posible cargar las programaciones de pago.';
          this.cdr.detectChanges();
        },
      });
  }

  get estados(): string[] {
    return [
      ...new Set(
        this.programaciones.map(programacion => programacion.estado)
      ),
    ];
  }

  get programacionesFiltradas(): ProgramacionPagoLista[] {
    const texto = this.textoFiltro.trim().toLowerCase();

    return this.programaciones.filter(programacion => {
      const coincideTexto =
        !texto ||
        programacion.codigo.toLowerCase().includes(texto) ||
        programacion.monedaCodigo.toLowerCase().includes(texto);
      const coincideEstado =
        !this.estadoFiltro ||
        programacion.estado === this.estadoFiltro;

      return coincideTexto && coincideEstado;
    });
  }

  identificarProgramacion(
    _indice: number,
    programacion: ProgramacionPagoLista
  ): number {
    return programacion.programacionPagoId;
  }
}
