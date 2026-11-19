import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { PaginaResultado } from '../../models/planeamiento/dataset-logistico';
import {
  ClasificacionAbc,
  ClasificacionAbcResumen,
  CriterioAbcOpcion,
  GenerarClasificacionAbc,
} from '../../models/planeamiento/clasificacion-abc';

@Injectable({
  providedIn: 'root',
})
export class ClasificacionAbcService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/abc")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/abc`;

  getCriterios(): Observable<CriterioAbcOpcion[]> {
    return this.http.get<CriterioAbcOpcion[]>(`${this.url}/criterios`);
  }

  getResumen(cicloId: number): Observable<ClasificacionAbcResumen> {
    return this.http.get<ClasificacionAbcResumen>(`${this.url}/ciclo/${cicloId}/resumen`);
  }

  getClasificacion(
    cicloId: number,
    pagina: number,
    tamano: number,
    claseId?: number,
    soloBajaRotacion?: boolean,
  ): Observable<PaginaResultado<ClasificacionAbc>> {
    let params = new HttpParams().set('pagina', pagina).set('tamano', tamano);

    if (claseId) {
      params = params.set('claseId', claseId);
    }
    if (soloBajaRotacion) {
      params = params.set('soloBajaRotacion', true);
    }

    return this.http.get<PaginaResultado<ClasificacionAbc>>(`${this.url}/ciclo/${cicloId}`, {
      params,
    });
  }

  generar(cuerpo: GenerarClasificacionAbc): Observable<ClasificacionAbcResumen> {
    return this.http.post<ClasificacionAbcResumen>(`${this.url}/generar`, cuerpo);
  }
}
