import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  CategoriaEgresoDto,
  CategoriaIngresoDto,
  ConfirmarIngresoTesoreriaDto,
  CrearCategoriaEgresoDto,
  CrearCategoriaIngresoDto,
  CrearSolicitudEgresoDto,
  DecidirSolicitudEgresoDto,
  EgresoTesoreriaDto,
  EjecutarEgresoTesoreriaDto,
  EnviarSolicitudEgresoDto,
  IngresoTesoreriaDto,
  RegistrarEgresoTesoreriaDto,
  RegistrarIngresoTesoreriaDto,
  SolicitudEgresoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class IngresosEgresosTesoreriaService {
  private readonly http = inject(HttpClient);
  private readonly base = API_CONFIG.baseUrl;

  listarCategoriasIngreso(): Observable<CategoriaIngresoDto[]> {
    return this.http.get<CategoriaIngresoDto[]>(`${this.base}/categorias-ingreso`);
  }

  crearCategoriaIngreso(dto: CrearCategoriaIngresoDto): Observable<CategoriaIngresoDto> {
    return this.http.post<CategoriaIngresoDto>(`${this.base}/categorias-ingreso`, dto);
  }

  listarCategoriasEgreso(): Observable<CategoriaEgresoDto[]> {
    return this.http.get<CategoriaEgresoDto[]>(`${this.base}/categorias-egreso`);
  }

  crearCategoriaEgreso(dto: CrearCategoriaEgresoDto): Observable<CategoriaEgresoDto> {
    return this.http.post<CategoriaEgresoDto>(`${this.base}/categorias-egreso`, dto);
  }

  listarIngresos(sucursalId?: number | null): Observable<IngresoTesoreriaDto[]> {
    let params = new HttpParams();
    if (sucursalId && sucursalId > 0) {
      params = params.set('sucursalId', sucursalId);
    }
    return this.http.get<IngresoTesoreriaDto[]>(`${this.base}/ingresos-tesoreria`, { params });
  }

  obtenerIngresoPorId(id: number): Observable<IngresoTesoreriaDto> {
    return this.http.get<IngresoTesoreriaDto>(`${this.base}/ingresos-tesoreria/${id}`);
  }

  registrarIngreso(dto: RegistrarIngresoTesoreriaDto): Observable<IngresoTesoreriaDto> {
    return this.http.post<IngresoTesoreriaDto>(`${this.base}/ingresos-tesoreria`, dto);
  }

  confirmarIngreso(id: number, dto: ConfirmarIngresoTesoreriaDto): Observable<IngresoTesoreriaDto> {
    return this.http.post<IngresoTesoreriaDto>(
      `${this.base}/ingresos-tesoreria/${id}/confirmar`,
      dto,
    );
  }

  listarSolicitudesEgreso(sucursalId?: number | null): Observable<SolicitudEgresoDto[]> {
    let params = new HttpParams();
    if (sucursalId && sucursalId > 0) {
      params = params.set('sucursalId', sucursalId);
    }
    return this.http.get<SolicitudEgresoDto[]>(`${this.base}/solicitudes-egreso`, { params });
  }

  obtenerSolicitudEgresoPorId(id: number): Observable<SolicitudEgresoDto> {
    return this.http.get<SolicitudEgresoDto>(`${this.base}/solicitudes-egreso/${id}`);
  }

  crearSolicitudEgreso(dto: CrearSolicitudEgresoDto): Observable<SolicitudEgresoDto> {
    return this.http.post<SolicitudEgresoDto>(`${this.base}/solicitudes-egreso`, dto);
  }

  enviarSolicitudAprobacion(
    id: number,
    dto: EnviarSolicitudEgresoDto,
  ): Observable<SolicitudEgresoDto> {
    return this.http.post<SolicitudEgresoDto>(
      `${this.base}/solicitudes-egreso/${id}/enviar-aprobacion`,
      dto,
    );
  }

  decidirSolicitudEgreso(
    id: number,
    dto: DecidirSolicitudEgresoDto,
  ): Observable<SolicitudEgresoDto> {
    return this.http.post<SolicitudEgresoDto>(
      `${this.base}/solicitudes-egreso/${id}/decidir`,
      dto,
    );
  }

  listarEgresos(sucursalId?: number | null): Observable<EgresoTesoreriaDto[]> {
    let params = new HttpParams();
    if (sucursalId && sucursalId > 0) {
      params = params.set('sucursalId', sucursalId);
    }
    return this.http.get<EgresoTesoreriaDto[]>(`${this.base}/egresos-tesoreria`, { params });
  }

  obtenerEgresoPorId(id: number): Observable<EgresoTesoreriaDto> {
    return this.http.get<EgresoTesoreriaDto>(`${this.base}/egresos-tesoreria/${id}`);
  }

  registrarEgreso(dto: RegistrarEgresoTesoreriaDto): Observable<EgresoTesoreriaDto> {
    return this.http.post<EgresoTesoreriaDto>(`${this.base}/egresos-tesoreria`, dto);
  }

  ejecutarEgreso(id: number, dto: EjecutarEgresoTesoreriaDto): Observable<EgresoTesoreriaDto> {
    return this.http.post<EgresoTesoreriaDto>(
      `${this.base}/egresos-tesoreria/${id}/ejecutar`,
      dto,
    );
  }
}
