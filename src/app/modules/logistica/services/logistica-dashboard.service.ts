import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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

  obtenerKpis(sucursalId?: number | null): Observable<DashboardKpisDto> {
    let params = new HttpParams();
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<DashboardKpisDto>(this.url, {
      params: params.keys().length ? params : undefined,
    });
  }
}
