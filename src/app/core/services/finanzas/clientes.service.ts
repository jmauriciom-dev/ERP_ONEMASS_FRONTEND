import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  ClienteListaDto,
  CrearClienteDto,
  CrearClienteResponseDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para gestión de Clientes (Fase 2).
 * Endpoints contractuales: GET /api/clientes, POST /api/clientes.
 */
@Injectable({
  providedIn: 'root',
})
export class ClientesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/clientes`;

  listar(): Observable<ClienteListaDto[]> {
    return this.http.get<ClienteListaDto[]>(this.url);
  }

  crear(dto: CrearClienteDto): Observable<CrearClienteResponseDto> {
    const payload: CrearClienteDto = {
      tipoDocumento: dto.tipoDocumento.trim().toUpperCase(),
      numeroDocumento: dto.numeroDocumento.trim(),
      razonSocial: dto.razonSocial.trim(),
      monedaCodigo: dto.monedaCodigo.trim().toUpperCase(),
      condicionPagoId: dto.condicionPagoId,
      limiteCredito: dto.limiteCredito,
    };
    return this.http.post<CrearClienteResponseDto>(this.url, payload);
  }
}
