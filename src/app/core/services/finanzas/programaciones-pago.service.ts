import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AutorizacionPagoDto,
  CrearProgramacionPagoDto,
  EnviarAutorizacionProgramacionPagoDto,
  GenerarOrdenPagoDto,
  GenerarOrdenPagoRespuestaDto,
  ProgramacionPagoCreadaDto,
  ProgramacionPagoDetalleRespuestaDto,
  ProgramacionPagoListaDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class ProgramacionesPagoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/programaciones-pago`;

  listar(sucursalId?: number | null): Observable<ProgramacionPagoListaDto[]> {
    let params = new HttpParams();
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<ProgramacionPagoListaDto[]>(this.url, {
      params: params.keys().length ? params : undefined,
    });
  }

  obtenerPorId(id: number): Observable<ProgramacionPagoDetalleRespuestaDto> {
    return this.http.get<ProgramacionPagoDetalleRespuestaDto>(`${this.url}/${id}`);
  }

  crear(dto: CrearProgramacionPagoDto): Observable<ProgramacionPagoCreadaDto> {
    return this.http.post<ProgramacionPagoCreadaDto>(this.url, dto);
  }

  enviarAutorizacion(id: number): Observable<EnviarAutorizacionProgramacionPagoDto> {
    return this.http.post<EnviarAutorizacionProgramacionPagoDto>(
      `${this.url}/${id}/enviar-autorizacion`,
      {},
    );
  }

  obtenerAutorizaciones(id: number): Observable<AutorizacionPagoDto[]> {
    return this.http.get<AutorizacionPagoDto[]>(`${this.url}/${id}/autorizaciones`);
  }

  generarOrdenPago(
    programacionId: number,
    dto: GenerarOrdenPagoDto,
  ): Observable<GenerarOrdenPagoRespuestaDto> {
    return this.http.post<GenerarOrdenPagoRespuestaDto>(
      `${this.url}/${programacionId}/generar-orden-pago`,
      dto,
    );
  }
}
