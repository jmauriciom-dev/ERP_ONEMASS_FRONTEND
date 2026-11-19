import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../config/api.config';
import { ModeloDemanda } from '../../models/planeamiento/modelo-demanda';
import {
  AprobacionModelo,
  DecisionModelo,
  SeleccionarModelo,
  ValidacionModelo,
} from '../../models/planeamiento/validacion-modelo';

@Injectable({
  providedIn: 'root',
})
export class ValidacionModeloService {
  private readonly http = inject(HttpClient);

  // Coincide con [Route("api/planeamiento/modelos/{modeloId}")] del backend
  private url(modeloId: number): string {
    return `${API_CONFIG.baseUrl}/planeamiento/modelos/${modeloId}`;
  }

  getValidaciones(modeloId: number): Observable<ValidacionModelo[]> {
    return this.http.get<ValidacionModelo[]>(`${this.url(modeloId)}/validaciones`);
  }

  getAprobacion(modeloId: number): Observable<AprobacionModelo> {
    return this.http.get<AprobacionModelo>(`${this.url(modeloId)}/aprobacion`);
  }

  seleccionar(modeloId: number, cuerpo: SeleccionarModelo): Observable<ModeloDemanda> {
    return this.http.post<ModeloDemanda>(`${this.url(modeloId)}/seleccionar`, cuerpo);
  }

  aprobar(modeloId: number, cuerpo: DecisionModelo): Observable<ModeloDemanda> {
    return this.http.post<ModeloDemanda>(`${this.url(modeloId)}/aprobar`, cuerpo);
  }

  rechazar(modeloId: number, cuerpo: DecisionModelo): Observable<ModeloDemanda> {
    return this.http.post<ModeloDemanda>(`${this.url(modeloId)}/rechazar`, cuerpo);
  }
}
