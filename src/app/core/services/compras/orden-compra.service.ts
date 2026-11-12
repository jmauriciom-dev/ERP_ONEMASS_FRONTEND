import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';
import { CondicionPago, OrdenCompra, OrdenCompraLista } from '../../models/compras/orden-compra';

@Injectable({ providedIn: 'root' })
export class OrdenCompraService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/ordenes-compra`;
  listar() { return this.http.get<OrdenCompraLista[]>(this.url); }
  obtener(id: number) { return this.http.get<OrdenCompra>(`${this.url}/${id}`); }
  emitir(id: number) { return this.http.post<OrdenCompra>(`${this.url}/${id}/emitir`, {}); }
  enviar(id: number) { return this.http.post<OrdenCompra>(`${this.url}/${id}/enviar`, {}); }
  registrarConformidad(id: number, observacion: string) { return this.http.post<OrdenCompra>(`${this.url}/${id}/conformidad-servicio`, { observacion }); }
  condiciones() { return this.http.get<CondicionPago[]>(`${API_CONFIG.baseUrl}/condiciones-pago`); }
}
