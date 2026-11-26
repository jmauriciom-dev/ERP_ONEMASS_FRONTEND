import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  AbrirCajaDto,
  ArqueoCajaDto,
  CajaDto,
  CajaSesionDto,
  CerrarCajaDto,
  CrearCajaDto,
  CrearFondoFijoDto,
  DecidirRendicionFondoDto,
  EntregaFondoFijoDto,
  EntregarFondoFijoDto,
  FondoFijoDto,
  MovimientoCajaDto,
  RegistrarArqueoCajaDto,
  RegistrarMovimientoCajaDto,
  RegistrarRendicionFondoDto,
  RendicionFondoFijoDto,
  ReponerFondoFijoDto,
  ReposicionFondoFijoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class CajaFondoFijoService {
  private readonly http = inject(HttpClient);
  private readonly base = API_CONFIG.baseUrl;

  listarCajas(sucursalId?: number | null): Observable<CajaDto[]> {
    let params = new HttpParams();
    if (sucursalId && sucursalId > 0) {
      params = params.set('sucursalId', sucursalId);
    }
    return this.http.get<CajaDto[]>(`${this.base}/cajas`, { params });
  }

  obtenerCajaPorId(id: number): Observable<CajaDto> {
    return this.http.get<CajaDto>(`${this.base}/cajas/${id}`);
  }

  crearCaja(dto: CrearCajaDto): Observable<CajaDto> {
    return this.http.post<CajaDto>(`${this.base}/cajas`, dto);
  }

  listarSesionesCaja(cajaId: number): Observable<CajaSesionDto[]> {
    return this.http.get<CajaSesionDto[]>(`${this.base}/cajas/${cajaId}/sesiones`);
  }

  abrirCaja(cajaId: number, dto: AbrirCajaDto): Observable<CajaSesionDto> {
    return this.http.post<CajaSesionDto>(`${this.base}/cajas/${cajaId}/abrir`, dto);
  }

  registrarMovimientoCaja(
    cajaId: number,
    dto: RegistrarMovimientoCajaDto,
  ): Observable<MovimientoCajaDto> {
    return this.http.post<MovimientoCajaDto>(`${this.base}/cajas/${cajaId}/movimientos`, dto);
  }

  registrarArqueo(cajaId: number, dto: RegistrarArqueoCajaDto): Observable<ArqueoCajaDto> {
    return this.http.post<ArqueoCajaDto>(`${this.base}/cajas/${cajaId}/arqueos`, dto);
  }

  cerrarCaja(cajaId: number, dto: CerrarCajaDto): Observable<CajaSesionDto> {
    return this.http.post<CajaSesionDto>(`${this.base}/cajas/${cajaId}/cerrar`, dto);
  }

  listarFondosFijos(sucursalId?: number | null): Observable<FondoFijoDto[]> {
    let params = new HttpParams();
    if (sucursalId && sucursalId > 0) {
      params = params.set('sucursalId', sucursalId);
    }
    return this.http.get<FondoFijoDto[]>(`${this.base}/fondos-fijos`, { params });
  }

  obtenerFondoFijoPorId(id: number): Observable<FondoFijoDto> {
    return this.http.get<FondoFijoDto>(`${this.base}/fondos-fijos/${id}`);
  }

  crearFondoFijo(dto: CrearFondoFijoDto): Observable<FondoFijoDto> {
    return this.http.post<FondoFijoDto>(`${this.base}/fondos-fijos`, dto);
  }

  entregarFondoFijo(
    fondoFijoId: number,
    dto: EntregarFondoFijoDto,
  ): Observable<EntregaFondoFijoDto> {
    return this.http.post<EntregaFondoFijoDto>(
      `${this.base}/fondos-fijos/${fondoFijoId}/entregar`,
      dto,
    );
  }

  listarRendiciones(fondoFijoId?: number | null): Observable<RendicionFondoFijoDto[]> {
    let params = new HttpParams();
    if (fondoFijoId && fondoFijoId > 0) {
      params = params.set('fondoFijoId', fondoFijoId);
    }
    return this.http.get<RendicionFondoFijoDto[]>(`${this.base}/rendiciones-fondo`, { params });
  }

  obtenerRendicionPorId(id: number): Observable<RendicionFondoFijoDto> {
    return this.http.get<RendicionFondoFijoDto>(`${this.base}/rendiciones-fondo/${id}`);
  }

  registrarRendicion(dto: RegistrarRendicionFondoDto): Observable<RendicionFondoFijoDto> {
    return this.http.post<RendicionFondoFijoDto>(`${this.base}/rendiciones-fondo`, dto);
  }

  decidirRendicion(
    id: number,
    dto: DecidirRendicionFondoDto,
  ): Observable<RendicionFondoFijoDto> {
    return this.http.post<RendicionFondoFijoDto>(
      `${this.base}/rendiciones-fondo/${id}/decidir`,
      dto,
    );
  }

  reponerFondoFijo(
    rendicionId: number,
    dto: ReponerFondoFijoDto,
  ): Observable<ReposicionFondoFijoDto> {
    return this.http.post<ReposicionFondoFijoDto>(
      `${this.base}/rendiciones-fondo/${rendicionId}/reponer`,
      dto,
    );
  }
}
