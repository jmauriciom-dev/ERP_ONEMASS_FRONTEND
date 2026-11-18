import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { AlmacenDto, AlmacenGuardarDto, FiltrosAlmacen } from '../../models/maestros/almacen';

/**
 * Mantenimiento básico de Almacenes (AlmacenController, ruta api/almacenes).
 * Solo cabecera de almacén: listar, obtener, crear y editar.
 */
@Injectable({ providedIn: 'root' })
export class AlmacenService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/almacenes`;

  listar(filtros: FiltrosAlmacen = {}): Observable<AlmacenDto[]> {
    let params = new HttpParams();
    if (filtros.soloActivos) params = params.set('soloActivos', true);
    if (filtros.sucursalId != null && filtros.sucursalId > 0) {
      params = params.set('sucursalId', filtros.sucursalId);
    }
    return this.http.get<AlmacenDto[]>(this.url, { params });
  }

  obtener(id: number): Observable<AlmacenDto> {
    return this.http.get<AlmacenDto>(`${this.url}/${id}`);
  }

  crear(dto: AlmacenGuardarDto): Observable<AlmacenDto> {
    return this.http.post<AlmacenDto>(this.url, dto);
  }

  /** El Backend reemplaza todos los campos: siempre enviar el DTO completo. */
  actualizar(id: number, dto: AlmacenGuardarDto): Observable<AlmacenDto> {
    return this.http.put<AlmacenDto>(`${this.url}/${id}`, dto);
  }
}
