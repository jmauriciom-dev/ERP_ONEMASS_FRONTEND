import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { PaginaResultado } from '../../models/planeamiento/dataset-logistico';
import {
  AlgoritmoOpcion,
  ModeloDemanda,
  ModeloDemandaGuardar,
  PronosticoDemanda,
} from '../../models/planeamiento/modelo-demanda';

@Injectable({
  providedIn: 'root',
})
export class ModeloDemandaService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/modelos")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/modelos`;

  getModelos(cicloId?: number): Observable<ModeloDemanda[]> {
    let params = new HttpParams();
    if (cicloId) {
      params = params.set('cicloId', cicloId);
    }
    return this.http.get<ModeloDemanda[]>(this.url, { params });
  }

  getModelo(id: number): Observable<ModeloDemanda> {
    return this.http.get<ModeloDemanda>(`${this.url}/${id}`);
  }

  getAlgoritmos(): Observable<AlgoritmoOpcion[]> {
    return this.http.get<AlgoritmoOpcion[]>(`${this.url}/algoritmos`);
  }

  crearModelo(modelo: ModeloDemandaGuardar): Observable<ModeloDemanda> {
    return this.http.post<ModeloDemanda>(this.url, modelo);
  }

  getPronosticos(
    id: number,
    pagina: number,
    tamano: number,
  ): Observable<PaginaResultado<PronosticoDemanda>> {
    const params = new HttpParams().set('pagina', pagina).set('tamano', tamano);
    return this.http.get<PaginaResultado<PronosticoDemanda>>(`${this.url}/${id}/pronosticos`, {
      params,
    });
  }
}
