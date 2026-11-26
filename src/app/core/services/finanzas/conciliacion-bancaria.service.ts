import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  CerrarConciliacionBancariaDto,
  ConciliacionBancariaDetalleDto,
  ConciliacionBancariaResumenDto,
  CrearConciliacionBancariaDto,
  EmparejarAutomaticoDto,
  EmparejarManualLineaDto,
  FiltroConciliacionesBancarias,
  ImportarExtractoCsvDto,
  PartidasPendientesConciliacionDto,
  RegistrarLineasExtractoDto,
  ResultadoEmparejamientoAutomaticoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class ConciliacionBancariaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/conciliaciones-bancarias`;

  listar(filtros?: FiltroConciliacionesBancarias): Observable<ConciliacionBancariaResumenDto[]> {
    let params = new HttpParams();
    if (filtros?.cuentaBancariaId && Number(filtros.cuentaBancariaId) > 0) {
      params = params.set('cuentaBancariaId', String(filtros.cuentaBancariaId));
    }
    if (filtros?.anio && Number(filtros.anio) > 0) {
      params = params.set('anio', String(filtros.anio));
    }
    if (filtros?.mes && Number(filtros.mes) > 0) {
      params = params.set('mes', String(filtros.mes));
    }
    if (filtros?.estado && filtros.estado.trim()) {
      params = params.set('estado', filtros.estado.trim());
    }
    return this.http.get<ConciliacionBancariaResumenDto[]>(this.baseUrl, { params });
  }

  obtenerPorId(id: number): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.get<ConciliacionBancariaDetalleDto>(`${this.baseUrl}/${id}`);
  }

  obtenerPartidasPendientes(id: number): Observable<PartidasPendientesConciliacionDto> {
    return this.http.get<PartidasPendientesConciliacionDto>(
      `${this.baseUrl}/${id}/partidas-pendientes`,
    );
  }

  crear(dto: CrearConciliacionBancariaDto): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.post<ConciliacionBancariaDetalleDto>(this.baseUrl, dto);
  }

  registrarLineas(
    id: number,
    dto: RegistrarLineasExtractoDto,
  ): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.post<ConciliacionBancariaDetalleDto>(`${this.baseUrl}/${id}/lineas`, dto);
  }

  importarCsvTexto(
    id: number,
    dto: ImportarExtractoCsvDto,
  ): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.post<ConciliacionBancariaDetalleDto>(
      `${this.baseUrl}/${id}/importar-csv`,
      dto,
    );
  }

  importarCsvArchivo(
    id: number,
    archivo: File,
    tieneEncabezado = true,
  ): Observable<ConciliacionBancariaDetalleDto> {
    const formData = new FormData();
    formData.append('archivo', archivo, archivo.name);
    const params = new HttpParams().set('tieneEncabezado', String(tieneEncabezado));
    return this.http.post<ConciliacionBancariaDetalleDto>(
      `${this.baseUrl}/${id}/importar-csv-archivo`,
      formData,
      { params },
    );
  }

  emparejarAutomatico(
    id: number,
    dto: EmparejarAutomaticoDto = { toleranciaDias: 3 },
  ): Observable<ResultadoEmparejamientoAutomaticoDto> {
    return this.http.post<ResultadoEmparejamientoAutomaticoDto>(
      `${this.baseUrl}/${id}/emparejar-automatico`,
      dto,
    );
  }

  emparejarManual(
    id: number,
    lineaId: number,
    dto: EmparejarManualLineaDto,
  ): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.post<ConciliacionBancariaDetalleDto>(
      `${this.baseUrl}/${id}/lineas/${lineaId}/emparejar`,
      dto,
    );
  }

  desemparejar(id: number, lineaId: number): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.post<ConciliacionBancariaDetalleDto>(
      `${this.baseUrl}/${id}/lineas/${lineaId}/desemparejar`,
      {},
    );
  }

  cerrar(
    id: number,
    dto: CerrarConciliacionBancariaDto,
  ): Observable<ConciliacionBancariaDetalleDto> {
    return this.http.post<ConciliacionBancariaDetalleDto>(`${this.baseUrl}/${id}/cerrar`, dto);
  }
}
