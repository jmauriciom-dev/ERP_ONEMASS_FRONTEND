import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import { CategoriaProducto, CrearEditarProductoDto, Producto, UnidadMedida } from '../models/producto.model';

@Injectable({ providedIn: 'root' })
export class ProductoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_CONFIG.baseUrl}/productos`;
  private readonly catalogosUrl = `${API_CONFIG.baseUrl}/catalogos`;

  listar(soloActivos = false): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.apiUrl, { params: { soloActivos } });
  }

  categorias(): Observable<CategoriaProducto[]> {
    return this.http.get<CategoriaProducto[]>(`${this.catalogosUrl}/categorias-producto`);
  }

  unidades(): Observable<UnidadMedida[]> {
    return this.http.get<UnidadMedida[]>(`${this.catalogosUrl}/unidades-medida`);
  }

  obtenerPorId(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.apiUrl}/${id}`);
  }

  obtenerPorSku(sku: string): Observable<Producto> {
    return this.http.get<Producto>(`${this.apiUrl}/sku/${sku}`);
  }

  crear(producto: CrearEditarProductoDto): Observable<Producto> {
    return this.http.post<Producto>(this.apiUrl, producto);
  }

  editar(id: number, producto: CrearEditarProductoDto): Observable<Producto> {
    return this.http.put<Producto>(`${this.apiUrl}/${id}`, producto);
  }

  eliminar(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
  }
}
