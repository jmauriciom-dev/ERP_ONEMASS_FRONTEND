import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  LibroMayorConsultaDto,
  LibroMayorRespuestaDto,
} from '../../../../../core/models/finanzas';
import {
  ErrorFinanzasService,
  LibrosContablesService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';

@Component({
  selector: 'app-libro-mayor',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './libro-mayor.html',
})
export class LibroMayor implements OnInit {
  private readonly librosService = inject(LibrosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  filtros: LibroMayorConsultaDto = {
    cuentaCodigo: null,
    cuentaDesde: null,
    cuentaHasta: null,
    ejercicio: new Date().getFullYear(),
    periodo: null,
    fechaDesde: null,
    fechaHasta: null,
    sucursalId: null,
    centroCostoId: null,
    terceroId: null,
    monedaCodigo: 'PEN',
  };

  resultado: LibroMayorRespuestaDto | null = null;
  cargando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.consultar();
  }

  consultar(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.librosService
      .consultarLibroMayor(this.filtros)
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.resultado = resp;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  limpiarFiltros(): void {
    this.filtros = {
      cuentaCodigo: null,
      cuentaDesde: null,
      cuentaHasta: null,
      ejercicio: new Date().getFullYear(),
      periodo: null,
      fechaDesde: null,
      fechaHasta: null,
      sucursalId: null,
      centroCostoId: null,
      terceroId: null,
      monedaCodigo: 'PEN',
    };
    this.consultar();
  }
}
