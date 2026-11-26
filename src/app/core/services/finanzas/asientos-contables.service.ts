import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AsientoContableConsultaDto,
  AsientoContableFiltroDto,
  AsientoContablePaginadoDto,
  ContabilizarAsientoDto,
  ContabilizarAsientoRespuestaDto,
  CrearAsientoManualDto,
  EditarAsientoManualDto,
  ReversarAsientoContableDto,
  ReversarAsientoRespuestaDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class AsientosContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/asientos-contables`;

  listar(filtro: AsientoContableFiltroDto = {}): Observable<AsientoContablePaginadoDto> {
    let params = new HttpParams();

    if (filtro.ejercicio !== null && filtro.ejercicio !== undefined) {
      params = params.set('ejercicio', String(filtro.ejercicio));
    }
    if (filtro.periodo?.trim()) {
      params = params.set('periodo', filtro.periodo.trim());
    }
    if (filtro.fechaDesde?.trim()) {
      params = params.set('fechaDesde', filtro.fechaDesde.trim());
    }
    if (filtro.fechaHasta?.trim()) {
      params = params.set('fechaHasta', filtro.fechaHasta.trim());
    }
    if (filtro.estado?.trim()) {
      params = params.set('estado', filtro.estado.trim());
    }
    if (filtro.tipoOperacion?.trim()) {
      params = params.set('tipoOperacion', filtro.tipoOperacion.trim());
    }
    if (filtro.numeroAsiento?.trim()) {
      params = params.set('numeroAsiento', filtro.numeroAsiento.trim());
    }
    if (filtro.sucursalId !== null && filtro.sucursalId !== undefined) {
      params = params.set('sucursalId', String(filtro.sucursalId));
    }
    if (filtro.pagina !== null && filtro.pagina !== undefined && filtro.pagina > 0) {
      params = params.set('pagina', String(filtro.pagina));
    }
    if (
      filtro.tamanoPagina !== null &&
      filtro.tamanoPagina !== undefined &&
      filtro.tamanoPagina > 0
    ) {
      params = params.set('tamanoPagina', String(filtro.tamanoPagina));
    }

    return this.http.get<AsientoContablePaginadoDto>(this.url, { params });
  }

  obtenerPorId(id: number): Observable<AsientoContableConsultaDto> {
    return this.http.get<AsientoContableConsultaDto>(`${this.url}/${id}`);
  }

  crearManual(dto: CrearAsientoManualDto): Observable<AsientoContableConsultaDto> {
    return this.http.post<AsientoContableConsultaDto>(`${this.url}/manual`, dto);
  }

  editarManual(id: number, dto: EditarAsientoManualDto): Observable<AsientoContableConsultaDto> {
    return this.http.put<AsientoContableConsultaDto>(`${this.url}/${id}/manual`, dto);
  }

  contabilizar(
    id: number,
    dto: ContabilizarAsientoDto,
  ): Observable<ContabilizarAsientoRespuestaDto> {
    return this.http.post<ContabilizarAsientoRespuestaDto>(`${this.url}/${id}/contabilizar`, dto);
  }

  reversar(
    id: number,
    dto: ReversarAsientoContableDto,
  ): Observable<ReversarAsientoRespuestaDto> {
    return this.http.post<ReversarAsientoRespuestaDto>(`${this.url}/${id}/reversar`, dto);
  }
}
