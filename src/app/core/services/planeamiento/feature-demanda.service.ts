import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { PaginaResultado } from '../../models/planeamiento/dataset-logistico';
import { FeatureDemanda, FeatureDemandaResumen } from '../../models/planeamiento/feature-demanda';

@Injectable({
  providedIn: 'root',
})
export class FeatureDemandaService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/datasets/{datasetId}/features")] del backend
  private url(datasetId: number): string {
    return `${API_CONFIG.baseUrl}/planeamiento/datasets/${datasetId}/features`;
  }

  getResumen(datasetId: number): Observable<FeatureDemandaResumen> {
    return this.http.get<FeatureDemandaResumen>(`${this.url(datasetId)}/resumen`);
  }

  getFeatures(
    datasetId: number,
    pagina: number,
    tamano: number,
  ): Observable<PaginaResultado<FeatureDemanda>> {
    const params = new HttpParams().set('pagina', pagina).set('tamano', tamano);
    return this.http.get<PaginaResultado<FeatureDemanda>>(this.url(datasetId), { params });
  }
}
