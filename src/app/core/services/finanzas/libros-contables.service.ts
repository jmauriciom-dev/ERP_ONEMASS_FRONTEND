import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  BalanceComprobacionConsultaDto,
  BalanceComprobacionDto,
  LibroDiarioConsultaDto,
  LibroDiarioPaginadoDto,
  LibroMayorConsultaDto,
  LibroMayorRespuestaDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para Libros Contables y Exportaciones CSV (§4 del contrato).
 * Endpoints contractuales:
 * - GET /api/contabilidad/libro-diario
 * - GET /api/contabilidad/libro-diario/exportar
 * - GET /api/contabilidad/libro-mayor
 * - GET /api/contabilidad/balance-comprobacion
 * - GET /api/contabilidad/balance-comprobacion/exportar
 */
@Injectable({
  providedIn: 'root',
})
export class LibrosContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/contabilidad`;

  consultarLibroDiario(filtros: LibroDiarioConsultaDto = {}): Observable<LibroDiarioPaginadoDto> {
    const params = this.construirParamsDiario(filtros);
    return this.http.get<LibroDiarioPaginadoDto>(`${this.url}/libro-diario`, { params });
  }

  exportarLibroDiarioCsv(filtros: LibroDiarioConsultaDto = {}): Observable<Blob> {
    const params = this.construirParamsDiario(filtros);
    return this.http.get(`${this.url}/libro-diario/exportar`, {
      params,
      responseType: 'blob',
    });
  }

  consultarLibroMayor(filtros: LibroMayorConsultaDto = {}): Observable<LibroMayorRespuestaDto> {
    let params = new HttpParams();
    params = this.agregarSiValido(params, 'cuentaCodigo', filtros.cuentaCodigo);
    params = this.agregarSiValido(params, 'cuentaDesde', filtros.cuentaDesde);
    params = this.agregarSiValido(params, 'cuentaHasta', filtros.cuentaHasta);
    params = this.agregarSiNumeroValido(params, 'ejercicio', filtros.ejercicio);
    params = this.agregarSiNumeroValido(params, 'periodo', filtros.periodo);
    params = this.agregarSiValido(params, 'fechaDesde', filtros.fechaDesde);
    params = this.agregarSiValido(params, 'fechaHasta', filtros.fechaHasta);
    params = this.agregarSiNumeroValido(params, 'sucursalId', filtros.sucursalId);
    params = this.agregarSiNumeroValido(params, 'centroCostoId', filtros.centroCostoId);
    params = this.agregarSiNumeroValido(params, 'terceroId', filtros.terceroId);
    params = this.agregarSiValido(params, 'monedaCodigo', filtros.monedaCodigo);
    return this.http.get<LibroMayorRespuestaDto>(`${this.url}/libro-mayor`, { params });
  }

  consultarBalanceComprobacion(
    filtros: BalanceComprobacionConsultaDto = {},
  ): Observable<BalanceComprobacionDto> {
    const params = this.construirParamsBalance(filtros);
    return this.http.get<BalanceComprobacionDto>(`${this.url}/balance-comprobacion`, { params });
  }

  exportarBalanceComprobacionCsv(filtros: BalanceComprobacionConsultaDto = {}): Observable<Blob> {
    const params = this.construirParamsBalance(filtros);
    return this.http.get(`${this.url}/balance-comprobacion/exportar`, {
      params,
      responseType: 'blob',
    });
  }

  private construirParamsDiario(filtros: LibroDiarioConsultaDto): HttpParams {
    let params = new HttpParams();
    params = this.agregarSiNumeroValido(params, 'ejercicio', filtros.ejercicio);
    params = this.agregarSiNumeroValido(params, 'periodo', filtros.periodo);
    params = this.agregarSiValido(params, 'fechaDesde', filtros.fechaDesde);
    params = this.agregarSiValido(params, 'fechaHasta', filtros.fechaHasta);
    params = this.agregarSiValido(params, 'tipoOperacion', filtros.tipoOperacion);
    params = this.agregarSiValido(params, 'numeroAsiento', filtros.numeroAsiento);
    params = this.agregarSiValido(params, 'documento', filtros.documento);
    params = this.agregarSiNumeroValido(params, 'terceroId', filtros.terceroId);
    params = this.agregarSiNumeroValido(params, 'sucursalId', filtros.sucursalId);
    params = this.agregarSiNumeroValido(params, 'centroCostoId', filtros.centroCostoId);
    params = this.agregarSiValido(params, 'cuentaCodigo', filtros.cuentaCodigo);
    params = this.agregarSiValido(params, 'monedaCodigo', filtros.monedaCodigo);
    params = this.agregarSiValido(params, 'estado', filtros.estado);
    params = this.agregarSiNumeroValido(params, 'pagina', filtros.pagina);
    params = this.agregarSiNumeroValido(params, 'tamanoPagina', filtros.tamanoPagina);
    return params;
  }

  private construirParamsBalance(filtros: BalanceComprobacionConsultaDto): HttpParams {
    let params = new HttpParams();
    params = this.agregarSiNumeroValido(params, 'ejercicio', filtros.ejercicio);
    params = this.agregarSiNumeroValido(params, 'periodo', filtros.periodo);
    params = this.agregarSiValido(params, 'fechaDesde', filtros.fechaDesde);
    params = this.agregarSiValido(params, 'fechaHasta', filtros.fechaHasta);
    params = this.agregarSiNumeroValido(params, 'nivel', filtros.nivel);
    params = this.agregarSiNumeroValido(params, 'sucursalId', filtros.sucursalId);
    params = this.agregarSiNumeroValido(params, 'centroCostoId', filtros.centroCostoId);
    params = this.agregarSiValido(params, 'monedaCodigo', filtros.monedaCodigo);
    if (filtros.soloConMovimiento !== null && filtros.soloConMovimiento !== undefined) {
      params = params.set('soloConMovimiento', String(filtros.soloConMovimiento));
    }
    return params;
  }

  private agregarSiValido(
    params: HttpParams,
    clave: string,
    valor: string | null | undefined,
  ): HttpParams {
    if (valor !== null && valor !== undefined && valor.trim().length > 0) {
      return params.set(clave, valor.trim());
    }
    return params;
  }

  private agregarSiNumeroValido(
    params: HttpParams,
    clave: string,
    valor: number | null | undefined,
  ): HttpParams {
    if (valor !== null && valor !== undefined && !isNaN(valor) && valor > 0) {
      return params.set(clave, String(valor));
    }
    return params;
  }
}
