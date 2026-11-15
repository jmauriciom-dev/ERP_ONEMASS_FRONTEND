    import { Injectable, inject } from '@angular/core';
    import { HttpClient } from '@angular/common/http';
    import { Observable } from 'rxjs';
    import { API_CONFIG } from '../../../core/config/api.config';
    import { Producto, CrearEditarProductoDto } from '../models/producto.model';

    @Injectable({
    providedIn: 'root',
    })
    export class ProductoService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = `${API_CONFIG.baseUrl}/productos`;

    listar(soloActivos: boolean = false): Observable<Producto[]> {
        return this.http.get<Producto[]>(`${this.apiUrl}?soloActivos=${soloActivos}`);
    }

    obtenerPorId(id: number): Observable<Producto> {
        return this.http.get<Producto>(`${this.apiUrl}/${id}`);
    }

    obtenerPorSku(sku: string): Observable<Producto> {
        return this.http.get<Producto>(`${this.apiUrl}/sku/${sku}`);
    }

    crear(producto: CrearEditarProductoDto): Observable<Producto> {
        return this.http.post<Producto>(this.apiUrl, producto);
    }

    editar(id: number, producto: Partial<CrearEditarProductoDto>): Observable<Producto> {
        return this.http.put<Producto>(`${this.apiUrl}/${id}`, producto);
    }

    eliminar(id: number): Observable<{ mensaje: string }> {
        return this.http.delete<{ mensaje: string }>(`${this.apiUrl}/${id}`);
    }
    }   