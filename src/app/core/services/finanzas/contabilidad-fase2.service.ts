import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  AsientoOperacionFase2ResponseDto,
  GenerarAsientoCobranzaResponseDto,
  GenerarCostoVentaResponseDto,
  GenerarDestinoCompraResponseDto,
  GenerarReconocimientoVentaResponseDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para generación de asientos contables de Fase 2 (Motor Contable Central).
 * Endpoints contractuales (§10):
 * - POST /api/asientos-contables/reconocimiento-venta/{comprobanteVentaId}
 * - POST /api/asientos-contables/costo-venta/{ventaId}
 * - POST /api/asientos-contables/destino-compra/{comprobanteProveedorId}
 * - POST /api/asientos-contables/cobranza/{cobranzaClienteId}
 */
@Injectable({
  providedIn: 'root',
})
export class ContabilidadFase2Service {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/asientos-contables`;

  generarReconocimientoVenta(
    comprobanteVentaId: number,
  ): Observable<GenerarReconocimientoVentaResponseDto> {
    return this.ejecutarPostIdempotente<GenerarReconocimientoVentaResponseDto>(
      `${this.url}/reconocimiento-venta/${comprobanteVentaId}`,
    );
  }

  generarCostoVenta(ventaId: number): Observable<GenerarCostoVentaResponseDto> {
    return this.ejecutarPostIdempotente<GenerarCostoVentaResponseDto>(
      `${this.url}/costo-venta/${ventaId}`,
    );
  }

  generarDestinoCompra(
    comprobanteProveedorId: number,
  ): Observable<GenerarDestinoCompraResponseDto> {
    return this.ejecutarPostIdempotente<GenerarDestinoCompraResponseDto>(
      `${this.url}/destino-compra/${comprobanteProveedorId}`,
    );
  }

  generarAsientoCobranza(
    cobranzaClienteId: number,
  ): Observable<GenerarAsientoCobranzaResponseDto> {
    return this.ejecutarPostIdempotente<GenerarAsientoCobranzaResponseDto>(
      `${this.url}/cobranza/${cobranzaClienteId}`,
    );
  }

  private ejecutarPostIdempotente<T extends AsientoOperacionFase2ResponseDto>(
    endpoint: string,
  ): Observable<T> {
    return this.http.post<T>(endpoint, {}, { observe: 'response' }).pipe(
      map((resp: HttpResponse<T>) => {
        const body = resp.body as T;
        const tipoResultado =
          body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO');
        return { ...body, tipoResultado };
      }),
    );
  }
}
