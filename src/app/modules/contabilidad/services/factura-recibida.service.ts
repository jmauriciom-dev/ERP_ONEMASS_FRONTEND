import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  API_CONFIG
} from '../../../core/config/api.config';

import {
  FacturaRecibidaDetalle,
  FacturaRecibidaLista
} from '../models/factura-recibida';

@Injectable({
  providedIn: 'root',
})
export class FacturaRecibidaService {
  private readonly http = inject(HttpClient);

  private readonly url =
    `${API_CONFIG.baseUrl}/integraciones/proveedores/facturas`;

  listar(): Observable<FacturaRecibidaLista[]> {
    return this.http.get<FacturaRecibidaLista[]>(
      this.url
    );
  }

  obtenerPorId(
    id: number
  ): Observable<FacturaRecibidaDetalle> {
    return this.http.get<FacturaRecibidaDetalle>(
      `${this.url}/${id}`
    );
  }
}
