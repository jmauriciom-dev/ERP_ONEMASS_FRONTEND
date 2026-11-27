import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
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
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly librosService = inject(LibrosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consultar$ = new Subject<number>();

  readonly tiposOperacionDisponibles = [
    'RECONOCIMIENTO_FACTURA_PROVEEDOR',
    'PAGO_PROVEEDOR',
    'VENTA_MERCADERIA',
    'COSTO_VENTA',
    'DESTINO_COMPRA_MERCADERIA',
    'COBRANZA_CLIENTE',
    'INGRESO_TESORERIA',
    'EGRESO_TESORERIA',
    'CIERRE_CAJA_DIFERENCIA',
    'RENDICION_FONDO_FIJO',
    'REPOSICION_FONDO_FIJO',
    'TRANSFERENCIA_BANCARIA',
    'DEPOSITO_CAJA_BANCO',
    'RETIRO_BANCO_CAJA',
    'COMISION_BANCARIA',
  ];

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
    const qp = this.route?.snapshot?.queryParamMap;
    const numAsiento = qp?.get('numeroAsiento')?.trim();
    const tipoOp = qp?.get('tipoOperacion')?.trim();
    if (numAsiento) this.filtros.numeroAsiento = numAsiento;
    if (tipoOp) this.filtros.tipoOperacion = tipoOp;

    this.consultar$
      .pipe(
        tap((pagina) => {
          this.filtros.pagina = pagina;
          this.cargando = true;
          this.mensajeError = '';
          this.resultado = null;
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.librosService.consultarLibroDiario(this.filtros).pipe(
            catchError((err) => {
              this.resultado = null;
              this.mensajeError = this.errorService.obtenerMensajeUsuario(err);
              return EMPTY;
            }),
            finalize(() => {
              this.cargando = false;
              this.cdr.detectChanges();
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((resp) => {
        this.resultado = resp;
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.filtros.sucursalId = ctx.sucursalId;
        this.consultar(1);
      });
  }

  consultar(pagina = 1): void {
    this.consultar$.next(pagina);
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
      sucursalId: this.sucursalContext.sucursalConsultaEfectivaId(),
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
