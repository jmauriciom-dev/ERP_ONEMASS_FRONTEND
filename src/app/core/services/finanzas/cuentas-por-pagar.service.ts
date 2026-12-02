import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CuentaPorPagarDetalleDto,
  CuentaPorPagarListaDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class CuentasPorPagarService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/cuentas-por-pagar`;

  listar(sucursalId?: number | null): Observable<CuentaPorPagarListaDto[]> {
    if (sucursalId !== null && sucursalId !== undefined && sucursalId > 0) {
      const params = new HttpParams().set('sucursalId', String(sucursalId));
      return this.http.get<CuentaPorPagarListaDto[]>(this.url, { params });
    }
    return this.http.get<CuentaPorPagarListaDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<CuentaPorPagarDetalleDto> {
    return this.http.get<CuentaPorPagarDetalleDto>(`${this.url}/${id}`);
  }
}
