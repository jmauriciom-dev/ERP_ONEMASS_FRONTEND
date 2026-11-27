import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { SucursalCatalogo } from '../../../../../../../core/models/compras/catalogos';
import {
  ActividadFlujoEfectivoDto,
  FlujoEfectivoDto,
  FlujoEfectivoFiltroDto,
  FlujoEfectivoItemDto,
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
  deduplicarMovimientosFlujo,
  resolverErrorHttpBlob,
} from '../../../../../../../shared/utils/estados-financieros.util';
import { descargarBlobCsv } from '../../../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-flujo-efectivo-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FormatoMonedaPipe],
  templateUrl: './flujo-efectivo-panel.html',
})
export class FlujoEfectivoPanel implements OnInit {
  private readonly service = inject(EstadosFinancierosService);
  private readonly errorFinanzas = inject(ErrorFinanzasService);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() sucursales: SucursalCatalogo[] = [];

  readonly monedas = MONEDAS_ASIENTO;
  readonly formatearFecha = formatearFechaPeru;

  ejercicio: number | null = new Date().getFullYear();
  periodo = '';
  fechaDesde = '';
  fechaHasta = '';
  sucursalId: number | null = null;
  monedaCodigo = 'PEN';

  reporte: FlujoEfectivoDto | null = null;
  actividadesExpandidas: Record<string, boolean> = {
    OPERACION: true,
    INVERSION: true,
    FINANCIAMIENTO: true,
    LIBRO_MAYOR: false,
  };

  cargando = false;
  exportando = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;

  get monedaReporte(): string {
    return this.reporte?.monedaCodigo || this.monedaCodigo || 'PEN';
  }

  get actividades(): ActividadFlujoEfectivoDto[] {
    if (!this.reporte) return [];
    return [this.reporte.operacion, this.reporte.inversion, this.reporte.financiamiento].filter(
      (a): a is ActividadFlujoEfectivoDto => Boolean(a),
    );
  }

  get totalMovimientosVisibles(): number {
    return this.actividades.reduce(
      (acc, act) => acc + this.movimientosActividad(act).length,
      0,
    );
  }

  ngOnInit(): void {
    this.consultar();
  }

  consultar(): void {
    this.cargando = true;
    this.mensajeError = null;
    this.mensajeExito = null;

    this.service
      .consultarFlujoEfectivo(this.construirFiltro())
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (resp) => {
          this.reporte = resp;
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
    this.monedaCodigo = 'PEN';
    this.consultar();
  }

  exportarCsv(): void {
    if (this.exportando) return;
    this.exportando = true;
    this.mensajeError = null;
    this.mensajeExito = null;

    this.service
      .exportarFlujoEfectivoCsv(this.construirFiltro())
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

  movimientosActividad(actividad: ActividadFlujoEfectivoDto): FlujoEfectivoItemDto[] {
    return deduplicarMovimientosFlujo(actividad.movimientos);
  }

  toggleSeccion(codigo: string): void {
    this.actividadesExpandidas[codigo] = !this.actividadesExpandidas[codigo];
  }

  estaExpandida(codigo: string): boolean {
    return Boolean(this.actividadesExpandidas[codigo]);
  }

  private construirFiltro(): FlujoEfectivoFiltroDto {
    return {
      ejercicio: this.ejercicio || null,
      periodo: this.periodo?.trim() || null,
      fechaDesde: this.fechaDesde?.trim() || null,
      fechaHasta: this.fechaHasta?.trim() || null,
      sucursalId: this.sucursalId || null,
      monedaCodigo: this.monedaCodigo?.trim() || 'PEN',
    };
  }
}
