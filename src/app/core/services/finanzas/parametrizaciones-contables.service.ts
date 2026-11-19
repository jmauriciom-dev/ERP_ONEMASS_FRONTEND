import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ParametrizacionContableCrearDto,
  ParametrizacionContableDto,
  ParametrizacionContableEditarDto,
  ParametrizacionContableEstadoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class ParametrizacionesContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/parametrizaciones-contables`;

  listar(): Observable<ParametrizacionContableDto[]> {
    return this.http.get<ParametrizacionContableDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<ParametrizacionContableDto> {
    return this.http.get<ParametrizacionContableDto>(`${this.url}/${id}`);
  }

  crear(dto: ParametrizacionContableCrearDto): Observable<ParametrizacionContableDto> {
    return this.http.post<ParametrizacionContableDto>(this.url, dto);
  }

  actualizar(
    id: number,
    dto: ParametrizacionContableEditarDto,
  ): Observable<ParametrizacionContableDto> {
    return this.http.put<ParametrizacionContableDto>(`${this.url}/${id}`, dto);
  }

  cambiarEstado(
    id: number,
    dto: ParametrizacionContableEstadoDto,
  ): Observable<ParametrizacionContableDto> {
    return this.http.patch<ParametrizacionContableDto>(`${this.url}/${id}/estado`, dto);
  }
}
