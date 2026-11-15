import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';


export interface MovimientoSemanal {
  dia: string;
  entradas: number;
  salidas: number;
}

export interface DashboardKpisDto {
  productosRegistrados: number;
  stockDisponibleTotal: number;
  recepcionesPendientes: number;
  alertasStockCritico: number;
  movimientosSemanales: MovimientoSemanal[];
}

@Injectable({
  providedIn: 'root'
})
export class LogisticaDashboardService {
  // Ajusta el puerto si tu API corre en otro diferente (ej. 7119)

    private readonly url =
      `${API_CONFIG.baseUrl}/recepciones/dashboard-kpis`;

  constructor(private http: HttpClient) {}

  obtenerKpis(): Observable<DashboardKpisDto> {
    return this.http.get<DashboardKpisDto>(this.url);
  }
}
