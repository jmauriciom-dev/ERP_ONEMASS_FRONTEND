import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import { AsientoTesoreriaRespuestaDto } from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class ContabilidadFase3Service {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/asientos-contables`;

  generarAsientoIngreso(ingresoTesoreriaId: number): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(`${this.url}/ingreso-tesoreria/${ingresoTesoreriaId}`);
  }

  generarAsientoEgreso(egresoTesoreriaId: number): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(`${this.url}/egreso-tesoreria/${egresoTesoreriaId}`);
  }

  generarAsientoDiferenciaCaja(cajaSesionId: number): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(`${this.url}/cierre-caja-diferencia/${cajaSesionId}`);
  }

  generarAsientoRendicionFondo(rendicionFondoFijoId: number): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(`${this.url}/rendicion-fondo/${rendicionFondoFijoId}`);
  }

  generarAsientoReposicionFondo(reposicionFondoFijoId: number): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(`${this.url}/reposicion-fondo/${reposicionFondoFijoId}`);
  }

  generarAsientoTransferenciaBancaria(
    transferenciaBancariaId: number,
  ): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(
      `${this.url}/transferencia-bancaria/${transferenciaBancariaId}`,
    );
  }

  generarAsientoComisionBancaria(comisionBancariaId: number): Observable<AsientoTesoreriaRespuestaDto> {
    return this.ejecutarPostIdempotente(`${this.url}/comision-bancaria/${comisionBancariaId}`);
  }

  private ejecutarPostIdempotente(endpoint: string): Observable<AsientoTesoreriaRespuestaDto> {
    return this.http
      .post<AsientoTesoreriaRespuestaDto>(endpoint, {}, { observe: 'response' })
      .pipe(
        map((resp: HttpResponse<AsientoTesoreriaRespuestaDto>) => {
          const body = resp.body as AsientoTesoreriaRespuestaDto;
          const tipoResultado =
            body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO');
          return { ...body, tipoResultado };
        }),
      );
  }
}
