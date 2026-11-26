import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import { CentroCostoListaDto } from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class CentrosCostoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/centros-costo`;

  listar(): Observable<CentroCostoListaDto[]> {
    return this.http.get<CentroCostoListaDto[]>(this.url);
  }
}
