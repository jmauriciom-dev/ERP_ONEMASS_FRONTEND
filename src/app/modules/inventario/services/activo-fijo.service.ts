    import { Injectable, inject } from '@angular/core';
    import { HttpClient, HttpParams } from '@angular/common/http';
    import { Observable } from 'rxjs';
    import { API_CONFIG } from '../../../core/config/api.config';
    import { ActivoFijo, AltaActivoFijoRequest } from '../models/activo-fijo.model';

    @Injectable({
    providedIn: 'root',
    })
    export class ActivoFijoService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${API_CONFIG.baseUrl}/activosfijos`;

    listar(
        sucursalId?: number | null,
        estado?: string | null,
        almacenId?: number | null,
    ): Observable<ActivoFijo[]> {
        let params = new HttpParams();
        if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
            params = params.set('sucursalId', String(sucursalId));
        }
        if (estado?.trim()) {
            params = params.set('estado', estado.trim());
        }
        if (almacenId != null && Number.isInteger(almacenId) && almacenId > 0) {
            params = params.set('almacenId', String(almacenId));
        }
        return this.http.get<ActivoFijo[]>(this.apiUrl, {
            params: params.keys().length ? params : undefined,
        });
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

    listarPendientes(sucursalId?: number | null): Observable<any[]> {
        let params = new HttpParams();
        if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
            params = params.set('sucursalId', String(sucursalId));
        }
        return this.http.get<any[]>(`${this.apiUrl}/pendientes`, {
            params: params.keys().length ? params : undefined,
        });
    }
    }