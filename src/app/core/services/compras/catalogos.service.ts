import { HttpClient } from '@angular/common/http';
import { inject, Injectable, isDevMode } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { SOLICITUDES_PERSONALES } from '../../config/solicitudes.config';
import {
  AlmacenCatalogo,
  ConductorCatalogo,
  ProductoCatalogo,
  RutaCatalogo,
  SucursalCatalogo,
  VehiculoCatalogo,
} from '../../models/compras/catalogos';

@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly http = inject(HttpClient);
  private readonly url = inject(SOLICITUDES_PERSONALES)
    ? `${isDevMode() ? '/api' : API_CONFIG.baseUrl}/solicitudes-area/catalogos`
    : `${API_CONFIG.baseUrl}/catalogos`;

  productos(tipo?: 'MATERIAL' | 'ACTIVO'): Observable<ProductoCatalogo[]> {
    return this.http.get<ProductoCatalogo[]>(`${this.url}/productos`, {
      params: tipo ? { tipo } : {},
    });
  }

  almacenes(): Observable<AlmacenCatalogo[]> {
    return this.http.get<AlmacenCatalogo[]>(`${this.url}/almacenes`);
  }

  sucursales(): Observable<SucursalCatalogo[]> {
    return this.http.get<SucursalCatalogo[]>(`${this.url}/sucursales`);
  }

  vehiculos(): Observable<VehiculoCatalogo[]> {
    return this.http.get<VehiculoCatalogo[]>(`${this.url}/vehiculos`);
  }

  conductores(): Observable<ConductorCatalogo[]> {
    return this.http.get<ConductorCatalogo[]>(`${this.url}/conductores`);
  }

  rutas(): Observable<RutaCatalogo[]> {
    return this.http.get<RutaCatalogo[]>(`${this.url}/rutas`);
  }
}
