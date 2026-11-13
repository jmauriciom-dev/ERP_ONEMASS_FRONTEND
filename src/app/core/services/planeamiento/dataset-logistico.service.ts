import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import {
  CategoriaAlcance,
  DatasetLogistico,
  DatasetLogisticoGuardar,
  FactStockDiario,
  FactVentaDiaria,
  PaginaResultado,
} from '../../models/planeamiento/dataset-logistico';

@Injectable({
  providedIn: 'root',
})
export class DatasetLogisticoService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/datasets")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/datasets`;

  getDatasets(cicloId?: number): Observable<DatasetLogistico[]> {
    let params = new HttpParams();
    if (cicloId) {
      params = params.set('cicloId', cicloId);
    }
    return this.http.get<DatasetLogistico[]>(this.url, { params });
  }

  getDataset(id: number): Observable<DatasetLogistico> {
    return this.http.get<DatasetLogistico>(`${this.url}/${id}`);
  }

  getCategorias(): Observable<CategoriaAlcance[]> {
    return this.http.get<CategoriaAlcance[]>(`${this.url}/categorias`);
  }

  crearDataset(dataset: DatasetLogisticoGuardar): Observable<DatasetLogistico> {
    return this.http.post<DatasetLogistico>(this.url, dataset);
  }

  actualizarDataset(id: number, dataset: DatasetLogisticoGuardar): Observable<DatasetLogistico> {
    return this.http.put<DatasetLogistico>(`${this.url}/${id}`, dataset);
  }

  getVentas(id: number, pagina: number, tamano: number): Observable<PaginaResultado<FactVentaDiaria>> {
    const params = new HttpParams().set('pagina', pagina).set('tamano', tamano);
    return this.http.get<PaginaResultado<FactVentaDiaria>>(`${this.url}/${id}/ventas`, { params });
  }

  getStock(id: number, pagina: number, tamano: number): Observable<PaginaResultado<FactStockDiario>> {
    const params = new HttpParams().set('pagina', pagina).set('tamano', tamano);
    return this.http.get<PaginaResultado<FactStockDiario>>(`${this.url}/${id}/stock`, { params });
  }
}
