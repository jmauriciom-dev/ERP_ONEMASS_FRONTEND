import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import {
  ActualizarSucursalDto,
  CrearSucursalDto,
  FiltrosSucursal,
  SucursalAlmacenDto,
  SucursalDetalleDto,
  SucursalListaDto,
} from '../../models/maestros/sucursal';

/**
 * Maestro de Sucursales (SucursalBackController, ruta api/sucursales).
 * El catálogo de sucursales está en CatalogosService.sucursales().
 */
@Injectable({ providedIn: 'root' })
export class SucursalService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/sucursales`;

  listar(filtros: FiltrosSucursal = {}): Observable<SucursalListaDto[]> {
    let params = new HttpParams();
    if (filtros.tipoSucursal) params = params.set('tipoSucursal', filtros.tipoSucursal);
    if (filtros.soloActivas) params = params.set('soloActivas', true);
    if (filtros.incluirDeshabilitadas) params = params.set('incluirDeshabilitadas', true);
    return this.http.get<SucursalListaDto[]>(this.url, { params });
  }

  obtener(id: number): Observable<SucursalDetalleDto> {
    return this.http.get<SucursalDetalleDto>(`${this.url}/${id}`);
  }

  listarAlmacenes(id: number, soloActivos = false): Observable<SucursalAlmacenDto[]> {
    const params = soloActivos ? new HttpParams().set('soloActivos', true) : new HttpParams();
    return this.http.get<SucursalAlmacenDto[]>(`${this.url}/${id}/almacenes`, { params });
  }

  crear(dto: CrearSucursalDto): Observable<SucursalDetalleDto> {
    return this.http.post<SucursalDetalleDto>(this.url, dto);
  }

  /** RowVersion viaja dentro del body (ActualizarSucursalDto.rowVersion, obligatorio). */
  actualizar(id: number, dto: ActualizarSucursalDto): Observable<SucursalDetalleDto> {
    return this.http.put<SucursalDetalleDto>(`${this.url}/${id}`, dto);
  }

  /** RowVersion viaja por query string ([FromQuery] string? rowVersion en el Backend). */
  deshabilitar(id: number, rowVersion: string): Observable<{ mensaje: string }> {
    const params = new HttpParams().set('rowVersion', rowVersion);
    return this.http.delete<{ mensaje: string }>(`${this.url}/${id}`, { params });
  }
}
