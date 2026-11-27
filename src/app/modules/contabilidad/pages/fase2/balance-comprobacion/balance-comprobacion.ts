import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../../core/services/sucursal-context.service';
import {
  BalanceComprobacionConsultaDto,
  BalanceComprobacionDto,
} from '../../../../../core/models/finanzas';
import {
  ErrorFinanzasService,
  LibrosContablesService,
} from '../../../../../core/services/finanzas';
import { FormatoMonedaPipe } from '../../../../../shared/pipes/formato-moneda.pipe';
import { descargarBlobCsv } from '../../../../../shared/utils/finanzas-fase2.util';

@Component({
  selector: 'app-balance-comprobacion',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatoMonedaPipe],
  templateUrl: './balance-comprobacion.html',
})
export class BalanceComprobacion implements OnInit {
  private readonly librosService = inject(LibrosContablesService);
  private readonly errorService = inject(ErrorFinanzasService);
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consultar$ = new Subject<void>();

  filtros: BalanceComprobacionConsultaDto = {
    ejercicio: new Date().getFullYear(),
    periodo: null,
    fechaDesde: null,
    fechaHasta: null,
    nivel: null,
    sucursalId: null,
    centroCostoId: null,
    monedaCodigo: 'PEN',
    soloConMovimiento: true,
  };

  balance: BalanceComprobacionDto | null = null;
  cargando = false;
  exportando = false;
  mensajeError = '';

  get diferenciaMovimientos(): number {
    if (!this.balance) return 0;
    return (
      Math.round(
        Math.abs(this.balance.totalMovimientoDebe - this.balance.totalMovimientoHaber) * 100,
      ) / 100
    );
  }

  get diferenciaSaldos(): number {
    if (!this.balance) return 0;
    return (
      Math.round(
        Math.abs(this.balance.totalSaldoFinalDebe - this.balance.totalSaldoFinalHaber) * 100,
      ) / 100
    );
  }

  get hayDescuadre(): boolean {
    if (!this.balance) return false;
    return !this.balance.cuadraMovimientos || !this.balance.cuadraSaldos;
  }

  ngOnInit(): void {
    this.consultar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensajeError = '';
          this.balance = null;
          this.cdr.detectChanges();
        }),
        switchMap(() =>
          this.librosService.consultarBalanceComprobacion(this.filtros).pipe(
            catchError((err) => {
              this.balance = null;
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
        this.balance = resp;
        this.cdr.detectChanges();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => {
        this.filtros.sucursalId = ctx.sucursalId;
        this.consultar();
      });
  }

  consultar(): void {
    this.consultar$.next();
  }

  exportarCsv(): void {
    if (this.exportando) return;
    this.exportando = true;
    this.mensajeError = '';

    this.librosService
      .exportarBalanceComprobacionCsv(this.filtros)
      .pipe(
        finalize(() => {
          this.exportando = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: (blob) => {
          descargarBlobCsv(blob, `balance-comprobacion-${this.filtros.ejercicio || 'consulta'}.csv`);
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
      nivel: null,
      sucursalId: this.sucursalContext.sucursalConsultaEfectivaId(),
      centroCostoId: null,
      monedaCodigo: 'PEN',
      soloConMovimiento: true,
    };
    this.consultar();
  }
}
