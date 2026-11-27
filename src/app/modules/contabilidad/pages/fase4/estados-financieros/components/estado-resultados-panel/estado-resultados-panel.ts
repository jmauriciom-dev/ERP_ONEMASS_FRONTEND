import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { SucursalCatalogo } from '../../../../../../../core/models/compras/catalogos';
import {
  CentroCostoListaDto,
  EstadoResultadosDto,
  EstadoResultadosFiltroDto,
} from '../../../../../../../core/models/finanzas';
import {
  ErrorFinanzasService,
  EstadosFinancierosService,
} from '../../../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../../../shared/pipes/formato-moneda.pipe';
import {
  MONEDAS_ASIENTO,
  formatearFechaPeru,
} from '../../../../../../../shared/utils/asientos-manuales.util';
import {
  clasificarResultadoContable,
  resolverErrorHttpBlob,
} from '../../../../../../../shared/utils/estados-financieros.util';
import { descargarBlobCsv } from '../../../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-estado-resultados-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './estado-resultados-panel.html',
})
export class EstadoResultadosPanel implements OnInit {
  private readonly service = inject(EstadosFinancierosService);
  private readonly errorFinanzas = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() sucursales: SucursalCatalogo[] = [];
  @Input() centrosCosto: CentroCostoListaDto[] = [];

  readonly monedas = MONEDAS_ASIENTO;
  readonly formatearFecha = formatearFechaPeru;
  readonly clasificar = clasificarResultadoContable;

  ejercicio: number | null = new Date().getFullYear();
  periodo = '';
  fechaDesde = '';
  fechaHasta = '';
  sucursalId: number | null = null;
  centroCostoId: number | null = null;
  monedaCodigo = 'PEN';

  reporte: EstadoResultadosDto | null = null;
  seccionesExpandidas: Record<string, boolean> = {};

  cargando = false;
  exportando = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;

  get monedaReporte(): string {
    return this.reporte?.monedaCodigo || this.monedaCodigo || 'PEN';
  }

  ngOnInit(): void {
    this.consultar();
  }

  consultar(): void {
    this.cargando = true;
    this.mensajeError = null;
    this.mensajeExito = null;

    this.service
      .consultarEstadoResultados(this.construirFiltro())
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.reporte = resp;
          for (const sec of resp.secciones ?? []) {
            if (this.seccionesExpandidas[sec.codigo] === undefined) {
              this.seccionesExpandidas[sec.codigo] = true;
            }
          }
        },
        error: (err) => {
          this.reporte = null;
          this.mensajeError = this.errorFinanzas.procesarError(err).mensaje;
        },
      });
  }

  limpiarFiltros(): void {
    this.ejercicio = new Date().getFullYear();
    this.periodo = '';
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.sucursalId = null;
    this.centroCostoId = null;
    this.monedaCodigo = 'PEN';
    this.consultar();
  }

  exportarCsv(): void {
    if (this.exportando) return;
    this.exportando = true;
    this.mensajeError = null;
    this.mensajeExito = null;

    this.service
      .exportarEstadoResultadosCsv(this.construirFiltro())
      .pipe(
        finalize(() => {
          this.exportando = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (archivo) => {
          descargarBlobCsv(archivo.blob, archivo.nombreArchivo);
          this.mensajeExito = `Archivo ${archivo.nombreArchivo} descargado correctamente.`;
        },
        error: async (err) => {
          const parsed = await resolverErrorHttpBlob(err);
          this.mensajeError = this.errorFinanzas.procesarError(parsed).mensaje;
          this.cdr.markForCheck();
        },
      });
  }

  toggleSeccion(codigo: string): void {
    this.seccionesExpandidas[codigo] = !this.seccionesExpandidas[codigo];
  }

  estaExpandida(codigo: string): boolean {
    return Boolean(this.seccionesExpandidas[codigo]);
  }

  private construirFiltro(): EstadoResultadosFiltroDto {
    return {
      ejercicio: this.ejercicio || null,
      periodo: this.periodo?.trim() || null,
      fechaDesde: this.fechaDesde?.trim() || null,
      fechaHasta: this.fechaHasta?.trim() || null,
      sucursalId: this.sucursalId || null,
      centroCostoId: this.centroCostoId || null,
      monedaCodigo: this.monedaCodigo?.trim() || 'PEN',
    };
  }
}
