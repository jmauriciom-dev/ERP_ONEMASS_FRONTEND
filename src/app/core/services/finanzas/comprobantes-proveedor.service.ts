import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ComprobanteProveedorListaDto,
  ConsultaCuentaPorPagarRespuestaDto,
  GenerarCuentaPorPagarRespuestaDto,
  ValidacionDocumentariaDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class ComprobantesProveedorService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/comprobantes-proveedor`;

  listar(): Observable<ComprobanteProveedorListaDto[]> {
    return this.http.get<ComprobanteProveedorListaDto[]>(this.url);
  }

  obtenerPorId(id: number): Observable<ComprobanteProveedorListaDto> {
    return this.http.get<ComprobanteProveedorListaDto>(`${this.url}/${id}`);
  }

  validar(id: number): Observable<ValidacionDocumentariaDto> {
    return this.http.post<ValidacionDocumentariaDto>(`${this.url}/${id}/validar`, {});
  }

  obtenerValidacion(id: number): Observable<ValidacionDocumentariaDto> {
    return this.http.get<ValidacionDocumentariaDto>(`${this.url}/${id}/validacion`);
  }

  generarCuentaPorPagar(id: number): Observable<GenerarCuentaPorPagarRespuestaDto> {
    return this.http.post<GenerarCuentaPorPagarRespuestaDto>(
      `${this.url}/${id}/generar-cuenta-por-pagar`,
      {},
    );
  }

  obtenerCuentaPorPagar(id: number): Observable<ConsultaCuentaPorPagarRespuestaDto> {
    return this.http.get<ConsultaCuentaPorPagarRespuestaDto>(`${this.url}/${id}/cuenta-por-pagar`);
  }
}
