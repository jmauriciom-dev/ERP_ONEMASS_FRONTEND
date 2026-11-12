import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, timeout } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import {
  AutorizacionPago,
  CrearProgramacionPagoRespuesta,
  CrearProgramacionPagoSolicitud,
  DecidirAutorizacionPagoSolicitud,
  DecisionAutorizacionPagoRespuesta,
  ProgramacionPagoDetalle,
  ProgramacionPagoLista
} from '../models/programacion-pago';

@Injectable({
  providedIn: 'root',
})
export class ProgramacionPagoService {
  private readonly http = inject(HttpClient);
  private readonly url =
    `${API_CONFIG.baseUrl}/programaciones-pago`;

  listar(): Observable<ProgramacionPagoLista[]> {
    return this.http
      .get<ProgramacionPagoLista[]>(this.url)
      .pipe(timeout(30000));
  }

  obtener(id: number): Observable<ProgramacionPagoDetalle> {
    return this.http
      .get<ProgramacionPagoDetalle>(`${this.url}/${id}`)
      .pipe(timeout(30000));
  }

  crear(
    solicitud: CrearProgramacionPagoSolicitud
  ): Observable<CrearProgramacionPagoRespuesta> {
    return this.http
      .post<CrearProgramacionPagoRespuesta>(this.url, solicitud)
      .pipe(timeout(60000));
  }

  enviarAAutorizacion(
    programacionPagoId: number
  ): Observable<void> {
    return this.http
      .post<void>(
        `${this.url}/${programacionPagoId}/enviar-autorizacion`,
        {}
      )
      .pipe(timeout(60000));
  }

  obtenerAutorizaciones(
    programacionPagoId: number
  ): Observable<AutorizacionPago[]> {
    return this.http
      .get<AutorizacionPago[]>(
        `${this.url}/${programacionPagoId}/autorizaciones`
      )
      .pipe(timeout(30000));
  }

  decidirAutorizacion(
    programacionPagoId: number,
    autorizacionPagoId: number,
    solicitud: DecidirAutorizacionPagoSolicitud
  ): Observable<DecisionAutorizacionPagoRespuesta> {
    return this.http
      .patch<DecisionAutorizacionPagoRespuesta>(
        `${this.url}/${programacionPagoId}/autorizaciones/` +
          `${autorizacionPagoId}/decision`,
        solicitud
      )
      .pipe(timeout(60000));
  }
}
