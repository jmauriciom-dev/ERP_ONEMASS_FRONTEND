import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import {
  CuentaPorPagarDetalle,
  CuentaPorPagarLista
} from '../models/cuenta-por-pagar';

@Injectable({
  providedIn: 'root',
})
export class CuentaPorPagarService {
  private readonly http = inject(HttpClient);
  private readonly url =
    `${API_CONFIG.baseUrl}/cuentas-por-pagar`;

  listar(): Observable<CuentaPorPagarLista[]> {
    return this.http
      .get<CuentaPorPagarLista[]>(this.url)
      .pipe(timeout(30000));
  }

  obtenerPorId(id: number): Observable<CuentaPorPagarDetalle> {
    return this.http
      .get<CuentaPorPagarDetalle>(`${this.url}/${id}`)
      .pipe(timeout(30000));
  }
}
