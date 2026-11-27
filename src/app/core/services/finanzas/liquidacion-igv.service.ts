import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActualizarParametrizacionIgvDto,
  ArchivoDescargadoFase5Dto,
  DocumentoIgvDetalleDto,
  GenerarLiquidacionIgvRequestDto,
  GuardarParametrizacionIgvDto,
  LiquidacionIgvFiltroDto,
  LiquidacionMensualIgvDto,
  ParametrizacionIgvDto,
  PrevalidacionLiquidacionIgvDto,
  ReabrirLiquidacionIgvRequestDto,
  ReversarLiquidacionIgvRequestDto,
  SimulacionLiquidacionIgvDto,
  SimulacionLiquidacionIgvRequestDto,
} from '../../models/finanzas';
import { extraerNombreArchivoFase5 } from '../../../shared/utils/contabilidad-fase5.util';

@Injectable({
  providedIn: 'root',
})
export class LiquidacionIgvService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contabilidad/igv`;

  listarParametrizaciones(): Observable<ParametrizacionIgvDto[]> {
    return this.http.get<ParametrizacionIgvDto[]>(`${this.url}/parametrizaciones`);
  }

  obtenerParametrizacionPorId(id: number): Observable<ParametrizacionIgvDto> {
    return this.http.get<ParametrizacionIgvDto>(`${this.url}/parametrizaciones/${id}`);
  }

  crearParametrizacion(dto: GuardarParametrizacionIgvDto): Observable<ParametrizacionIgvDto> {
    return this.http.post<ParametrizacionIgvDto>(`${this.url}/parametrizaciones`, dto);
  }

  actualizarParametrizacion(
    id: number,
    dto: ActualizarParametrizacionIgvDto,
  ): Observable<ParametrizacionIgvDto> {
    return this.http.put<ParametrizacionIgvDto>(`${this.url}/parametrizaciones/${id}`, dto);
  }

  obtenerPrevalidacion(
    anio: number,
    mes: number,
    sucursalId?: number | null,
  ): Observable<PrevalidacionLiquidacionIgvDto> {
    let params = new HttpParams().set('anio', String(anio)).set('mes', String(mes));
    if (sucursalId !== null && sucursalId !== undefined && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<PrevalidacionLiquidacionIgvDto>(`${this.url}/prevalidacion`, { params });
  }

  simular(dto: SimulacionLiquidacionIgvRequestDto): Observable<SimulacionLiquidacionIgvDto> {
    return this.http.post<SimulacionLiquidacionIgvDto>(`${this.url}/simular`, dto);
  }

  listarLiquidaciones(filtro: LiquidacionIgvFiltroDto = {}): Observable<LiquidacionMensualIgvDto[]> {
    let params = new HttpParams();
    if (filtro.anio !== null && filtro.anio !== undefined && filtro.anio > 0) {
      params = params.set('anio', String(filtro.anio));
    }
    if (filtro.sucursalId !== null && filtro.sucursalId !== undefined && filtro.sucursalId > 0) {
      params = params.set('sucursalId', String(filtro.sucursalId));
    }
    if (filtro.estado?.trim()) {
      params = params.set('estado', filtro.estado.trim());
    }
    return this.http.get<LiquidacionMensualIgvDto[]>(`${this.url}/liquidaciones`, { params });
  }

  obtenerLiquidacionPorId(id: number): Observable<LiquidacionMensualIgvDto> {
    return this.http.get<LiquidacionMensualIgvDto>(`${this.url}/liquidaciones/${id}`);
  }

  generarLiquidacion(dto: GenerarLiquidacionIgvRequestDto): Observable<LiquidacionMensualIgvDto> {
    return this.http.post<LiquidacionMensualIgvDto>(`${this.url}/liquidaciones`, dto);
  }

  listarDocumentosIncluidos(id: number): Observable<DocumentoIgvDetalleDto[]> {
    return this.http.get<DocumentoIgvDetalleDto[]>(
      `${this.url}/liquidaciones/${id}/documentos-incluidos`,
    );
  }

  listarDocumentosObservados(id: number): Observable<DocumentoIgvDetalleDto[]> {
    return this.http.get<DocumentoIgvDetalleDto[]>(
      `${this.url}/liquidaciones/${id}/documentos-observados`,
    );
  }

  cerrar(
    id: number,
    rowVersion: string,
    observacion?: string | null,
  ): Observable<LiquidacionMensualIgvDto> {
    return this.http.post<LiquidacionMensualIgvDto>(`${this.url}/liquidaciones/${id}/cerrar`, {
      rowVersion,
      observacion: observacion?.trim() || null,
    });
  }

  reabrir(
    id: number,
    dto: ReabrirLiquidacionIgvRequestDto,
  ): Observable<LiquidacionMensualIgvDto> {
    return this.http.post<LiquidacionMensualIgvDto>(`${this.url}/liquidaciones/${id}/reabrir`, dto);
  }

  generarAsiento(
    id: number,
    rowVersion?: string | null,
  ): Observable<LiquidacionMensualIgvDto & { tipoResultado?: string; mensaje?: string }> {
    const body = rowVersion?.trim() ? { rowVersion: rowVersion.trim() } : {};
    return this.http
      .post<LiquidacionMensualIgvDto & { tipoResultado?: string; mensaje?: string }>(
        `${this.url}/liquidaciones/${id}/asiento`,
        body,
        { observe: 'response' },
      )
      .pipe(
        map((resp) => {
          const out = resp.body!;
          return {
            ...out,
            tipoResultado: out.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO'),
          };
        }),
      );
  }

  revertir(
    id: number,
    dto: ReversarLiquidacionIgvRequestDto,
  ): Observable<LiquidacionMensualIgvDto> {
    return this.http.post<LiquidacionMensualIgvDto>(
      `${this.url}/liquidaciones/${id}/revertir`,
      dto,
    );
  }

  exportarCsv(id: number): Observable<ArchivoDescargadoFase5Dto> {
    return this.http
      .get(`${this.url}/liquidaciones/${id}/exportar`, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((resp: HttpResponse<Blob>) => ({
          blob: resp.body ?? new Blob([], { type: 'text/csv; charset=utf-8' }),
          nombreArchivo: extraerNombreArchivoFase5(
            resp.headers.get('Content-Disposition'),
            `liquidacion-igv-${id}.csv`,
          ),
        })),
      );
  }
}
