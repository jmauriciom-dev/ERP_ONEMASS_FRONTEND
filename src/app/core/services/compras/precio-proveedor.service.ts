import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';
import { GuardarPrecioProveedorProducto, PrecioProveedorProducto } from '../../models/compras/precio-proveedor';

@Injectable({ providedIn: 'root' })
export class PrecioProveedorService {
  private readonly http = inject(HttpClient);
  private url(proveedorId: number) { return `${API_CONFIG.baseUrl}/proveedores/${proveedorId}/precios`; }

  listar(proveedorId: number, soloVigentes = false) {
    return this.http.get<PrecioProveedorProducto[]>(this.url(proveedorId), { params: { soloVigentes } });
  }

  guardar(proveedorId: number, productoId: number, precio: GuardarPrecioProveedorProducto) {
    return this.http.put<PrecioProveedorProducto>(`${this.url(proveedorId)}/${productoId}`, precio);
  }
}
