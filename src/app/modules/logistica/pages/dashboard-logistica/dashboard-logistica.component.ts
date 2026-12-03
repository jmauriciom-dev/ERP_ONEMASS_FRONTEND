import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { catchError, EMPTY, Subject, switchMap, tap } from 'rxjs';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { LogisticaDashboardService, DashboardKpisDto } from '../../services/logistica-dashboard.service';

@Component({
  selector: 'app-dashboard-logistica',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard-logistica.component.html',
  styleUrls: ['./dashboard-logistica.component.css']
})
export class DashboardLogisticaComponent implements OnInit {
  private readonly sucursalContext = inject(SucursalContextService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar$ = new Subject<number | null>();

  kpis: DashboardKpisDto | null = null;
  cargando: boolean = true;
  errorMensaje: string = '';

  constructor(
    private dashboardService: LogisticaDashboardService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.recargar$
      .pipe(
        tap(() => {
          this.cargando = true;
          this.kpis = null;
          this.errorMensaje = '';
          this.cdr.markForCheck();
        }),
        switchMap((sucursalId) =>
          this.dashboardService.obtenerKpis(sucursalId).pipe(
            catchError((err) => {
              console.error('Error al cargar KPIs del CEDI:', err);
              const msgServidor =
                typeof err?.error?.mensaje === 'string' ? err.error.mensaje.trim() : '';
              this.errorMensaje = err.status === 403
                ? (msgServidor || 'No tienes permisos para consultar estos indicadores.')
                : err.status === 0
                  ? 'No se pudo conectar con el servidor para obtener los indicadores.'
                  : 'No se pudieron cargar los indicadores. Inténtalo de nuevo más tarde.';
              this.cargando = false;
              this.cdr.markForCheck();
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => {
        this.kpis = data;
        this.errorMensaje = '';
        this.cargando = false;
        this.cdr.markForCheck();
      });

    this.sucursalContext
      .alcanceConsulta$('LOCAL_O_CONSOLIDADA')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ctx) => this.recargar$.next(ctx.sucursalId));
  }

  cargarDatosDashboard(): void {
    this.recargar$.next(this.sucursalContext.sucursalConsultaEfectivaId());
  }

  // ===== Escala dinámica del gráfico =====
  get escalaMax(): number {
    const valores = (this.kpis?.movimientosSemanales ?? []).flatMap(m => [m.entradas, m.salidas]);
    const max = Math.max(0, ...valores);
    const raw = Math.max(max / 4, 1);
    const exp = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / exp;
    const paso = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * exp;
    return paso * 4;
  }

  get ticksEscala(): number[] {
    const m = this.escalaMax;
    return [m, (m * 3) / 4, m / 2, m / 4, 0];
  }

  formatoTick(v: number): string {
    return v >= 1000 ? v / 1000 + 'k' : String(v);
  }
}
