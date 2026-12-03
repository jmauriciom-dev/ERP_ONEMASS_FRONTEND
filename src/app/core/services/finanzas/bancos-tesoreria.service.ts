import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  AutorizarTransferenciaBancariaDto,
  ComisionBancariaDto,
  CrearTransferenciaBancariaDto,
  EjecutarTransferenciaBancariaDto,
  MovimientoBancarioDto,
  OperacionCajaBancoDto,
  OperacionCajaBancoRespuestaDto,
  RegistrarComisionBancariaDto,
  TransferenciaBancariaDto,
} from '../../models/finanzas';

export interface FiltroMovimientosBancarios {
  cuentaBancariaId?: number | null;
  desde?: string | null;
  hasta?: string | null;
  sucursalId?: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class BancosTesoreriaService {
  private readonly http = inject(HttpClient);
  private readonly base = API_CONFIG.baseUrl;

  listarMovimientosBancarios(
    filtros?: FiltroMovimientosBancarios,
  ): Observable<MovimientoBancarioDto[]> {
    let params = new HttpParams();
    if (filtros?.cuentaBancariaId && filtros.cuentaBancariaId > 0) {
      params = params.set('cuentaBancariaId', filtros.cuentaBancariaId);
    }
    if (filtros?.desde) {
      params = params.set('desde', filtros.desde);
    }
    if (filtros?.hasta) {
      params = params.set('hasta', filtros.hasta);
    }
    if (filtros?.sucursalId != null && Number.isInteger(filtros.sucursalId) && filtros.sucursalId > 0) {
      params = params.set('sucursalId', String(filtros.sucursalId));
    }
    return this.http.get<MovimientoBancarioDto[]>(`${this.base}/movimientos-bancarios`, { params });
  }

  obtenerMovimientoBancarioPorId(id: number): Observable<MovimientoBancarioDto> {
    return this.http.get<MovimientoBancarioDto>(`${this.base}/movimientos-bancarios/${id}`);
  }

  registrarDepositoCajaBanco(
    dto: OperacionCajaBancoDto,
  ): Observable<OperacionCajaBancoRespuestaDto> {
    return this.http.post<OperacionCajaBancoRespuestaDto>(
      `${this.base}/movimientos-bancarios/deposito-caja-banco`,
      dto,
    );
  }

  registrarRetiroBancoCaja(
    dto: OperacionCajaBancoDto,
  ): Observable<OperacionCajaBancoRespuestaDto> {
    return this.http.post<OperacionCajaBancoRespuestaDto>(
      `${this.base}/movimientos-bancarios/retiro-banco-caja`,
      dto,
    );
  }

  listarTransferencias(sucursalId?: number | null): Observable<TransferenciaBancariaDto[]> {
    let params = new HttpParams();
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<TransferenciaBancariaDto[]>(`${this.base}/transferencias-bancarias`, {
      params: params.keys().length ? params : undefined,
    });
  }

  obtenerTransferenciaPorId(id: number): Observable<TransferenciaBancariaDto> {
    return this.http.get<TransferenciaBancariaDto>(`${this.base}/transferencias-bancarias/${id}`);
  }

  crearTransferencia(dto: CrearTransferenciaBancariaDto): Observable<TransferenciaBancariaDto> {
    return this.http.post<TransferenciaBancariaDto>(`${this.base}/transferencias-bancarias`, dto);
  }

  autorizarTransferencia(
    id: number,
    dto: AutorizarTransferenciaBancariaDto,
  ): Observable<TransferenciaBancariaDto> {
    return this.http.post<TransferenciaBancariaDto>(
      `${this.base}/transferencias-bancarias/${id}/autorizar`,
      dto,
    );
  }

  ejecutarTransferencia(
    id: number,
    dto: EjecutarTransferenciaBancariaDto,
  ): Observable<TransferenciaBancariaDto> {
    return this.http.post<TransferenciaBancariaDto>(
      `${this.base}/transferencias-bancarias/${id}/ejecutar`,
      dto,
    );
  }

  listarComisiones(
    cuentaBancariaId?: number | null,
    sucursalId?: number | null,
  ): Observable<ComisionBancariaDto[]> {
    let params = new HttpParams();
    if (cuentaBancariaId && cuentaBancariaId > 0) {
      params = params.set('cuentaBancariaId', cuentaBancariaId);
    }
    if (sucursalId != null && Number.isInteger(sucursalId) && sucursalId > 0) {
      params = params.set('sucursalId', String(sucursalId));
    }
    return this.http.get<ComisionBancariaDto[]>(`${this.base}/comisiones-bancarias`, { params });
  }

  registrarComisionBancaria(dto: RegistrarComisionBancariaDto): Observable<ComisionBancariaDto> {
    return this.http.post<ComisionBancariaDto>(`${this.base}/comisiones-bancarias`, dto);
  }
}
