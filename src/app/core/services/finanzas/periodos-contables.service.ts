import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  PeriodoContableCrearDto,
  PeriodoContableDto,
  PeriodoContableEstadoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class PeriodosContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/periodos-contables`;

  listar(): Observable<PeriodoContableDto[]> {
    return this.http.get<PeriodoContableDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<PeriodoContableDto> {
    return this.http.get<PeriodoContableDto>(`${this.url}/${id}`);
  }

  crear(dto: PeriodoContableCrearDto): Observable<PeriodoContableDto> {
    return this.http.post<PeriodoContableDto>(this.url, dto);
  }

  cambiarEstado(id: number, dto: PeriodoContableEstadoDto): Observable<PeriodoContableDto> {
    return this.http.patch<PeriodoContableDto>(`${this.url}/${id}/estado`, dto);
  }
}
