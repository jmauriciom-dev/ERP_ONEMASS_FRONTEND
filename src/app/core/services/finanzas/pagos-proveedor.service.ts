import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AplicacionPagoRespuestaDto,
  AplicarPagoProveedorDto,
  AsientoContableConsultaDto,
  GenerarAsientoPagoProveedorDto,
} from '../../models/finanzas';

@Injectable({
  providedIn: 'root',
})
export class PagosProveedorService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pagos-proveedor`;

  aplicar(
    pagoProveedorId: number,
    dto: AplicarPagoProveedorDto,
  ): Observable<AplicacionPagoRespuestaDto> {
    return this.http.post<AplicacionPagoRespuestaDto>(
      `${this.url}/${pagoProveedorId}/aplicar`,
      dto,
    );
  }

  generarAsientoContable(
    pagoProveedorId: number,
    dto: GenerarAsientoPagoProveedorDto,
  ): Observable<AsientoContableConsultaDto> {
    return this.http.post<AsientoContableConsultaDto>(
      `${this.url}/${pagoProveedorId}/generar-asiento-contable`,
      dto,
    );
  }

  obtenerAsientoContable(pagoProveedorId: number): Observable<AsientoContableConsultaDto> {
    return this.http.get<AsientoContableConsultaDto>(
      `${this.url}/${pagoProveedorId}/asiento-contable`,
    );
  }
}
