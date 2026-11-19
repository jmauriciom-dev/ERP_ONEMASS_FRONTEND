import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  EntidadBancariaCrearDto,
  EntidadBancariaDto,
  EntidadBancariaEditarDto,
  EntidadBancariaEstadoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class EntidadesBancariasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/entidades-bancarias`;

  listar(): Observable<EntidadBancariaDto[]> {
    return this.http.get<EntidadBancariaDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<EntidadBancariaDto> {
    return this.http.get<EntidadBancariaDto>(`${this.url}/${id}`);
  }

  crear(dto: EntidadBancariaCrearDto): Observable<EntidadBancariaDto> {
    return this.http.post<EntidadBancariaDto>(this.url, dto);
  }

  actualizar(id: number, dto: EntidadBancariaEditarDto): Observable<EntidadBancariaDto> {
    return this.http.put<EntidadBancariaDto>(`${this.url}/${id}`, dto);
  }

  cambiarEstado(id: number, dto: EntidadBancariaEstadoDto): Observable<EntidadBancariaDto> {
    return this.http.patch<EntidadBancariaDto>(`${this.url}/${id}/estado`, dto);
  }
}
