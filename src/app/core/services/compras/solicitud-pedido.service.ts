import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import {
  CorregirSolicitudPedidoDto,
  CrearSolicitudPedidoDto,
  SolicitudPedido,
  SolicitudPedidoLista,
} from '../../models/compras/solicitud-pedido';

@Injectable({ providedIn: 'root' })
export class SolicitudPedidoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/solicitudes-pedido`;

  listar(estado?: string, sucursalId?: number | null): Observable<SolicitudPedidoLista[]> {
    let params = new HttpParams();
    if (estado?.trim()) {
      params = params.set('estado', estado.trim());
    }
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<SolicitudPedidoLista[]>(this.url, {
      params: params.keys().length ? params : undefined,
    });
  }

  obtener(id: number): Observable<SolicitudPedido> {
    return this.http.get<SolicitudPedido>(`${this.url}/${id}`);
  }

  crear(solicitud: CrearSolicitudPedidoDto): Observable<SolicitudPedido> {
    return this.http.post<SolicitudPedido>(this.url, solicitud);
  }

  corregir(id: number, solicitud: CorregirSolicitudPedidoDto): Observable<SolicitudPedido> {
    return this.http.put<SolicitudPedido>(`${this.url}/${id}`, solicitud);
  }

  aprobar(id: number): Observable<SolicitudPedido> {
    return this.http.post<SolicitudPedido>(`${this.url}/${id}/aprobar`, {});
  }

  rechazar(id: number, motivo: string): Observable<SolicitudPedido> {
    return this.http.post<SolicitudPedido>(`${this.url}/${id}/rechazar`, { motivo });
  }
}
