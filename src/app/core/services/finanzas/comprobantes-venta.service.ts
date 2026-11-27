import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  ComprobanteVentaDetalleDto,
  ComprobanteVentaListaDto,
  GenerarCuentaPorCobrarResponseDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para Comprobantes de Venta (Fase 2).
 * Endpoints contractuales:
 * - GET /api/comprobantes-venta
 * - GET /api/comprobantes-venta/{id}
 * - POST /api/comprobantes-venta/{id}/generar-cuenta-por-cobrar
 */
@Injectable({
  providedIn: 'root',
})
export class ComprobantesVentaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/comprobantes-venta`;

  listar(sucursalId?: number | null): Observable<ComprobanteVentaListaDto[]> {
    let params = new HttpParams();
    if (sucursalId !== null && sucursalId !== undefined && Number(sucursalId) > 0) {
      params = params.set('sucursalId', String(Number(sucursalId)));
    }
    return this.http.get<ComprobanteVentaListaDto[]>(this.url, { params });
  }

  obtenerPorId(id: number): Observable<ComprobanteVentaDetalleDto> {
    return this.http.get<ComprobanteVentaDetalleDto>(`${this.url}/${id}`);
  }

  generarCuentaPorCobrar(id: number): Observable<GenerarCuentaPorCobrarResponseDto> {
    // Body vacío según contrato §8.1: el servidor deriva clienteId, sucursalId, moneda e importe.
    return this.http
      .post<GenerarCuentaPorCobrarResponseDto>(
        `${this.url}/${id}/generar-cuenta-por-cobrar`,
        {},
        { observe: 'response' },
      )
      .pipe(
        map((resp: HttpResponse<GenerarCuentaPorCobrarResponseDto>) => {
          const body = resp.body as GenerarCuentaPorCobrarResponseDto;
          const tipoResultado =
            body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO');
          return { ...body, tipoResultado };
        }),
      );
  }
}
