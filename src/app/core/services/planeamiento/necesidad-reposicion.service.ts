import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { PaginaResultado } from '../../models/planeamiento/dataset-logistico';
import {
  AlmacenNecesidad,
  CalcularNecesidades,
  NecesidadReposicion,
  NecesidadReposicionResumen,
} from '../../models/planeamiento/necesidad-reposicion';

@Injectable({
  providedIn: 'root',
})
export class NecesidadReposicionService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/necesidades")] del backend
  private readonly url = `${API_CONFIG.baseUrl}/planeamiento/necesidades`;

  getResumen(cicloId: number): Observable<NecesidadReposicionResumen> {
    return this.http.get<NecesidadReposicionResumen>(`${this.url}/ciclo/${cicloId}/resumen`);
  }

  getAlmacenes(cicloId: number): Observable<AlmacenNecesidad[]> {
    return this.http.get<AlmacenNecesidad[]>(`${this.url}/ciclo/${cicloId}/almacenes`);
  }

  getNecesidades(
    cicloId: number,
    pagina: number,
    tamano: number,
    almacenId?: number,
    claseId?: number,
    soloRequiere?: boolean,
  ): Observable<PaginaResultado<NecesidadReposicion>> {
    let params = new HttpParams().set('pagina', pagina).set('tamano', tamano);

    if (almacenId) {
      params = params.set('almacenId', almacenId);
    }
    if (claseId) {
      params = params.set('claseId', claseId);
    }
    if (soloRequiere) {
      params = params.set('soloRequiere', true);
    }

    return this.http.get<PaginaResultado<NecesidadReposicion>>(`${this.url}/ciclo/${cicloId}`, {
      params,
    });
  }

  calcular(cuerpo: CalcularNecesidades): Observable<NecesidadReposicionResumen> {
    return this.http.post<NecesidadReposicionResumen>(`${this.url}/calcular`, cuerpo);
  }
}
