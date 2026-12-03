import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { API_CONFIG } from '../../../core/config/api.config';
import {
  AlmacenOpcionDto,
  BitacoraItemDto,
  ClasificacionLotesDto,
  ComprobanteRegistradoDto,
  ComprobanteValidadoDto,
  ConteoRegistradoDto,
  DescargaRegistradaDto,
  DiscrepanciasRegistradasDto,
  EmitirOrdenIngresoDto,
  GuiaVerificadaDto,
  InspeccionRegistradaDto,
  OrdenIngresoEmitidaDto,
  OrdenPendienteDto,
  RecepcionDto,
  RegistrarComprobanteDto,
  RegistrarConteoDto,
  RegistrarDescargaDto,
  RegistrarDiscrepanciasDto,
  RegistrarInspeccionDto,
  RegistrarLlegadaDto,
  VerificarGuiaDto,
  DashboardKpisDto // Asegúrate de tener este DTO importado en tu archivo de modelos
} from '../models/recepcion.model';

// --- INTERFACES PARA LA BANDEJA PAGINADA ---
export interface RecepcionBandejaDto {
  id: number;
  numero: string;
  numeroOC: string;
  sucursalId: number | null;
  proveedor: string;
  fechaLlegada: string;
  guia: string;
  estado: string;
}

export interface PaginacionResult<T> {
  items: T[];
  totalRegistros: number;
  paginaActual: number;
  totalPaginas: number;
}

@Injectable({
  providedIn: 'root',
})
export class RecepcionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/recepciones`;
  private readonly requestTimeout = 30000;

  // --- ENDPOINT OPTIMIZADO PARA LA BANDEJA ---
  listarBandeja(
    estado?: string,
    buscarTexto?: string,
    pagina: number = 1,
    sucursalId?: number | null,
  ): Observable<PaginacionResult<RecepcionBandejaDto>> {
    let params = new HttpParams().set('pagina', pagina.toString());
    if (estado) params = params.set('estado', estado);
    if (buscarTexto) params = params.set('buscarTexto', buscarTexto);
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http
      .get<PaginacionResult<RecepcionBandejaDto>>(`${this.baseUrl}/bandeja`, { params })
      .pipe(timeout(this.requestTimeout));
  }

  // --- CONSULTAS GENERALES ---
  listar(estado?: string, sucursalId?: number | null): Observable<RecepcionDto[]> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<RecepcionDto[]>(this.baseUrl, { params }).pipe(timeout(this.requestTimeout));
  }

  obtener(id: number): Observable<RecepcionDto> {
    return this.http.get<RecepcionDto>(`${this.baseUrl}/${id}`).pipe(timeout(this.requestTimeout));
  }

  listarOrdenesPendientes(sucursalId?: number | null): Observable<OrdenPendienteDto[]> {
    let params = new HttpParams();
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http
      .get<OrdenPendienteDto[]>(`${this.baseUrl}/ordenes-pendientes`, {
        params: params.keys().length ? params : undefined,
      })
      .pipe(timeout(this.requestTimeout));
  }

  listarAlmacenes(sucursalId?: number | null): Observable<AlmacenOpcionDto[]> {
    let params = new HttpParams();
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http
      .get<AlmacenOpcionDto[]>(`${this.baseUrl}/almacenes`, {
        params: params.keys().length ? params : undefined,
      })
      .pipe(timeout(this.requestTimeout));
  }

  obtenerBitacora(id: number): Observable<BitacoraItemDto[]> {
    return this.http.get<BitacoraItemDto[]>(`${this.baseUrl}/${id}/bitacora`).pipe(timeout(this.requestTimeout));
  }

  obtenerDiscrepancias(id: number): Observable<DiscrepanciasRegistradasDto> {
    return this.http.get<DiscrepanciasRegistradasDto>(`${this.baseUrl}/${id}/discrepancias`).pipe(timeout(this.requestTimeout));
  }

  // --- DASHBOARD KPIS Y GRÁFICOS (DINÁMICOS CEDI) ---
  obtenerDashboardKpis(sucursalId?: number | null): Observable<DashboardKpisDto> {
    let params = new HttpParams();
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http
      .get<DashboardKpisDto>(`${this.baseUrl}/dashboard-kpis`, {
        params: params.keys().length ? params : undefined,
      })
      .pipe(timeout(this.requestTimeout));
  }

  // --- PO.02.01 Validación Documental ---
  registrarLlegada(dto: RegistrarLlegadaDto): Observable<RecepcionDto> {
    return this.http.post<RecepcionDto>(this.baseUrl, dto).pipe(timeout(this.requestTimeout));
  }

  verificarGuia(id: number, dto: VerificarGuiaDto): Observable<GuiaVerificadaDto> {
    return this.http.post<GuiaVerificadaDto>(`${this.baseUrl}/${id}/guia`, dto).pipe(timeout(this.requestTimeout));
  }

  // --- PO.02.02 Conteo Físico ---
  registrarDescarga(id: number, dto: RegistrarDescargaDto): Observable<DescargaRegistradaDto> {
    return this.http.post<DescargaRegistradaDto>(`${this.baseUrl}/${id}/descarga`, dto).pipe(timeout(this.requestTimeout));
  }

  registrarConteo(id: number, dto: RegistrarConteoDto): Observable<ConteoRegistradoDto> {
    return this.http.post<ConteoRegistradoDto>(`${this.baseUrl}/${id}/conteo`, dto).pipe(timeout(this.requestTimeout));
  }

  // --- PO.02.03 Calidad y Vencimiento ---
  registrarInspeccion(id: number, dto: RegistrarInspeccionDto): Observable<InspeccionRegistradaDto> {
    return this.http.post<InspeccionRegistradaDto>(`${this.baseUrl}/${id}/inspeccion`, dto).pipe(timeout(this.requestTimeout));
  }

  clasificarLotes(id: number): Observable<ClasificacionLotesDto> {
    return this.http.post<ClasificacionLotesDto>(`${this.baseUrl}/${id}/clasificacion`, {}).pipe(timeout(this.requestTimeout));
  }

  // --- PO.02.04 Comprobante de Pago ---
  registrarComprobante(id: number, dto: RegistrarComprobanteDto): Observable<ComprobanteRegistradoDto> {
    return this.http.post<ComprobanteRegistradoDto>(`${this.baseUrl}/${id}/comprobante`, dto).pipe(timeout(this.requestTimeout));
  }

  validarComprobante(id: number): Observable<ComprobanteValidadoDto> {
    return this.http.post<ComprobanteValidadoDto>(`${this.baseUrl}/${id}/comprobante/validar`, {}).pipe(timeout(this.requestTimeout));
  }

  // --- PO.02.05 Registro y Cierre ---
  registrarDiscrepancias(id: number, dto: RegistrarDiscrepanciasDto): Observable<DiscrepanciasRegistradasDto> {
    return this.http.post<DiscrepanciasRegistradasDto>(`${this.baseUrl}/${id}/discrepancias`, dto).pipe(timeout(this.requestTimeout));
  }

  emitirOrdenIngreso(id: number, dto: EmitirOrdenIngresoDto): Observable<OrdenIngresoEmitidaDto> {
    return this.http.post<OrdenIngresoEmitidaDto>(`${this.baseUrl}/${id}/orden-ingreso`, dto).pipe(timeout(this.requestTimeout));
  }
}