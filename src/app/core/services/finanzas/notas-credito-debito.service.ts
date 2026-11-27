import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActualizarNotaCreditoDebitoDto,
  AplicacionNotaCreditoDebitoDto,
  AplicarNotaCreditoDebitoRequestDto,
  ContabilizarNotaRespuestaDto,
  GuardarNotaCreditoDebitoDto,
  NotaCreditoDebitoDto,
  NotaCreditoDebitoFiltroDto,
  NotaCreditoDebitoPaginadoDto,
  ReversarNotaRequestDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class NotasCreditoDebitoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contabilidad/notas-credito-debito`;

  listar(filtro: NotaCreditoDebitoFiltroDto = {}): Observable<NotaCreditoDebitoPaginadoDto> {
    let params = new HttpParams();
    params = this.setTexto(params, 'ambito', filtro.ambito);
    params = this.setTexto(params, 'tipoNota', filtro.tipoNota);
    params = this.setTexto(params, 'estado', filtro.estado);
    params = this.setNumero(params, 'sucursalId', filtro.sucursalId);
    params = this.setNumero(params, 'clienteId', filtro.clienteId);
    params = this.setNumero(params, 'proveedorId', filtro.proveedorId);
    params = this.setNumero(params, 'comprobanteVentaOrigenId', filtro.comprobanteVentaOrigenId);
    params = this.setNumero(
      params,
      'comprobanteProveedorOrigenId',
      filtro.comprobanteProveedorOrigenId,
    );
    params = this.setTexto(params, 'fechaDesde', filtro.fechaDesde);
    params = this.setTexto(params, 'fechaHasta', filtro.fechaHasta);
    params = this.setTexto(params, 'serieNumero', filtro.serieNumero);
    params = this.setTexto(params, 'monedaCodigo', filtro.monedaCodigo);
    params = this.setNumero(params, 'pagina', filtro.pagina);
    params = this.setNumero(params, 'tamanoPagina', filtro.tamanoPagina);

    return this.http.get<NotaCreditoDebitoPaginadoDto>(this.url, { params });
  }

  obtenerPorId(id: number): Observable<NotaCreditoDebitoDto> {
    return this.http.get<NotaCreditoDebitoDto>(`${this.url}/${id}`);
  }

  crear(dto: GuardarNotaCreditoDebitoDto): Observable<NotaCreditoDebitoDto> {
    return this.http.post<NotaCreditoDebitoDto>(this.url, dto);
  }

  actualizar(id: number, dto: ActualizarNotaCreditoDebitoDto): Observable<NotaCreditoDebitoDto> {
    return this.http.put<NotaCreditoDebitoDto>(`${this.url}/${id}`, dto);
  }

  emitir(id: number, rowVersion: string): Observable<NotaCreditoDebitoDto> {
    return this.http.post<NotaCreditoDebitoDto>(`${this.url}/${id}/emitir`, { rowVersion });
  }

  aplicar(
    id: number,
    dto: AplicarNotaCreditoDebitoRequestDto,
  ): Observable<NotaCreditoDebitoDto> {
    return this.http.post<NotaCreditoDebitoDto>(`${this.url}/${id}/aplicar`, dto);
  }

  listarAplicaciones(id: number): Observable<AplicacionNotaCreditoDebitoDto[]> {
    return this.http.get<AplicacionNotaCreditoDebitoDto[]>(`${this.url}/${id}/aplicaciones`);
  }

  contabilizar(id: number, rowVersion?: string | null): Observable<ContabilizarNotaRespuestaDto> {
    const body = rowVersion?.trim() ? { rowVersion: rowVersion.trim() } : {};
    return this.http
      .post<ContabilizarNotaRespuestaDto>(`${this.url}/${id}/contabilizar`, body, {
        observe: 'response',
      })
      .pipe(
        map((resp: HttpResponse<ContabilizarNotaRespuestaDto>) => {
          const out = resp.body as ContabilizarNotaRespuestaDto;
          return {
            ...out,
            tipoResultado: out.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO'),
          };
        }),
      );
  }

  revertir(id: number, dto: ReversarNotaRequestDto): Observable<NotaCreditoDebitoDto> {
    return this.http.post<NotaCreditoDebitoDto>(`${this.url}/${id}/revertir`, dto);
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
