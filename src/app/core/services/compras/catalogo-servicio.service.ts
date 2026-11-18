import { HttpClient } from '@angular/common/http';
import { inject, Injectable, isDevMode } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';
import { SOLICITUDES_PERSONALES } from '../../config/solicitudes.config';

export interface ServicioCatalogo { id: number; codigo: string; nombre: string; }

@Injectable({ providedIn: 'root' })
export class CatalogoServicioService {
  private readonly http = inject(HttpClient);
  private readonly url = inject(SOLICITUDES_PERSONALES)
    ? `${isDevMode() ? '/api' : API_CONFIG.baseUrl}/solicitudes-area/catalogos/servicios`
    : `${API_CONFIG.baseUrl}/catalogo-servicios`;
  listar() { return this.http.get<ServicioCatalogo[]>(this.url); }
  crear(codigo: string, nombre: string) { return this.http.post<ServicioCatalogo>(this.url, { codigo, nombre }); }
}
