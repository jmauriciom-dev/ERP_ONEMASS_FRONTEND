import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { DimFecha } from '../../models/planeamiento/dim-fecha';

@Injectable({
  providedIn: 'root',
})
export class CalendarioAnaliticoService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/calendario")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/calendario`;

  getCalendario(anio: number): Observable<DimFecha[]> {
    return this.http.get<DimFecha[]>(`${this.url}/${anio}`);
  }
}
