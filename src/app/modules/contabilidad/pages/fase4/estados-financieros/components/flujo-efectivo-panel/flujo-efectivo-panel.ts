import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, Input, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../../../core/services/sucursal-context.service';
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
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consultar$ = new Subject<void>();

  @Input() sucursales: SucursalCatalogo[] = [];

  get puedeVerConsolidado(): boolean {
    return this.sucursalContext.puedeUsarModoConsolidado();
  }

  get sucursalesDisponibles(): SucursalCatalogo[] {
    if (this.puedeVerConsolidado) return this.sucursales;
    const ids = new Set(this.sucursalContext.sucursales().map((s) => s.sucursalId));
    return ids.size > 0 ? this.sucursales.filter((s) => ids.has(s.id)) : this.sucursales;
  }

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
    this.consultar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = null;
          this.mensajeExito = null;
          this.reporte = null;
          this.cdr.markForCheck();
        }),
        switchMap(() =>
          this.service.consultarFlujoEfectivo(this.construirFiltro()).pipe(
            catchError((err) => {
              this.reporte = null;
              this.mensajeError = this.errorFinanzas.procesarError(err).mensaje;
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cdr.markForCheck();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((resp) => {
        this.reporte = resp;
        this.cdr.markForCheck();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.sucursalId = ctx.sucursalId;
        this.consultar();
      });
  }

  consultar(): void {
    this.consultar$.next();
  }

  limpiarFiltros(): void {
    this.ejercicio = new Date().getFullYear();
    this.periodo = '';
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.sucursalId = this.sucursalContext.sucursalConsultaEfectivaId();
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
