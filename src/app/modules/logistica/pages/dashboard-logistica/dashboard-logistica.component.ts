import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LogisticaDashboardService, DashboardKpisDto } from '../../services/logistica-dashboard.service';

@Component({
  selector: 'app-dashboard-logistica',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard-logistica.component.html',
  styleUrls: ['./dashboard-logistica.component.css']
})
export class DashboardLogisticaComponent implements OnInit {
  kpis: DashboardKpisDto | null = null;
  cargando: boolean = true;
  errorMensaje: string = '';

  constructor(
    private dashboardService: LogisticaDashboardService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarDatosDashboard();
  }

  cargarDatosDashboard(): void {
    this.cargando = true;
    this.dashboardService.obtenerKpis().subscribe({
      next: (data) => {
        this.kpis = data;
        this.errorMensaje = '';
        this.cargando = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error al cargar KPIs del CEDI:', err);
        this.errorMensaje = err.status === 403
          ? 'Tu rol no tiene permiso para consultar estos indicadores.'
          : err.status === 0
            ? 'No se pudo conectar con el servidor para obtener los indicadores.'
            : 'No se pudieron cargar los indicadores. Inténtalo de nuevo más tarde.';
        this.cargando = false;
        this.cdr.markForCheck();
      }
    });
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
