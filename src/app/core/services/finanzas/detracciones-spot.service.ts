import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActualizarParametrizacionDetraccionDto,
  AplicarDetraccionRequestDto,
  ArchivoDescargadoFase5Dto,
  CalcularDetraccionIndividualRequestDto,
  DetraccionFiltroDto,
  DetraccionMasivaRequestDto,
  DetraccionMasivaRespuestaDto,
  DetraccionSpotDto,
  GuardarParametrizacionDetraccionDto,
  OperacionSujetaDetraccionDto,
  ParametrizacionDetraccionDto,
  RegistrarDepositoDetraccionRequestDto,
  ReversarNotaRequestDto,
  SimulacionDetraccionRequestDto,
  SimulacionDetraccionRespuestaDto,
} from '../../models/finanzas';
import { extraerNombreArchivoFase5 } from '../../../shared/utils/contabilidad-fase5.util';

@Injectable({
  providedIn: 'root',
})
export class DetraccionesSpotService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contabilidad/detracciones`;

  listarParametrizaciones(): Observable<ParametrizacionDetraccionDto[]> {
    return this.http.get<ParametrizacionDetraccionDto[]>(`${this.url}/parametrizaciones`);
  }

  obtenerParametrizacionPorId(id: number): Observable<ParametrizacionDetraccionDto> {
    return this.http.get<ParametrizacionDetraccionDto>(`${this.url}/parametrizaciones/${id}`);
  }

  crearParametrizacion(
    dto: GuardarParametrizacionDetraccionDto,
  ): Observable<ParametrizacionDetraccionDto> {
    return this.http.post<ParametrizacionDetraccionDto>(`${this.url}/parametrizaciones`, dto);
  }

  actualizarParametrizacion(
    id: number,
    dto: ActualizarParametrizacionDetraccionDto,
  ): Observable<ParametrizacionDetraccionDto> {
    return this.http.put<ParametrizacionDetraccionDto>(`${this.url}/parametrizaciones/${id}`, dto);
  }

  listarOperacionesSujetas(filtro: {
    anio?: number | null;
    mes?: number | null;
    ambito?: string | null;
    importeMinimo?: number | null;
    sucursalId?: number | null;
  }): Observable<OperacionSujetaDetraccionDto[]> {
    let params = new HttpParams();
    params = this.setNumero(params, 'anio', filtro.anio);
    params = this.setNumero(params, 'mes', filtro.mes);
    params = this.setTexto(params, 'ambito', filtro.ambito);
    params = this.setNumero(params, 'importeMinimo', filtro.importeMinimo);
    params = this.setNumero(params, 'sucursalId', filtro.sucursalId);
    return this.http.get<OperacionSujetaDetraccionDto[]>(`${this.url}/operaciones-sujetas`, {
      params,
    });
  }

  simular(dto: SimulacionDetraccionRequestDto): Observable<SimulacionDetraccionRespuestaDto> {
    return this.http.post<SimulacionDetraccionRespuestaDto>(`${this.url}/simular`, dto);
  }

  calcularIndividual(dto: CalcularDetraccionIndividualRequestDto): Observable<DetraccionSpotDto> {
    return this.http.post<DetraccionSpotDto>(`${this.url}/calcular`, dto);
  }

  generarMasiva(dto: DetraccionMasivaRequestDto): Observable<DetraccionMasivaRespuestaDto> {
    return this.http.post<DetraccionMasivaRespuestaDto>(`${this.url}/masiva`, dto);
  }

  registrarDeposito(
    id: number,
    dto: RegistrarDepositoDetraccionRequestDto,
  ): Observable<DetraccionSpotDto> {
    return this.http.post<DetraccionSpotDto>(`${this.url}/${id}/deposito`, dto);
  }

  aplicar(id: number, dto: AplicarDetraccionRequestDto): Observable<DetraccionSpotDto> {
    return this.http.post<DetraccionSpotDto>(`${this.url}/${id}/aplicar`, dto);
  }

  contabilizar(
    id: number,
    rowVersion?: string | null,
  ): Observable<DetraccionSpotDto & { tipoResultado?: string; mensaje?: string }> {
    const body = rowVersion?.trim() ? { rowVersion: rowVersion.trim() } : {};
    return this.http
      .post<DetraccionSpotDto & { tipoResultado?: string; mensaje?: string }>(
        `${this.url}/${id}/contabilizar`,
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

  reversar(id: number, dto: ReversarNotaRequestDto): Observable<DetraccionSpotDto> {
    return this.http.post<DetraccionSpotDto>(`${this.url}/${id}/reversar`, dto);
  }

  listarPendientes(filtro: DetraccionFiltroDto = {}): Observable<DetraccionSpotDto[]> {
    return this.http.get<DetraccionSpotDto[]>(`${this.url}/pendientes`, {
      params: this.construirParamsFiltro(filtro),
    });
  }

  listarHistorial(filtro: DetraccionFiltroDto = {}): Observable<DetraccionSpotDto[]> {
    return this.http.get<DetraccionSpotDto[]>(`${this.url}/historial`, {
      params: this.construirParamsFiltro(filtro),
    });
  }

  obtenerPorId(id: number): Observable<DetraccionSpotDto> {
    return this.http.get<DetraccionSpotDto>(`${this.url}/${id}`);
  }

  exportarCsv(filtro: DetraccionFiltroDto = {}): Observable<ArchivoDescargadoFase5Dto> {
    return this.http
      .get(`${this.url}/exportar`, {
        params: this.construirParamsFiltro(filtro),
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((resp: HttpResponse<Blob>) => ({
          blob: resp.body ?? new Blob([], { type: 'text/csv; charset=utf-8' }),
          nombreArchivo: extraerNombreArchivoFase5(
            resp.headers.get('Content-Disposition'),
            'detracciones-spot.csv',
          ),
        })),
      );
  }

  private construirParamsFiltro(filtro: DetraccionFiltroDto): HttpParams {
    let params = new HttpParams();
    params = this.setTexto(params, 'ambito', filtro.ambito);
    params = this.setTexto(params, 'estado', filtro.estado);
    params = this.setNumero(params, 'anio', filtro.anio);
    params = this.setNumero(params, 'mes', filtro.mes);
    params = this.setNumero(params, 'clienteId', filtro.clienteId);
    params = this.setNumero(params, 'proveedorId', filtro.proveedorId);
    params = this.setTexto(params, 'serieNumero', filtro.serieNumero);
    params = this.setTexto(params, 'codigoBienServicio', filtro.codigoBienServicio);
    params = this.setTexto(params, 'fechaDepositoDesde', filtro.fechaDepositoDesde);
    params = this.setTexto(params, 'fechaDepositoHasta', filtro.fechaDepositoHasta);
    params = this.setNumero(params, 'sucursalId', filtro.sucursalId);
    return params;
  }

  private setTexto(params: HttpParams, key: string, valor: string | null | undefined): HttpParams {
    if (typeof valor === 'string' && valor.trim().length > 0) {
      return params.set(key, valor.trim());
    }
    return params;
  }

  private setNumero(params: HttpParams, key: string, valor: number | null | undefined): HttpParams {
    if (valor !== null && valor !== undefined && Number.isFinite(Number(valor)) && Number(valor) > 0) {
      return params.set(key, String(Number(valor)));
    }
    return params;
  }
}
