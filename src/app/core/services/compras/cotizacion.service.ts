import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_CONFIG } from '../../config/api.config';
import { Comparativo, SolicitudCotizacion, SolicitudCotizacionLista } from '../../models/compras/cotizacion';
import { OrdenCompra } from '../../models/compras/orden-compra';

export interface SaldoOrdenLinea { solicitudCotizacionItemId: number; descripcion: string; unidad: string; cantidadTotal: number; cantidadPendiente: number; }
export interface SaldoOrden { id: number; numero: string; estado: string; tipoCompra: string; lineas: SaldoOrdenLinea[]; }

@Injectable({ providedIn: 'root' })
export class CotizacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.baseUrl}/solicitudes-cotizacion`;
  listar() { return this.http.get<SolicitudCotizacionLista[]>(this.url); }
  obtener(id: number) { return this.http.get<SolicitudCotizacion>(`${this.url}/${id}`); }
  comparativo(id: number) { return this.http.get<Comparativo>(`${this.url}/${id}/comparativo`); }
  consolidar(solicitudPedidoIds: number[], proveedorIds: number[]) { return this.http.post<SolicitudCotizacion>(this.url, { solicitudPedidoIds, proveedorIds }); }
  registrar(id: number, proveedorId: number, plazoEntregaDias: number, monedaCodigo: string, items: Array<{ solicitudCotizacionItemId: number; precioUnitario: number }>) { return this.http.put<SolicitudCotizacion>(`${this.url}/${id}/cotizaciones/${proveedorId}`, { plazoEntregaDias, monedaCodigo, items }); }
  seleccionar(id: number, cotizacionId: number, justificacion: string) { return this.http.post<SolicitudCotizacion>(`${this.url}/${id}/seleccionar`, { cotizacionId, justificacion }); }
  aprobar(id: number) { return this.http.post<SolicitudCotizacion>(`${this.url}/${id}/aprobar-comite`, {}); }
  rechazar(id: number, motivo: string) { return this.http.post<SolicitudCotizacion>(`${this.url}/${id}/rechazar-comite`, { motivo }); }
  saldoOrden(id: number) { return this.http.get<SaldoOrden>(`${this.url}/${id}/saldo-orden`); }
  generarOrden(id: number, condicionPagoId: number, tipoCambio?: number, lineas?: Array<{ solicitudCotizacionItemId: number; cantidad: number }>) { return this.http.post<OrdenCompra>(`${this.url}/${id}/generar-orden-compra`, { condicionPagoId, tipoCambio, lineas }); }
}
