import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  Observable,
  timeout
} from 'rxjs';

import {
  API_CONFIG
} from '../../../core/config/api.config';

import {
  ConfirmarFacturaRecibidaRespuesta,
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
    return this.http
      .get<FacturaRecibidaLista[]>(
        this.url
      )
      .pipe(
        timeout(20000)
      );
  }

  obtenerPorId(
    id: number
  ): Observable<FacturaRecibidaDetalle> {
    return this.http
      .get<FacturaRecibidaDetalle>(
        `${this.url}/${id}`
      )
      .pipe(
        timeout(20000)
      );
  }

  confirmarAsociacion(
    documentoProveedorRecibidoId: number
  ): Observable<ConfirmarFacturaRecibidaRespuesta> {
    return this.http
      .post<ConfirmarFacturaRecibidaRespuesta>(
        `${this.url}/${documentoProveedorRecibidoId}/confirmar`,
        undefined
      )
      .pipe(
        timeout(60000)
      );
  }
}
