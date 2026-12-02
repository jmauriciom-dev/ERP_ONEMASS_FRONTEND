import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable, InjectionToken, isDevMode } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ROL_GENERAL_PRUEBAS } from '../../config/acceso.config';
import {
  AdjuntarCdrRespuestaDto,
  ConfirmacionFacturaProveedorRespuestaDto,
  ConfirmarSimulacionFacturaDto,
  FiltroRecepcionesPendientesDto,
  RecepcionPendienteFacturacionDto,
  SimulacionFacturaProveedorRespuestaDto,
  SimularFacturaDualDto,
  SimularXmlOpcionesDto,
} from '../../models/finanzas';

/** Tamaño máximo permitido para archivo XML o CDR según contrato §28 (5 MB). */
export const TAMANO_MAXIMO_ARCHIVO_FACTURA_BYTES = 5 * 1024 * 1024;

/** Token inyectable para validar si el canal Simulador está habilitado por entorno (Development/Testing). */
export const ENTORNO_SIMULADOR_HABILITADO = new InjectionToken<boolean>(
  'ENTORNO_SIMULADOR_HABILITADO',
  {
    providedIn: 'root',
    factory: () => !environment.production && isDevMode(),
  },
);

@Injectable({
  providedIn: 'root',
})
export class IngresoFacturaProveedorService {
  private readonly http = inject(HttpClient);
  private readonly entornoSimulador = inject(ENTORNO_SIMULADOR_HABILITADO);

  private readonly urlIntegracion = `${environment.apiUrl}/integraciones/proveedores/facturas`;
  private readonly urlRecepcionesPendientes = `${environment.apiUrl}/recepciones/pendientes-facturacion`;

  get simuladorDisponibleEnEntorno(): boolean {
    return Boolean(this.entornoSimulador);
  }

  puedeUsarSimulador(rolesUsuario: readonly string[] | null | undefined): boolean {
    if (!this.simuladorDisponibleEnEntorno) return false;
    return Array.isArray(rolesUsuario) && rolesUsuario.includes(ROL_GENERAL_PRUEBAS);
  }

  listarRecepcionesPendientes(
    filtro: FiltroRecepcionesPendientesDto = {},
  ): Observable<RecepcionPendienteFacturacionDto[]> {
    let params = new HttpParams();
    if (filtro.sucursalId !== null && filtro.sucursalId !== undefined && filtro.sucursalId > 0) {
      params = params.set('sucursalId', String(filtro.sucursalId));
    }
    if (filtro.proveedorId !== null && filtro.proveedorId !== undefined && filtro.proveedorId > 0) {
      params = params.set('proveedorId', String(filtro.proveedorId));
    }
    if (filtro.ordenCompraId !== null && filtro.ordenCompraId !== undefined && filtro.ordenCompraId > 0) {
      params = params.set('ordenCompraId', String(filtro.ordenCompraId));
    }
    if (filtro.monedaCodigo?.trim()) {
      params = params.set('monedaCodigo', filtro.monedaCodigo.trim().toUpperCase());
    }

    return this.http.get<RecepcionPendienteFacturacionDto[]>(this.urlRecepcionesPendientes, {
      params,
    });
  }

  simularXml(
    archivoXml: File,
    opciones: SimularXmlOpcionesDto = {},
  ): Observable<SimulacionFacturaProveedorRespuestaDto> {
    const formData = new FormData();
    formData.append('archivoXml', archivoXml, archivoXml.name);

    if (opciones.archivoCdr) {
      formData.append('archivoCdr', opciones.archivoCdr, opciones.archivoCdr.name);
    }
    if (opciones.ordenCompraId !== null && opciones.ordenCompraId !== undefined && opciones.ordenCompraId > 0) {
      formData.append('ordenCompraId', String(opciones.ordenCompraId));
    }
    if (Array.isArray(opciones.recepcionIds) && opciones.recepcionIds.length > 0) {
      const idsLimpios = opciones.recepcionIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0);
      if (idsLimpios.length > 0) {
        formData.append('recepcionIds', idsLimpios.join(','));
      }
    }
    if (opciones.sucursalId !== null && opciones.sucursalId !== undefined && opciones.sucursalId > 0) {
      formData.append('sucursalId', String(opciones.sucursalId));
    }
    if (opciones.tipoCambio !== null && opciones.tipoCambio !== undefined && opciones.tipoCambio > 0) {
      formData.append('tipoCambio', String(opciones.tipoCambio));
    }

    return this.http.post<SimulacionFacturaProveedorRespuestaDto>(
      `${this.urlIntegracion}/xml/simular`,
      formData,
    );
  }

  simularDesdeSimulador(
    dto: SimularFacturaDualDto,
  ): Observable<SimulacionFacturaProveedorRespuestaDto> {
    if (!this.simuladorDisponibleEnEntorno) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            statusText: 'Forbidden',
            url: `${this.urlIntegracion}/simulador/simular`,
            error: {
              codigoError: 'SIMULADOR_BLOQUEADO_ENTORNO',
              mensaje:
                'El simulador de facturas solo está habilitado en entornos Development o Testing.',
            },
          }),
      );
    }

    return this.http.post<SimulacionFacturaProveedorRespuestaDto>(
      `${this.urlIntegracion}/simulador/simular`,
      dto,
    );
  }

  confirmarSimulacion(
    simulacionId: string,
    dto: ConfirmarSimulacionFacturaDto,
  ): Observable<ConfirmacionFacturaProveedorRespuestaDto> {
    return this.http
      .post<ConfirmacionFacturaProveedorRespuestaDto>(
        `${this.urlIntegracion}/simulaciones/${encodeURIComponent(simulacionId)}/confirmar`,
        dto,
        { observe: 'response' },
      )
      .pipe(
        map((res) => {
          const body = res.body as ConfirmacionFacturaProveedorRespuestaDto;
          const esExistente = res.status === 200 || Boolean(body?.esIdempotente);
          return {
            ...body,
            esIdempotente: esExistente,
            resultadoConfirmacion: esExistente ? 'EXISTENTE' : 'CREADO',
          };
        }),
      );
  }

  adjuntarCdr(
    documentoProveedorRecibidoId: number,
    archivoCdr: File,
  ): Observable<AdjuntarCdrRespuestaDto> {
    const formData = new FormData();
    formData.append('archivoCdr', archivoCdr, archivoCdr.name);
    return this.http.post<AdjuntarCdrRespuestaDto>(
      `${this.urlIntegracion}/${documentoProveedorRecibidoId}/cdr`,
      formData,
    );
  }
}
