import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  EjecucionOrdenPagoRespuestaDto,
  EjecutarOrdenPagoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class OrdenesPagoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/ordenes-pago`;

  ejecutar(
    ordenPagoId: number,
    dto: EjecutarOrdenPagoDto,
  ): Observable<EjecucionOrdenPagoRespuestaDto> {
    const dtoNormalizado: EjecutarOrdenPagoDto = {
      ...dto,
      referenciaBancaria: dto.referenciaBancaria ? dto.referenciaBancaria.trim().toUpperCase() : '',
    };
    return this.http.post<EjecucionOrdenPagoRespuestaDto>(
      `${this.url}/${ordenPagoId}/ejecutar`,
      dtoNormalizado,
    );
  }
}
