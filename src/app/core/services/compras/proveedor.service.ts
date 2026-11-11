import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { Proveedor } from '../../models/compras/proveedor';

@Injectable({
  providedIn: 'root',
})
export class ProveedorService {
  private readonly http = inject(HttpClient);

  private readonly url =
    `${API_CONFIG.baseUrl}/proveedores`;

  getProveedores(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(
      this.url
    );
  }

  crearProveedor(
    proveedor: Proveedor
  ): Observable<Proveedor> {
    return this.http.post<Proveedor>(
      this.url,
      proveedor
    );
  }

  actualizarProveedor(
    id: number,
    proveedor: Proveedor
  ): Observable<void> {
    return this.http.put<void>(
      `${this.url}/${id}`,
      proveedor
    );
  }
}
