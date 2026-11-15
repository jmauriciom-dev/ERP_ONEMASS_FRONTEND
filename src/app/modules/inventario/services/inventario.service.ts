    import { Injectable, inject } from '@angular/core';
    import { HttpClient } from '@angular/common/http';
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

    listarKardex(): Observable<MovimientoKardex[]> {
        return this.http.get<MovimientoKardex[]>(`${this.apiUrl}/kardex`);
    }

    // Consulta las Órdenes de Compra o Recepciones registradas en la BD de Azure
    listarOrdenesYRecepcionesBD(): Observable<any[]> {
        return this.http.get<any[]>(`${this.baseUrl}/compras/ordenes`);
    }

    listarRecepcionesMercaderiaBD(): Observable<any[]> {
        return this.http.get<any[]>(`${this.baseUrl}/recepciones`);
    }

    obtenerMovimientoPorId(id: number): Observable<MovimientoKardex> {
        return this.http.get<MovimientoKardex>(`${this.apiUrl}/kardex/${id}`);
    }

    registrarUbicacion(datos: RegistroUbicacionRequest): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/ubicacion`, datos);
    }

    regularizarMerma(payload: RegularizarMermaRequest): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/regularizar-merma`, payload);
    }

    editarMovimiento(id: number, datos: Partial<MovimientoKardex>): Observable<any> {
        return this.http.put<any>(`${this.apiUrl}/kardex/${id}`, datos);
    }

    eliminarMovimiento(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/kardex/${id}`);
    }
    }