import { HttpErrorResponse, HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { ActivosFijosContablesService } from './activos-fijos-contables.service';
import { DetraccionesSpotService } from './detracciones-spot.service';
import { ErrorFinanzasService } from './error-finanzas.service';
import { LibrosElectronicosService } from './libros-electronicos.service';
import { LiquidacionIgvService } from './liquidacion-igv.service';
import { NotasCreditoDebitoService } from './notas-credito-debito.service';

describe('Servicios HTTP Finanzas Fases 5A–5E y Descargas', () => {
  let httpMock: HttpTestingController;
  let activosSrv: ActivosFijosContablesService;
  let notasSrv: NotasCreditoDebitoService;
  let igvSrv: LiquidacionIgvService;
  let detraccionesSrv: DetraccionesSpotService;
  let librosSrv: LibrosElectronicosService;
  let errorSrv: ErrorFinanzasService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    activosSrv = TestBed.inject(ActivosFijosContablesService);
    notasSrv = TestBed.inject(NotasCreditoDebitoService);
    igvSrv = TestBed.inject(LiquidacionIgvService);
    detraccionesSrv = TestBed.inject(DetraccionesSpotService);
    librosSrv = TestBed.inject(LibrosElectronicosService);
    errorSrv = TestBed.inject(ErrorFinanzasService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('5A: envía parámetros y normaliza idempotencia 200 EXISTENTE en capitalización y depreciación', () => {
    let capTipo = '';
    activosSrv
      .capitalizar(7, {
        rowVersion: 'RV7=',
        fechaCapitalizacion: '2026-11-01',
        fechaInicioDepreciacion: '2026-11-01',
        cuentaOrigenId: 37,
        costosAdicionalesCapitalizables: 0,
        valorResidual: 100,
        vidaUtilMeses: 48,
        metodoDepreciacion: 'LINEA_RECTA',
        politicaInicioDepreciacion: 'MES_CAPITALIZACION',
      })
      .subscribe((res) => {
        capTipo = res.tipoResultado;
      });

    const reqCap = httpMock.expectOne(`${environment.apiUrl}/contabilidad/activos-fijos/7/capitalizar`);
    expect(reqCap.request.method).toBe('POST');
    expect(reqCap.request.body.rowVersion).toBe('RV7=');
    reqCap.flush(
      { mensaje: 'Ya capitalizado', activoFijoId: 7 },
      { status: 200, statusText: 'OK' },
    );
    expect(capTipo).toBe('EXISTENTE');

    activosSrv.listarParametrizaciones(2, true).subscribe();
    const reqParam = httpMock.expectOne(
      `${environment.apiUrl}/contabilidad/activos-fijos/parametrizaciones?soloActivas=true&claseActivoId=2`,
    );
    expect(reqParam.request.method).toBe('GET');
    reqParam.flush([]);
  });

  it('5B: construye parámetros paginados y envía rowVersion doble al aplicar nota', () => {
    notasSrv
      .listar({ ambito: 'VENTA', tipoNota: 'NOTA_CREDITO', pagina: 2, tamanoPagina: 15 })
      .subscribe();
    const reqList = httpMock.expectOne(
      `${environment.apiUrl}/contabilidad/notas-credito-debito?ambito=VENTA&tipoNota=NOTA_CREDITO&pagina=2&tamanoPagina=15`,
    );
    expect(reqList.request.method).toBe('GET');
    reqList.flush({ pagina: 2, tamanoPagina: 15, totalRegistros: 0, totalPaginas: 1, items: [] });

    notasSrv
      .aplicar(5, {
        montoAplicar: 59,
        rowVersionNota: 'RV_NOTA=',
        rowVersionCuentaOrigen: 'RV_CXC=',
      })
      .subscribe();
    const reqApl = httpMock.expectOne(
      `${environment.apiUrl}/contabilidad/notas-credito-debito/5/aplicar`,
    );
    expect(reqApl.request.body.rowVersionNota).toBe('RV_NOTA=');
    expect(reqApl.request.body.rowVersionCuentaOrigen).toBe('RV_CXC=');
    reqApl.flush({ notaCreditoDebitoId: 5 });
  });

  it('5C y 5D: descarga CSV con Blob y extrae Content-Disposition correctamente', () => {
    let nombreIgv = '';
    igvSrv.exportarCsv(3).subscribe((a) => {
      nombreIgv = a.nombreArchivo;
    });
    const reqIgv = httpMock.expectOne(
      `${environment.apiUrl}/contabilidad/igv/liquidaciones/3/exportar`,
    );
    expect(reqIgv.request.responseType).toBe('blob');
    reqIgv.flush(new Blob(['Periodo;IGV\n2026-11;18.00'], { type: 'text/csv' }), {
      headers: new HttpHeaders({
        'Content-Disposition': "attachment; filename*=UTF-8''liquidacion-igv-2026-11.csv",
      }),
    });
    expect(nombreIgv).toBe('liquidacion-igv-2026-11.csv');

    let nombreDet = '';
    detraccionesSrv.exportarCsv({ ambito: 'COMPRA', anio: 2026 }).subscribe((a) => {
      nombreDet = a.nombreArchivo;
    });
    const reqDet = httpMock.expectOne(
      `${environment.apiUrl}/contabilidad/detracciones/exportar?ambito=COMPRA&anio=2026`,
    );
    expect(reqDet.request.responseType).toBe('blob');
    reqDet.flush(new Blob(['Comp;SPOT'], { type: 'text/csv' }), {
      headers: new HttpHeaders({
        'Content-Disposition': 'attachment; filename="detracciones-2026.csv"',
      }),
    });
    expect(nombreDet).toBe('detracciones-2026.csv');
  });

  it('5E: descarga TXT PLE/SIRE leyendo Content-Disposition y header X-Content-SHA256', () => {
    let nombreTxt = '';
    let shaHeader: string | null | undefined = null;
    librosSrv.descargarTxt(12).subscribe((a) => {
      nombreTxt = a.nombreArchivo;
      shaHeader = a.sha256Header;
    });
    const reqTxt = httpMock.expectOne(
      `${environment.apiUrl}/contabilidad/libros-electronicos/generaciones/12/descargar`,
    );
    expect(reqTxt.request.responseType).toBe('blob');
    reqTxt.flush(new Blob(['20261100|CUO1|...'], { type: 'text/plain' }), {
      headers: new HttpHeaders({
        'Content-Disposition': 'attachment; filename=LE2060000000120261100050100001111.TXT',
        'X-Content-SHA256': 'abc123def456',
      }),
    });
    expect(nombreTxt).toBe('LE2060000000120261100050100001111.TXT');
    expect(shaHeader).toBe('abc123def456');
  });

  it('5F: clasifica uniformemente códigos HTTP 403, 409 y 422 en ErrorFinanzasService', () => {
    const e403 = errorSrv.procesarError(new HttpErrorResponse({ status: 403, error: { detail: 'No autorizado' } }));
    expect(e403.status).toBe(403);

    const e409 = errorSrv.procesarError(new HttpErrorResponse({ status: 409, error: { detail: 'RowVersion obsoleto' } }));
    expect(e409.status).toBe(409);
    expect(e409.requiereRecargar).toBe(true);

    const e422 = errorSrv.procesarError(new HttpErrorResponse({ status: 422, error: { detail: 'Período cerrado' } }));
    expect(e422.status).toBe(422);
    expect(e422.mensaje).toContain('Período cerrado');
  });

  it('5G: envía ?sucursalId en ActivosFijosContablesService.listarPendientesCapitalizacion cuando es válido', () => {
    activosSrv.listarPendientesCapitalizacion(null, 2).subscribe();
    const reqConSucursal = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/contabilidad/activos-fijos/pendientes-capitalizacion`,
    );
    expect(reqConSucursal.request.params.get('sucursalId')).toBe('2');
    expect(reqConSucursal.request.params.has('claseActivoId')).toBe(false);
    reqConSucursal.flush([]);

    activosSrv.listarPendientesCapitalizacion(null, null).subscribe();
    const reqSinSucursal = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/contabilidad/activos-fijos/pendientes-capitalizacion`,
    );
    expect(reqSinSucursal.request.params.has('sucursalId')).toBe(false);
    reqSinSucursal.flush([]);
  });
});
