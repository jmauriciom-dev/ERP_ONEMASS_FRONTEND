import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ActivoPendienteCapitalizacionDto,
  ActualizarParametrizacionActivoFijoDto,
  CapitalizarActivoContableDto,
  CapitalizarActivoRespuestaDto,
  CronogramaDepreciacionDto,
  DepreciacionIndividualRespuestaDto,
  DepreciacionMasivaRequestDto,
  DepreciacionMasivaRespuestaDto,
  DepreciarActivoRequestDto,
  EstadoSuspensionDepreciacionRespuestaDto,
  GuardarParametrizacionActivoFijoDto,
  HistorialActivoContableDto,
  MejoraActivoRespuestaDto,
  ParametrizacionActivoFijoDto,
  RegistrarMejoraActivoDto,
  ReversarDepreciacionRequestDto,
  ReversionDepreciacionRespuestaDto,
  SimulacionDepreciacionRespuestaDto,
  SimularDepreciacionRequestDto,
  SuspenderReanudarDepreciacionDto,
  TransferenciaCentroCostoActivoRespuestaDto,
  TransferirCentroCostoActivoDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class ActivosFijosContablesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/contabilidad/activos-fijos`;

  listarParametrizaciones(
    claseActivoId?: number | null,
    soloActivas = false,
  ): Observable<ParametrizacionActivoFijoDto[]> {
    let params = new HttpParams().set('soloActivas', String(Boolean(soloActivas)));
    if (claseActivoId !== null && claseActivoId !== undefined && claseActivoId > 0) {
      params = params.set('claseActivoId', String(claseActivoId));
    }
    return this.http.get<ParametrizacionActivoFijoDto[]>(`${this.url}/parametrizaciones`, {
      params,
    });
  }

  obtenerParametrizacionPorId(id: number): Observable<ParametrizacionActivoFijoDto> {
    return this.http.get<ParametrizacionActivoFijoDto>(`${this.url}/parametrizaciones/${id}`);
  }

  crearParametrizacion(
    dto: GuardarParametrizacionActivoFijoDto,
  ): Observable<ParametrizacionActivoFijoDto> {
    return this.http.post<ParametrizacionActivoFijoDto>(`${this.url}/parametrizaciones`, dto);
  }

  actualizarParametrizacion(
    id: number,
    dto: ActualizarParametrizacionActivoFijoDto,
  ): Observable<ParametrizacionActivoFijoDto> {
    return this.http.put<ParametrizacionActivoFijoDto>(`${this.url}/parametrizaciones/${id}`, dto);
  }

  listarPendientesCapitalizacion(
    claseActivoId?: number | null,
    sucursalId?: number | null,
  ): Observable<ActivoPendienteCapitalizacionDto[]> {
    let params = new HttpParams();
    if (claseActivoId !== null && claseActivoId !== undefined && claseActivoId > 0) {
      params = params.set('claseActivoId', String(claseActivoId));
    }
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<ActivoPendienteCapitalizacionDto[]>(
      `${this.url}/pendientes-capitalizacion`,
      { params },
    );
  }

  capitalizar(
    activoFijoId: number,
    dto: CapitalizarActivoContableDto,
  ): Observable<CapitalizarActivoRespuestaDto> {
    return this.http
      .post<CapitalizarActivoRespuestaDto>(`${this.url}/${activoFijoId}/capitalizar`, dto, {
        observe: 'response',
      })
      .pipe(
        map((resp: HttpResponse<CapitalizarActivoRespuestaDto>) => {
          const body = resp.body as CapitalizarActivoRespuestaDto;
          return {
            ...body,
            tipoResultado: body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO'),
          };
        }),
      );
  }

  registrarMejora(
    activoFijoId: number,
    dto: RegistrarMejoraActivoDto,
  ): Observable<MejoraActivoRespuestaDto> {
    return this.http.post<MejoraActivoRespuestaDto>(`${this.url}/${activoFijoId}/mejoras`, dto);
  }

  transferirCentroCosto(
    activoFijoId: number,
    dto: TransferirCentroCostoActivoDto,
  ): Observable<TransferenciaCentroCostoActivoRespuestaDto> {
    return this.http.post<TransferenciaCentroCostoActivoRespuestaDto>(
      `${this.url}/${activoFijoId}/transferir-centro-costo`,
      dto,
    );
  }

  suspenderDepreciacion(
    activoFijoId: number,
    dto: SuspenderReanudarDepreciacionDto,
  ): Observable<EstadoSuspensionDepreciacionRespuestaDto> {
    return this.http.post<EstadoSuspensionDepreciacionRespuestaDto>(
      `${this.url}/${activoFijoId}/suspender-depreciacion`,
      dto,
    );
  }

  reanudarDepreciacion(
    activoFijoId: number,
    dto: SuspenderReanudarDepreciacionDto,
  ): Observable<EstadoSuspensionDepreciacionRespuestaDto> {
    return this.http.post<EstadoSuspensionDepreciacionRespuestaDto>(
      `${this.url}/${activoFijoId}/reanudar-depreciacion`,
      dto,
    );
  }

  simularDepreciacion(
    dto: SimularDepreciacionRequestDto,
  ): Observable<SimulacionDepreciacionRespuestaDto> {
    return this.http.post<SimulacionDepreciacionRespuestaDto>(
      `${this.url}/depreciacion/simular`,
      dto,
    );
  }

  depreciarIndividual(
    activoFijoId: number,
    dto: DepreciarActivoRequestDto,
  ): Observable<DepreciacionIndividualRespuestaDto> {
    return this.http
      .post<DepreciacionIndividualRespuestaDto>(`${this.url}/${activoFijoId}/depreciar`, dto, {
        observe: 'response',
      })
      .pipe(
        map((resp: HttpResponse<DepreciacionIndividualRespuestaDto>) => {
          const body = resp.body as DepreciacionIndividualRespuestaDto;
          return {
            ...body,
            tipoResultado: body.tipoResultado ?? (resp.status === 200 ? 'EXISTENTE' : 'CREADO'),
          };
        }),
      );
  }

  depreciarMasiva(dto: DepreciacionMasivaRequestDto): Observable<DepreciacionMasivaRespuestaDto> {
    return this.http.post<DepreciacionMasivaRespuestaDto>(`${this.url}/depreciacion/masiva`, dto);
  }

  reversarDepreciacion(
    depreciacionActivoId: number,
    dto: ReversarDepreciacionRequestDto,
  ): Observable<ReversionDepreciacionRespuestaDto> {
    return this.http.post<ReversionDepreciacionRespuestaDto>(
      `${this.url}/depreciaciones/${depreciacionActivoId}/reversar`,
      dto,
    );
  }

  obtenerCronograma(activoFijoId: number): Observable<CronogramaDepreciacionDto> {
    return this.http.get<CronogramaDepreciacionDto>(
      `${this.url}/${activoFijoId}/cronograma-depreciacion`,
    );
  }

  obtenerHistorialContable(activoFijoId: number): Observable<HistorialActivoContableDto> {
    return this.http.get<HistorialActivoContableDto>(
      `${this.url}/${activoFijoId}/historial-contable`,
    );
  }
}
