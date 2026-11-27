import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActualizarConfiguracionLibroElectronicoDto,
  ArchivoDescargadoFase5Dto,
  CambiarEstadoLibroElectronicoRequestDto,
  ConciliacionLibrosElectronicosDto,
  ConfiguracionLibroElectronicoDto,
  GeneracionLibroElectronicoDto,
  GenerarLibroElectronicoRequestDto,
  GuardarConfiguracionLibroElectronicoDto,
  LibroElectronicoFiltroDto,
  ObservacionLibroElectronicoDto,
  PrevalidacionLibroElectronicoDto,
} from '../../models/finanzas';
import { extraerNombreArchivoFase5 } from '../../../shared/utils/contabilidad-fase5.util';

@Injectable({
  providedIn: 'root',
})
export class LibrosElectronicosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contabilidad/libros-electronicos`;

  listarConfiguraciones(): Observable<ConfiguracionLibroElectronicoDto[]> {
    return this.http.get<ConfiguracionLibroElectronicoDto[]>(`${this.url}/configuraciones`);
  }

  obtenerConfiguracionPorId(id: number): Observable<ConfiguracionLibroElectronicoDto> {
    return this.http.get<ConfiguracionLibroElectronicoDto>(`${this.url}/configuraciones/${id}`);
  }

  crearConfiguracion(
    dto: GuardarConfiguracionLibroElectronicoDto,
  ): Observable<ConfiguracionLibroElectronicoDto> {
    return this.http.post<ConfiguracionLibroElectronicoDto>(`${this.url}/configuraciones`, dto);
  }

  actualizarConfiguracion(
    id: number,
    dto: ActualizarConfiguracionLibroElectronicoDto,
  ): Observable<ConfiguracionLibroElectronicoDto> {
    return this.http.put<ConfiguracionLibroElectronicoDto>(
      `${this.url}/configuraciones/${id}`,
      dto,
    );
  }

  obtenerPrevalidacion(
    codigoLibro: string,
    anio: number,
    mes: number,
  ): Observable<PrevalidacionLibroElectronicoDto> {
    const params = new HttpParams()
      .set('codigoLibro', codigoLibro)
      .set('anio', String(anio))
      .set('mes', String(mes));
    return this.http.get<PrevalidacionLibroElectronicoDto>(`${this.url}/prevalidacion`, {
      params,
    });
  }

  obtenerConciliacion(anio: number, mes: number): Observable<ConciliacionLibrosElectronicosDto> {
    const params = new HttpParams().set('anio', String(anio)).set('mes', String(mes));
    return this.http.get<ConciliacionLibrosElectronicosDto>(`${this.url}/conciliacion`, {
      params,
    });
  }

  generar(dto: GenerarLibroElectronicoRequestDto): Observable<GeneracionLibroElectronicoDto> {
    return this.http.post<GeneracionLibroElectronicoDto>(`${this.url}/generaciones`, dto);
  }

  regenerar(dto: GenerarLibroElectronicoRequestDto): Observable<GeneracionLibroElectronicoDto> {
    return this.http.post<GeneracionLibroElectronicoDto>(`${this.url}/regenerar`, dto);
  }

  cambiarEstadoGeneracion(
    id: number,
    dto: CambiarEstadoLibroElectronicoRequestDto,
  ): Observable<GeneracionLibroElectronicoDto> {
    return this.http.patch<GeneracionLibroElectronicoDto>(
      `${this.url}/generaciones/${id}/estado`,
      dto,
    );
  }

  listarGeneraciones(
    filtro: LibroElectronicoFiltroDto = {},
  ): Observable<GeneracionLibroElectronicoDto[]> {
    let params = new HttpParams();
    if (filtro.codigoLibro?.trim()) {
      params = params.set('codigoLibro', filtro.codigoLibro.trim());
    }
    if (filtro.anio !== null && filtro.anio !== undefined && filtro.anio > 0) {
      params = params.set('anio', String(filtro.anio));
    }
    if (filtro.mes !== null && filtro.mes !== undefined && filtro.mes > 0) {
      params = params.set('mes', String(filtro.mes));
    }
    return this.http.get<GeneracionLibroElectronicoDto[]>(`${this.url}/generaciones`, { params });
  }

  obtenerGeneracionPorId(id: number): Observable<GeneracionLibroElectronicoDto> {
    return this.http.get<GeneracionLibroElectronicoDto>(`${this.url}/generaciones/${id}`);
  }

  listarObservaciones(id: number): Observable<ObservacionLibroElectronicoDto[]> {
    return this.http.get<ObservacionLibroElectronicoDto[]>(
      `${this.url}/generaciones/${id}/observaciones`,
    );
  }

  descargarTxt(
    id: number,
    nombreSugerido?: string | null,
  ): Observable<ArchivoDescargadoFase5Dto> {
    return this.http
      .get(`${this.url}/generaciones/${id}/descargar`, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        map((resp: HttpResponse<Blob>) => ({
          blob: resp.body ?? new Blob([], { type: 'text/plain; charset=utf-8' }),
          nombreArchivo: extraerNombreArchivoFase5(
            resp.headers.get('Content-Disposition'),
            nombreSugerido?.trim() || `libro-electronico-${id}.txt`,
          ),
          sha256Header: resp.headers.get('X-Content-SHA256'),
        })),
      );
  }
}
