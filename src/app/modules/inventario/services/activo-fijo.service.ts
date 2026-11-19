    import { Injectable, inject } from '@angular/core';
    import { HttpClient } from '@angular/common/http';
    import { Observable } from 'rxjs';
    import { API_CONFIG } from '../../../core/config/api.config';
    import { ActivoFijo, AltaActivoFijoRequest } from '../models/activo-fijo.model';

    @Injectable({
    providedIn: 'root',
    })
    export class ActivoFijoService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${API_CONFIG.baseUrl}/activosfijos`;

    listar(): Observable<ActivoFijo[]> {
        return this.http.get<ActivoFijo[]>(this.apiUrl);
    }

    obtenerPorId(id: number): Observable<ActivoFijo> {
        return this.http.get<ActivoFijo>(`${this.apiUrl}/${id}`);
    }

    crearAlta(datos: AltaActivoFijoRequest): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/alta`, datos);
    }

    editar(id: number, datos: Partial<ActivoFijo>): Observable<any> {
        return this.http.put<any>(`${this.apiUrl}/${id}`, datos);
    }

    eliminar(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
    }

    capitalizar(id: number, costosAdicionalesCapitalizables = 0): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${id}/capitalizar`, {
        costosAdicionalesCapitalizables,
        });
    }

    transferir(id: number, nuevoCustodio: string, nuevaAreaUbicacion: string, motivo: string): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${id}/transferir`, {
        nuevoCustodio,
        nuevaAreaUbicacion,
        motivo,
        });
    }

    calcularDepreciacionMensual(anio: number, mes: number): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/calcular-depreciacion`, { anio, mes });
    }

    darDeBaja(id: number, motivoBaja: string): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${id}/baja`, { motivoBaja });
    }
    
    // Revierte un activo capitalizado de vuelta a estado PENDIENTE_CAPITALIZAR (siempre que no tenga depreciación acumulada)
    revertirCapitalizacion(id: number): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/${id}/descapitalizar`, {});
    }

    listarPendientes(): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/pendientes`);
    }
    }