import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ArchivoCsvDescargadoDto,
  EstadoResultadosDto,
  EstadoResultadosFiltroDto,
  EstadoSituacionFinancieraDto,
  EstadoSituacionFinancieraFiltroDto,
  FlujoEfectivoDto,
  FlujoEfectivoFiltroDto,
} from '../../models/finanzas';
import {
  extraerNombreArchivoContentDisposition,
  normalizarPeriodoConEjercicio,
} from '../../../shared/utils/estados-financieros.util';

@Injectable({
  providedIn: 'root',
})
export class EstadosFinancierosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contabilidad`;

  consultarEstadoSituacionFinanciera(
    filtro: EstadoSituacionFinancieraFiltroDto = {},
  ): Observable<EstadoSituacionFinancieraDto> {
    return this.http.get<EstadoSituacionFinancieraDto>(`${this.url}/estado-situacion-financiera`, {
      params: this.construirParamsSituacion(filtro),
    });
  }

  exportarEstadoSituacionFinancieraCsv(
    filtro: EstadoSituacionFinancieraFiltroDto = {},
  ): Observable<ArchivoCsvDescargadoDto> {
    return this.http
      .get(`${this.url}/estado-situacion-financiera/exportar`, {
        params: this.construirParamsSituacion(filtro),
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((resp) =>
          this.mapearArchivoCsv(resp, 'estado-situacion-financiera.csv'),
        ),
      );
  }

  consultarEstadoResultados(
    filtro: EstadoResultadosFiltroDto = {},
  ): Observable<EstadoResultadosDto> {
    return this.http.get<EstadoResultadosDto>(`${this.url}/estado-resultados`, {
      params: this.construirParamsResultados(filtro),
    });
  }

  exportarEstadoResultadosCsv(
    filtro: EstadoResultadosFiltroDto = {},
  ): Observable<ArchivoCsvDescargadoDto> {
    return this.http
      .get(`${this.url}/estado-resultados/exportar`, {
        params: this.construirParamsResultados(filtro),
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(map((resp) => this.mapearArchivoCsv(resp, 'estado-resultados.csv')));
  }

  consultarFlujoEfectivo(filtro: FlujoEfectivoFiltroDto = {}): Observable<FlujoEfectivoDto> {
    return this.http.get<FlujoEfectivoDto>(`${this.url}/flujo-efectivo`, {
      params: this.construirParamsFlujo(filtro),
    });
  }

  exportarFlujoEfectivoCsv(
    filtro: FlujoEfectivoFiltroDto = {},
  ): Observable<ArchivoCsvDescargadoDto> {
    return this.http
      .get(`${this.url}/flujo-efectivo/exportar`, {
        params: this.construirParamsFlujo(filtro),
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(map((resp) => this.mapearArchivoCsv(resp, 'flujo-efectivo.csv')));
  }

  private mapearArchivoCsv(
    resp: HttpResponse<Blob>,
    nombrePorDefecto: string,
  ): ArchivoCsvDescargadoDto {
    const contentDisposition = resp.headers.get('Content-Disposition');
    return {
      blob: resp.body ?? new Blob([], { type: 'text/csv; charset=utf-8' }),
      nombreArchivo: extraerNombreArchivoContentDisposition(
        contentDisposition,
        nombrePorDefecto,
      ),
    };
  }

  private construirParamsSituacion(filtro: EstadoSituacionFinancieraFiltroDto): HttpParams {
    let params = new HttpParams();
    params = this.agregarTexto(params, 'fechaCorte', filtro.fechaCorte);
    params = this.agregarNumero(params, 'ejercicio', filtro.ejercicio);
    params = this.agregarNumero(params, 'sucursalId', filtro.sucursalId);
    params = this.agregarTexto(params, 'monedaCodigo', filtro.monedaCodigo);
    return params;
  }

  private construirParamsResultados(filtro: EstadoResultadosFiltroDto): HttpParams {
    let params = new HttpParams();
    params = this.agregarNumero(params, 'ejercicio', filtro.ejercicio);
    params = this.agregarTexto(
      params,
      'periodo',
      normalizarPeriodoConEjercicio(filtro.ejercicio, filtro.periodo),
    );
    params = this.agregarTexto(params, 'fechaDesde', filtro.fechaDesde);
    params = this.agregarTexto(params, 'fechaHasta', filtro.fechaHasta);
    params = this.agregarNumero(params, 'sucursalId', filtro.sucursalId);
    params = this.agregarNumero(params, 'centroCostoId', filtro.centroCostoId);
    params = this.agregarTexto(params, 'monedaCodigo', filtro.monedaCodigo);
    return params;
  }

  private construirParamsFlujo(filtro: FlujoEfectivoFiltroDto): HttpParams {
    let params = new HttpParams();
    params = this.agregarNumero(params, 'ejercicio', filtro.ejercicio);
    params = this.agregarTexto(
      params,
      'periodo',
      normalizarPeriodoConEjercicio(filtro.ejercicio, filtro.periodo),
    );
    params = this.agregarTexto(params, 'fechaDesde', filtro.fechaDesde);
    params = this.agregarTexto(params, 'fechaHasta', filtro.fechaHasta);
    params = this.agregarNumero(params, 'sucursalId', filtro.sucursalId);
    params = this.agregarTexto(params, 'monedaCodigo', filtro.monedaCodigo);
    return params;
  }

  private agregarTexto(params: HttpParams, key: string, valor: string | null | undefined): HttpParams {
    if (typeof valor === 'string' && valor.trim().length > 0) {
      return params.set(key, valor.trim());
    }
    return params;
  }

  private agregarNumero(params: HttpParams, key: string, valor: number | null | undefined): HttpParams {
    if (valor !== null && valor !== undefined && Number.isFinite(Number(valor)) && Number(valor) > 0) {
      return params.set(key, String(Number(valor)));
    }
    return params;
  }
}
