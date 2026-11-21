import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import {
  LibroDiarioConsultaDto,
  LibroDiarioPaginadoDto,
} from '../../../../../core/models/finanzas';
import {
  ErrorFinanzasService,
  LibrosContablesService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { obtenerClaseBadgeEstado } from '../../../../../shared/utils/estado-estilo';
import { descargarBlobCsv } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-libro-diario',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './libro-diario.html',
})
export class LibroDiario implements OnInit {
  private readonly librosService = inject(LibrosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly claseBadge = obtenerClaseBadgeEstado;

  filtros: LibroDiarioConsultaDto = {
    ejercicio: new Date().getFullYear(),
    periodo: null,
    fechaDesde: null,
    fechaHasta: null,
    sucursalId: null,
    centroCostoId: null,
    cuentaCodigo: null,
    tipoOperacion: null,
    numeroAsiento: null,
    documento: null,
    terceroId: null,
    monedaCodigo: 'PEN',
    estado: 'Contabilizado',
    pagina: 1,
    tamanoPagina: 50,
  };

  resultado: LibroDiarioPaginadoDto | null = null;
  cargando = false;
  exportando = false;
  mensajeError = '';

  ngOnInit(): void {
    this.consultar(1);
  }

  consultar(pagina = 1): void {
    this.filtros.pagina = pagina;
    this.cargando = true;
    this.mensajeError = '';

    this.librosService
      .consultarLibroDiario(this.filtros)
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

  exportarCsv(): void {
    if (this.exportando) return;
    this.exportando = true;
    this.mensajeError = '';

    this.librosService
      .exportarLibroDiarioCsv(this.filtros)
      .pipe(
        finalize(() => {
          this.exportando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (blob) => {
          descargarBlobCsv(blob, `libro-diario-${this.filtros.ejercicio || 'consulta'}.csv`);
        },
        error: (err) => {
          this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
          this.cdr.detectChanges();
        },
      });
  }

  limpiarFiltros(): void {
    this.filtros = {
      ejercicio: new Date().getFullYear(),
      periodo: null,
      fechaDesde: null,
      fechaHasta: null,
      sucursalId: null,
      cuentaCodigo: null,
      tipoOperacion: null,
      numeroAsiento: null,
      documento: null,
      terceroId: null,
      monedaCodigo: 'PEN',
      estado: 'Contabilizado',
      pagina: 1,
      tamanoPagina: 50,
    };
    this.consultar(1);
  }
}
