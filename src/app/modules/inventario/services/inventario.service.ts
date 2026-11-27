import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import {
  MovimientoKardex,
  RegistroUbicacionRequest,
  RegularizarMermaRequest,
} from '../models/inventario.model';

@Injectable({
  providedIn: 'root',
})
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = API_CONFIG.baseUrl;
  private readonly apiUrl = `${this.baseUrl}/inventario`;

  listarKardex(almacenId?: number | null): Observable<any[]> {
    let params = new HttpParams();
    if (almacenId !== null && almacenId !== undefined && Number(almacenId) > 0) {
      params = params.set('almacenId', String(Number(almacenId)));
    }
    return this.http.get<any[]>(`${this.apiUrl}/kardex`, { params });
  }

  listarOrdenesYRecepcionesBD(almacenId?: number | null): Observable<any[]> {
    let params = new HttpParams();
    if (almacenId !== null && almacenId !== undefined && Number(almacenId) > 0) {
      params = params.set('almacenId', String(Number(almacenId)));
    }
    return this.http.get<any[]>(`${this.apiUrl}/ordenes-pendientes`, { params });
  }

  listarRecepcionesMercaderiaBD(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/recepciones`);
  }

  obtenerMovimientoPorId(id: number): Observable<MovimientoKardex> {
    return this.http.get<MovimientoKardex>(`${this.apiUrl}/kardex/${id}`);
  }

  registrarUbicacion(datos: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/almacenes/ubicar-mercaderia`, datos);
  }

  regularizarMerma(payload: RegularizarMermaRequest): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/regularizar-diferencias`, payload);
  }

  registrarPedidoReposicion(payload: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/pedidos-reposicion`, payload);
  }
}