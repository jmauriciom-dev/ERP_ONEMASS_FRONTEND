import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AsientoContableConsultaDto,
  ContabilizarAsientoDto,
  ContabilizarAsientoRespuestaDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class AsientosContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/asientos-contables`;

  obtenerPorId(id: number): Observable<AsientoContableConsultaDto> {
    return this.http.get<AsientoContableConsultaDto>(`${this.url}/${id}`);
  }

  contabilizar(
    id: number,
    dto: ContabilizarAsientoDto,
  ): Observable<ContabilizarAsientoRespuestaDto> {
    return this.http.post<ContabilizarAsientoRespuestaDto>(
      `${this.url}/${id}/contabilizar`,
      dto,
    );
  }
}
