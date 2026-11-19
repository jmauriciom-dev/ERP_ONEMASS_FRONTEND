import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { PaginaResultado } from '../../models/planeamiento/dataset-logistico';
import {
  DecisionPoliticaStock,
  GenerarPoliticaStock,
  PoliticaStock,
  PoliticaStockDetalle,
} from '../../models/planeamiento/politica-stock';

@Injectable({
  providedIn: 'root',
})
export class PoliticaStockService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/politicas")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/politicas`;

  getPoliticasPorCiclo(cicloId: number): Observable<PoliticaStock[]> {
    return this.http.get<PoliticaStock[]>(`${this.url}/ciclo/${cicloId}`);
  }

  getPolitica(id: number): Observable<PoliticaStock> {
    return this.http.get<PoliticaStock>(`${this.url}/${id}`);
  }

  getDetalles(
    id: number,
    pagina: number,
    tamano: number,
    claseId?: number,
  ): Observable<PaginaResultado<PoliticaStockDetalle>> {
    let params = new HttpParams().set('pagina', pagina).set('tamano', tamano);

    if (claseId) {
      params = params.set('claseId', claseId);
    }

    return this.http.get<PaginaResultado<PoliticaStockDetalle>>(`${this.url}/${id}/detalles`, {
      params,
    });
  }

  generar(cuerpo: GenerarPoliticaStock): Observable<PoliticaStock> {
    return this.http.post<PoliticaStock>(`${this.url}/generar`, cuerpo);
  }

  enviar(id: number): Observable<PoliticaStock> {
    return this.http.post<PoliticaStock>(`${this.url}/${id}/enviar`, {});
  }

  aprobar(id: number, cuerpo: DecisionPoliticaStock): Observable<PoliticaStock> {
    return this.http.post<PoliticaStock>(`${this.url}/${id}/aprobar`, cuerpo);
  }

  devolver(id: number, cuerpo: DecisionPoliticaStock): Observable<PoliticaStock> {
    return this.http.post<PoliticaStock>(`${this.url}/${id}/devolver`, cuerpo);
  }
}
