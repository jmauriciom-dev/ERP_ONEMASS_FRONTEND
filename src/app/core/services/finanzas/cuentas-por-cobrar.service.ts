import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  CuentaPorCobrarDetalleDto,
  CuentaPorCobrarListaDto,
  FiltrosCuentaPorCobrar,
  MovimientoCuentaPorCobrarDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para Cuentas por Cobrar, Cuotas y Movimientos (Fase 2).
 * Endpoints contractuales:
 * - GET /api/cuentas-por-cobrar?sucursalId=&clienteId=&estado=
 * - GET /api/cuentas-por-cobrar/{id}
 * - GET /api/cuentas-por-cobrar/{id}/movimientos
 */
@Injectable({
  providedIn: 'root',
})
export class CuentasPorCobrarService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/cuentas-por-cobrar`;

  listar(filtros?: FiltrosCuentaPorCobrar): Observable<CuentaPorCobrarListaDto[]> {
    let params = new HttpParams();
    if (filtros) {
      if (filtros.sucursalId != null && filtros.sucursalId > 0) {
        params = params.set('sucursalId', String(filtros.sucursalId));
      }
      if (filtros.clienteId != null && filtros.clienteId > 0) {
        params = params.set('clienteId', String(filtros.clienteId));
      }
      if (filtros.estado && filtros.estado.trim().length > 0) {
        params = params.set('estado', filtros.estado.trim());
      }
    }
    return this.http.get<CuentaPorCobrarListaDto[]>(this.url, { params });
  }

  obtenerPorId(id: number): Observable<CuentaPorCobrarDetalleDto> {
    return this.http.get<CuentaPorCobrarDetalleDto>(`${this.url}/${id}`);
  }

  obtenerMovimientos(id: number): Observable<MovimientoCuentaPorCobrarDto[]> {
    return this.http.get<MovimientoCuentaPorCobrarDto[]>(`${this.url}/${id}/movimientos`);
  }
}
