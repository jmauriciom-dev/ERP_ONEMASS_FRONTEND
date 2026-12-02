import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';
import { CondicionPago, OrdenCompra, OrdenCompraLista } from '../../models/compras/orden-compra';

@Injectable({ providedIn: 'root' })
export class OrdenCompraService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/ordenes-compra`;
  listar(sucursalId?: number | null, estado?: string) {
    let params = new HttpParams();
    if (sucursalId !== null && sucursalId !== undefined && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    if (estado?.trim()) {
      params = params.set('estado', estado.trim());
    }
    return params.keys().length > 0
      ? this.http.get<OrdenCompraLista[]>(this.url, { params })
      : this.http.get<OrdenCompraLista[]>(this.url);
  }
  obtener(id: number) { return this.http.get<OrdenCompra>(`${this.url}/${id}`); }
  emitir(id: number) { return this.http.post<OrdenCompra>(`${this.url}/${id}/emitir`, {}); }
  enviar(id: number) { return this.http.post<OrdenCompra>(`${this.url}/${id}/enviar`, {}); }
  registrarConformidad(id: number, observacion: string) { return this.http.post<OrdenCompra>(`${this.url}/${id}/conformidad-servicio`, { observacion }); }
  condiciones() { return this.http.get<CondicionPago[]>(`${API_CONFIG.baseUrl}/condiciones-pago`); }
}
