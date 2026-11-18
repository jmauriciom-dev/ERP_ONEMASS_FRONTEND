import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';

export interface ServicioCatalogo { id: number; codigo: string; nombre: string; activo: boolean; }

@Injectable({ providedIn: 'root' })
export class CatalogoServicioService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/catalogo-servicios`;
  listar(incluirInactivos = false) {
    return this.http.get<ServicioCatalogo[]>(this.url, { params: incluirInactivos ? { incluirInactivos: true } : {} });
  }
  crear(codigo: string, nombre: string) { return this.http.post<ServicioCatalogo>(this.url, { codigo, nombre }); }
  editar(id: number, codigo: string, nombre: string, activo: boolean) {
    return this.http.put<ServicioCatalogo>(`${this.url}/${id}`, { codigo, nombre, activo });
  }
}
