import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CuentaBancariaCrearDto,
  CuentaBancariaDto,
  CuentaBancariaEditarDto,
  CuentaBancariaEstadoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class CuentasBancariasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/cuentas-bancarias`;

  listar(): Observable<CuentaBancariaDto[]> {
    return this.http.get<CuentaBancariaDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<CuentaBancariaDto> {
    return this.http.get<CuentaBancariaDto>(`${this.url}/${id}`);
  }

  crear(dto: CuentaBancariaCrearDto): Observable<CuentaBancariaDto> {
    return this.http.post<CuentaBancariaDto>(this.url, dto);
  }

  actualizar(id: number, dto: CuentaBancariaEditarDto): Observable<CuentaBancariaDto> {
    return this.http.put<CuentaBancariaDto>(`${this.url}/${id}`, dto);
  }

  cambiarEstado(id: number, dto: CuentaBancariaEstadoDto): Observable<CuentaBancariaDto> {
    return this.http.patch<CuentaBancariaDto>(`${this.url}/${id}/estado`, dto);
  }
}
