import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  Observable,
  timeout
} from 'rxjs';

import {
  API_CONFIG
} from '../../../core/config/api.config';

import {
   ConsultaCuentaPorPagarRespuesta,
  GenerarCuentaPorPagarRespuesta,
  ValidacionTresVias
} from '../models/validacion-tres-vias';

@Injectable({
  providedIn: 'root',
})
export class ValidacionTresViasService {
  private readonly http = inject(HttpClient);

  private readonly url =
    `${API_CONFIG.baseUrl}/comprobantes-proveedor`;

  obtener(
    comprobanteProveedorId: number
  ): Observable<ValidacionTresVias> {
    return this.http
      .get<ValidacionTresVias>(
        `${this.url}/${comprobanteProveedorId}/validacion`
      )
      .pipe(
        timeout(30000)
      );
  }

  obtenerCuentaPorPagar(
  comprobanteProveedorId: number
): Observable<ConsultaCuentaPorPagarRespuesta> {
  return this.http
    .get<ConsultaCuentaPorPagarRespuesta>(
      `${this.url}/${comprobanteProveedorId}` +
      '/cuenta-por-pagar'
    )
    .pipe(
      timeout(30000)
    );
}
  ejecutar(
    comprobanteProveedorId: number
  ): Observable<ValidacionTresVias> {
    return this.http
      .post<ValidacionTresVias>(
        `${this.url}/${comprobanteProveedorId}/validar`,
        {}
      )
      .pipe(
        timeout(60000)
      );
  }

  generarCuentaPorPagar(
    comprobanteProveedorId: number
  ): Observable<GenerarCuentaPorPagarRespuesta> {
    return this.http
      .post<GenerarCuentaPorPagarRespuesta>(
        `${this.url}/${comprobanteProveedorId}` +
        '/generar-cuenta-por-pagar',
        {}
      )
      .pipe(
        timeout(60000)
      );
  }
}
