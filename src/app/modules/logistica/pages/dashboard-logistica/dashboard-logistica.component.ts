import { Component, OnInit } from '@angular/core';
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

  constructor(private dashboardService: LogisticaDashboardService) {}

  ngOnInit(): void {
    this.cargarDatosDashboard();
  }

  cargarDatosDashboard(): void {
    this.cargando = true;
    this.dashboardService.obtenerKpis().subscribe({
      next: (data) => {
        this.kpis = data;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar KPIs del CEDI:', err);
        this.errorMensaje = 'No se pudo conectar con el servidor para obtener los indicadores.';
        this.cargando = false;
      }
    });
  }
}