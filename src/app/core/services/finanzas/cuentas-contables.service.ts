import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CuentaContableCrearDto,
  CuentaContableDto,
  CuentaContableEditarDto,
  CuentaContableEstadoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class CuentasContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/cuentas-contables`;

  listar(): Observable<CuentaContableDto[]> {
    return this.http.get<CuentaContableDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<CuentaContableDto> {
    return this.http.get<CuentaContableDto>(`${this.url}/${id}`);
  }

  crear(dto: CuentaContableCrearDto): Observable<CuentaContableDto> {
    return this.http.post<CuentaContableDto>(this.url, dto);
  }

  actualizar(id: number, dto: CuentaContableEditarDto): Observable<CuentaContableDto> {
    return this.http.put<CuentaContableDto>(`${this.url}/${id}`, dto);
  }

  cambiarEstado(id: number, dto: CuentaContableEstadoDto): Observable<CuentaContableDto> {
    return this.http.patch<CuentaContableDto>(`${this.url}/${id}/estado`, dto);
  }
}
