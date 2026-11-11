import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import {
  CicloPlaneamiento,
  CicloPlaneamientoGuardar,
} from '../../models/planeamiento/ciclo-planeamiento';

@Injectable({
  providedIn: 'root',
})
export class CicloPlaneamientoService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/ciclos")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/ciclos`;

  getCiclos(): Observable<CicloPlaneamiento[]> {
    return this.http.get<CicloPlaneamiento[]>(this.url);
  }

  getCiclo(id: number): Observable<CicloPlaneamiento> {
    return this.http.get<CicloPlaneamiento>(`${this.url}/${id}`);
  }

  crearCiclo(ciclo: CicloPlaneamientoGuardar): Observable<CicloPlaneamiento> {
    return this.http.post<CicloPlaneamiento>(this.url, ciclo);
  }

  actualizarCiclo(id: number, ciclo: CicloPlaneamientoGuardar): Observable<CicloPlaneamiento> {
    return this.http.put<CicloPlaneamiento>(`${this.url}/${id}`, ciclo);
  }
}
