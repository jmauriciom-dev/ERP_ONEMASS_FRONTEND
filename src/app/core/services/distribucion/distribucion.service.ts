import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  EmpaquePedido, GuiaRemision, HojaPicking, PedidoReposicion, PedidoReposicionGuardar,
  PedidoReposicionLista, RecepcionTienda, TransportePedido, ValidacionStock,
} from '../../models/distribucion/distribucion';

@Injectable({ providedIn: 'root' })
export class DistribucionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_CONFIG.baseUrl}/pedidos-reposicion`;
  private url(id: number): string { return `${this.base}/${id}`; }

  listar(estado?: string, sucursalId?: number | null): Observable<PedidoReposicionLista[]> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<PedidoReposicionLista[]>(this.base, {
      params: params.keys().length ? params : undefined,
    });
  }
  obtener(id: number): Observable<PedidoReposicion> { return this.http.get<PedidoReposicion>(this.url(id)); }
  crear(dto: PedidoReposicionGuardar): Observable<PedidoReposicion> { return this.http.post<PedidoReposicion>(this.base, dto); }
  validarStock(id: number): Observable<ValidacionStock> { return this.http.post<ValidacionStock>(`${this.url(id)}/validar-stock`, {}); }
  generarHoja(id: number, operario: string): Observable<HojaPicking> {
    return this.http.post<HojaPicking>(`${this.url(id)}/hoja-picking`, { operario });
  }
  hoja(id: number): Observable<HojaPicking> { return this.http.get<HojaPicking>(`${this.url(id)}/hoja-picking`); }
  guardarRecoleccion(id: number, lineas: { hojaPickingDetalleId: number; cantidadRecolectada: number }[]): Observable<HojaPicking> {
    return this.http.put<HojaPicking>(`${this.url(id)}/hoja-picking/recoleccion`, { lineas });
  }
  confirmarRecoleccion(id: number): Observable<HojaPicking> { return this.http.post<HojaPicking>(`${this.url(id)}/hoja-picking/confirmar`, {}); }
  empaque(id: number): Observable<EmpaquePedido> { return this.http.get<EmpaquePedido>(`${this.url(id)}/empaque`); }
  registrarEmpaque(id: number, tipoEmbalaje: string, cantidadBultos: number): Observable<EmpaquePedido> {
    return this.http.post<EmpaquePedido>(`${this.url(id)}/empaque`, { tipoEmbalaje, cantidadBultos });
  }
  verificarEmpaque(id: number): Observable<EmpaquePedido> { return this.http.post<EmpaquePedido>(`${this.url(id)}/empaque/verificar`, {}); }
  guia(id: number): Observable<GuiaRemision> { return this.http.get<GuiaRemision>(`${this.url(id)}/guia-remision`); }
  emitirGuia(id: number, motivoTraslado: string): Observable<GuiaRemision> {
    return this.http.post<GuiaRemision>(`${this.url(id)}/guia-remision`, { motivoTraslado });
  }
  transporte(id: number): Observable<TransportePedido> { return this.http.get<TransportePedido>(`${this.url(id)}/transporte`); }
  asignarTransporte(id: number, vehiculoId: number, conductorId: number, rutaId: number): Observable<TransportePedido> {
    return this.http.post<TransportePedido>(`${this.url(id)}/transporte/asignar`, { vehiculoId, conductorId, rutaId });
  }
  despachar(id: number): Observable<TransportePedido> { return this.http.post<TransportePedido>(`${this.url(id)}/transporte/despachar`, {}); }
  registrarLlegada(id: number): Observable<TransportePedido> { return this.http.post<TransportePedido>(`${this.url(id)}/transporte/llegada`, {}); }
  recepcion(id: number): Observable<RecepcionTienda> { return this.http.get<RecepcionTienda>(`${this.url(id)}/recepcion`); }
  registrarRecepcion(id: number, lineas: { productoId: number; cantidadRecibida: number }[], observacion: string | null): Observable<RecepcionTienda> {
    return this.http.post<RecepcionTienda>(`${this.url(id)}/recepcion`, { lineas, observacion });
  }
}
