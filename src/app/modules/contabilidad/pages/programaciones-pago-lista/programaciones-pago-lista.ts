import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ProgramacionPagoListaDto } from '../../../../core/models/finanzas/programacion-pago';
import { ProgramacionesPagoService } from '../../../../core/services/finanzas/programaciones-pago.service';
import { ErrorFinanzasService } from '../../../../core/services/finanzas/error-finanzas.service';
import { TieneRolDirective } from '../../../../shared/directives/tiene-rol.directive';
import { FormatoMonedaPipe } from '../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../shared/utils/estado-estilo';

@Component({
  selector: 'app-programaciones-pago-lista',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TieneRolDirective, FormatoMonedaPipe],
  templateUrl: './programaciones-pago-lista.html',
  styleUrl: './programaciones-pago-lista.css',
})
export class ProgramacionesPagoLista implements OnInit {
  private readonly service = inject(ProgramacionesPagoService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  programaciones: ProgramacionPagoListaDto[] = [];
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
        }),
      )
      .subscribe({
        next: respuesta => {
          this.programaciones = Array.isArray(respuesta) ? respuesta : [];
          this.cdr.detectChanges();
        },
        error: error => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(error);
          this.cdr.detectChanges();
        },
      });
  }

  get estados(): string[] {
    return [
      ...new Set(
        this.programaciones.map(programacion => programacion.estado),
      ),
    ];
  }

  get programacionesFiltradas(): ProgramacionPagoListaDto[] {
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
    programacion: ProgramacionPagoListaDto,
  ): number {
    return programacion.programacionPagoId;
  }
}
