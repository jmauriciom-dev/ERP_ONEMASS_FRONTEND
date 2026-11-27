import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, Input, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../../../core/services/sucursal-context.service';
import { SucursalCatalogo } from '../../../../../../../core/models/compras/catalogos';
import {
  EstadoSituacionFinancieraDto,
  EstadoSituacionFinancieraFiltroDto,
  SeccionEstadoFinancieroDto,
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
import { resolverErrorHttpBlob } from '../../../../../../../shared/utils/estados-financieros.util';
import { descargarBlobCsv } from '../../../../../../../shared/utils/finanzas-fase2.util';
import { fechaHoyIso } from '../../../../../../../shared/utils/finanzas-fase3.util';

@Component({
  selector: 'app-estado-situacion-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './estado-situacion-panel.html',
})
export class EstadoSituacionPanel implements OnInit {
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

  fechaCorte = fechaHoyIso();
  ejercicio: number | null = new Date().getFullYear();
  sucursalId: number | null = null;
  monedaCodigo = 'PEN';

  reporte: EstadoSituacionFinancieraDto | null = null;
  seccionesExpandidas: Record<string, boolean> = {
    ACTIVO_CORRIENTE: true,
    ACTIVO_NO_CORRIENTE: false,
    PASIVO_CORRIENTE: true,
    PASIVO_NO_CORRIENTE: false,
    PATRIMONIO: true,
  };

  cargando = false;
  exportando = false;
  mensajeError: string | null = null;
  mensajeExito: string | null = null;

  get monedaReporte(): string {
    return this.reporte?.monedaCodigo || this.monedaCodigo || 'PEN';
  }

  get seccionesPrincipales(): SeccionEstadoFinancieroDto[] {
    if (!this.reporte) return [];
    return [
      this.reporte.activoCorriente,
      this.reporte.activoNoCorriente,
      this.reporte.pasivoCorriente,
      this.reporte.pasivoNoCorriente,
      this.reporte.patrimonio,
    ].filter((s): s is SeccionEstadoFinancieroDto => Boolean(s));
  }

  get totalLineasReporte(): number {
    return this.seccionesPrincipales.reduce(
      (acc, sec) => acc + (sec.lineas?.length ?? 0),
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
          this.service.consultarEstadoSituacionFinanciera(this.construirFiltro()).pipe(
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
    this.fechaCorte = fechaHoyIso();
    this.ejercicio = new Date().getFullYear();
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
      .exportarEstadoSituacionFinancieraCsv(this.construirFiltro())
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

  expandirTodas(valor: boolean): void {
    for (const sec of this.seccionesPrincipales) {
      this.seccionesExpandidas[sec.codigo] = valor;
    }
  }

  private construirFiltro(): EstadoSituacionFinancieraFiltroDto {
    return {
      fechaCorte: this.fechaCorte?.trim() || null,
      ejercicio: this.ejercicio || null,
      sucursalId: this.sucursalId || null,
      monedaCodigo: this.monedaCodigo?.trim() || 'PEN',
    };
  }
}
