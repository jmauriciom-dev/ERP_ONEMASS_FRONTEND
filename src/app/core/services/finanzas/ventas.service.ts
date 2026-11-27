import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  AnularVentaDto,
  CrearVentaDto,
  VentaDetalleDto,
  VentaListaDto,
} from '../../models/finanzas';

/**
 * Servicio HTTP para Ventas (Fase 2).
 * Endpoints contractuales: GET /api/ventas, GET /api/ventas/{id},
 * POST /api/ventas, POST /api/ventas/{id}/anular.
 */
@Injectable({
  providedIn: 'root',
})
export class VentasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/ventas`;

  listar(sucursalId?: number | null): Observable<VentaListaDto[]> {
    let params = new HttpParams();
    if (sucursalId !== null && sucursalId !== undefined && Number(sucursalId) > 0) {
      params = params.set('sucursalId', String(Number(sucursalId)));
    }
    return this.http.get<VentaListaDto[]>(this.url, { params });
  }

  obtenerPorId(id: number): Observable<VentaDetalleDto> {
    return this.http.get<VentaDetalleDto>(`${this.url}/${id}`);
  }

  crear(dto: CrearVentaDto): Observable<VentaDetalleDto> {
    // Payload estrictamente contractual: nunca enviar sucursalId, usuarioId ni costoUnitario
    const payload: CrearVentaDto = {
      clienteId: dto.clienteId,
      almacenId: dto.almacenId,
      condicionPagoId: dto.condicionPagoId,
      tipoComprobanteCodigo: dto.tipoComprobanteCodigo.trim().toUpperCase(),
      serie: dto.serie.trim().toUpperCase(),
      numero: dto.numero.trim(),
      monedaCodigo: dto.monedaCodigo.trim().toUpperCase(),
      esAnticipo: Boolean(dto.esAnticipo),
      observacion: dto.observacion?.trim() || null,
      lineas: dto.lineas.map((l) => ({
        productoId: l.productoId,
        cantidad: l.cantidad,
        precioUnitario: l.precioUnitario,
        descuento: l.descuento ?? 0,
        afectoIgv: Boolean(l.afectoIgv),
      })),
    };
    return this.http.post<VentaDetalleDto>(this.url, payload);
  }

  anular(id: number, dto: AnularVentaDto): Observable<VentaDetalleDto> {
    const payload: AnularVentaDto = {
      rowVersion: dto.rowVersion,
      ...(dto.motivo?.trim() ? { motivo: dto.motivo.trim() } : {}),
    };
    return this.http.post<VentaDetalleDto>(`${this.url}/${id}/anular`, payload);
  }
}
