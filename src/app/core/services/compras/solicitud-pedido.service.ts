import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, isDevMode } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { SOLICITUDES_PERSONALES } from '../../config/solicitudes.config';
import {
  SolicitudPedido,
  SolicitudPedidoGuardar,
  SolicitudPedidoLista,
} from '../../models/compras/solicitud-pedido';

@Injectable({ providedIn: 'root' })
export class SolicitudPedidoService {
  private readonly http = inject(HttpClient);
  private readonly url = inject(SOLICITUDES_PERSONALES)
    ? `${isDevMode() ? '/api' : API_CONFIG.baseUrl}/solicitudes-area`
    : `${API_CONFIG.baseUrl}/solicitudes-pedido`;

  listar(estado?: string): Observable<SolicitudPedidoLista[]> {
    const params = estado ? new HttpParams().set('estado', estado) : undefined;
    return this.http.get<SolicitudPedidoLista[]>(this.url, { params });
  }

  obtener(id: number): Observable<SolicitudPedido> {
    return this.http.get<SolicitudPedido>(`${this.url}/${id}`);
  }

  crear(solicitud: SolicitudPedidoGuardar): Observable<SolicitudPedido> {
    return this.http.post<SolicitudPedido>(this.url, solicitud);
  }

  corregir(id: number, solicitud: SolicitudPedidoGuardar): Observable<SolicitudPedido> {
    return this.http.put<SolicitudPedido>(`${this.url}/${id}`, solicitud);
  }

  aprobar(id: number): Observable<SolicitudPedido> {
    return this.http.post<SolicitudPedido>(`${this.url}/${id}/aprobar`, {});
  }

  rechazar(id: number, motivo: string): Observable<SolicitudPedido> {
    return this.http.post<SolicitudPedido>(`${this.url}/${id}/rechazar`, { motivo });
  }
}
