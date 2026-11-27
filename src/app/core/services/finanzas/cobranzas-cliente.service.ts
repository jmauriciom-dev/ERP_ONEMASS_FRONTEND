import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  AplicacionCobranzaDto,
  AplicarCobranzaDto,
  AplicarCobranzaResponseDto,
  CobranzaClienteDetalleDto,
  CobranzaClienteListaDto,
  ConfirmarCobranzaDto,
  ConfirmarCobranzaResponseDto,
  CrearCobranzaClienteDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para Cobranzas a Clientes (Fase 2).
 * Endpoints contractuales:
 * - GET /api/cobranzas
 * - GET /api/cobranzas/{id}
 * - GET /api/cobranzas/{id}/aplicaciones
 * - POST /api/cobranzas
 * - POST /api/cobranzas/{id}/confirmar
 * - POST /api/cobranzas/{id}/aplicar
 */
@Injectable({
  providedIn: 'root',
})
export class CobranzasClienteService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/cobranzas`;

  listar(sucursalId?: number | null): Observable<CobranzaClienteListaDto[]> {
    let params = new HttpParams();
    if (sucursalId !== null && sucursalId !== undefined && Number(sucursalId) > 0) {
      params = params.set('sucursalId', String(Number(sucursalId)));
    }
    return this.http.get<CobranzaClienteListaDto[]>(this.url, { params });
  }

  obtenerPorId(id: number): Observable<CobranzaClienteDetalleDto> {
    return this.http.get<CobranzaClienteDetalleDto>(`${this.url}/${id}`);
  }

  obtenerAplicaciones(id: number): Observable<AplicacionCobranzaDto[]> {
    return this.http.get<AplicacionCobranzaDto[]>(`${this.url}/${id}/aplicaciones`);
  }

  registrar(dto: CrearCobranzaClienteDto): Observable<CobranzaClienteDetalleDto> {
    // Payload estrictamente contractual: nunca enviar cuentaContableId ni IDs de usuario
    const payload: CrearCobranzaClienteDto = {
      clienteId: dto.clienteId,
      sucursalId: dto.sucursalId,
      sucursalContableId: dto.sucursalContableId,
      monedaCodigo: dto.monedaCodigo.trim().toUpperCase(),
      importeRecibido: dto.importeRecibido,
      medioPagoCodigo: dto.medioPagoCodigo.trim().toUpperCase(),
      cuentaBancariaId: dto.cuentaBancariaId,
      referencia: dto.referencia.trim().toUpperCase(),
      observacion: dto.observacion?.trim() || null,
    };

    return this.http
      .post<CobranzaClienteDetalleDto>(this.url, payload, { observe: 'response' })
      .pipe(
        map((resp: HttpResponse<CobranzaClienteDetalleDto>) => {
          const body = resp.body as CobranzaClienteDetalleDto;
          const tipoResultado =
            body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO');
          return { ...body, tipoResultado };
        }),
      );
  }

  confirmar(id: number, dto: ConfirmarCobranzaDto): Observable<ConfirmarCobranzaResponseDto> {
    const payload: ConfirmarCobranzaDto = {
      rowVersion: dto.rowVersion,
      observacion: dto.observacion?.trim() || null,
    };

    return this.http
      .post<ConfirmarCobranzaResponseDto>(`${this.url}/${id}/confirmar`, payload, {
        observe: 'response',
      })
      .pipe(
        map((resp: HttpResponse<ConfirmarCobranzaResponseDto>) => {
          const body = resp.body as ConfirmarCobranzaResponseDto;
          const tipoResultado =
            body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO');
          return { ...body, tipoResultado };
        }),
      );
  }

  aplicar(id: number, dto: AplicarCobranzaDto): Observable<AplicarCobranzaResponseDto> {
    const payload: AplicarCobranzaDto = {
      rowVersionCobranza: dto.rowVersionCobranza,
      aplicaciones: dto.aplicaciones.map((a) => ({
        cuentaPorCobrarId: a.cuentaPorCobrarId,
        cuotaCuentaPorCobrarId: a.cuotaCuentaPorCobrarId,
        importeAplicado: a.importeAplicado,
        rowVersionCuentaPorCobrar: a.rowVersionCuentaPorCobrar,
      })),
    };

    return this.http
      .post<AplicarCobranzaResponseDto>(`${this.url}/${id}/aplicar`, payload, {
        observe: 'response',
      })
      .pipe(
        map((resp: HttpResponse<AplicarCobranzaResponseDto>) => {
          const body = resp.body as AplicarCobranzaResponseDto;
          const tipoResultado =
            body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO');
          return { ...body, tipoResultado };
        }),
      );
  }
}
