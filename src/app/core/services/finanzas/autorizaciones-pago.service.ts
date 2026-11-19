import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AutorizacionPagoDto,
  DecidirAutorizacionPagoDto,
  DecisionAutorizacionPagoRespuestaDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class AutorizacionesPagoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/programaciones-pago`;

  listarPorProgramacion(programacionId: number): Observable<AutorizacionPagoDto[]> {
    return this.http.get<AutorizacionPagoDto[]>(`${this.baseUrl}/${programacionId}/autorizaciones`);
  }

  decidir(
    programacionId: number,
    autorizacionId: number,
    dto: DecidirAutorizacionPagoDto,
  ): Observable<DecisionAutorizacionPagoRespuestaDto> {
    return this.http.patch<DecisionAutorizacionPagoRespuestaDto>(
      `${this.baseUrl}/${programacionId}/autorizaciones/${autorizacionId}/decision`,
      dto,
    );
  }
}
