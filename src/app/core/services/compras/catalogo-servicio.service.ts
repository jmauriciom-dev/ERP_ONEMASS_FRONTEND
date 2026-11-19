import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';

export interface ServicioCatalogo { id: number; codigo: string; nombre: string; activo: boolean; }

@Injectable({ providedIn: 'root' })
export class CatalogoServicioService {
  private readonly http = inject(HttpClient);
  private readonly maestroUrl = `${API_CONFIG.baseUrl}/catalogo-servicios`;
  private readonly url = this.maestroUrl;
  listar(incluirInactivos = false) {
    return this.http.get<ServicioCatalogo[]>(incluirInactivos ? this.maestroUrl : this.url, {
      params: incluirInactivos ? { incluirInactivos: true } : {},
    });
  }
  crear(codigo: string, nombre: string) {
    return this.http.post<ServicioCatalogo>(this.maestroUrl, { codigo, nombre });
  }
  editar(id: number, codigo: string, nombre: string, activo: boolean) {
    return this.http.put<ServicioCatalogo>(`${this.maestroUrl}/${id}`, { codigo, nombre, activo });
  }
}
