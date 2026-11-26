import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { API_CONFIG } from '../../config/api.config';
import { ConciliacionBancariaService } from './conciliacion-bancaria.service';
import { ErrorFinanzasService } from './error-finanzas.service';

describe('ConciliacionBancariaService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('consume los endpoints y query params contractuales de Fase 4A', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(ConciliacionBancariaService);
    const httpMock = TestBed.inject(HttpTestingController);

    service.listar({ cuentaBancariaId: 2, anio: 2026, mes: 11, estado: 'EnProceso' }).subscribe();
    const reqList = httpMock.expectOne(
      (r) =>
        r.url === `${API_CONFIG.baseUrl}/conciliaciones-bancarias` &&
        r.params.get('cuentaBancariaId') === '2' &&
        r.params.get('anio') === '2026' &&
        r.params.get('mes') === '11' &&
        r.params.get('estado') === 'EnProceso',
    );
    expect(reqList.request.method).toBe('GET');
    reqList.flush([]);

    service.obtenerPorId(5).subscribe();
    expect(httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/5`).request.method).toBe('GET');

    service.obtenerPartidasPendientes(5).subscribe();
    expect(
      httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/5/partidas-pendientes`).request.method,
    ).toBe('GET');

    const file = new File(['Fecha,Referencia,Descripcion,Cargo,Abono\n2026-11-21,OP1,Desc,0,100'], 'ext.csv', {
      type: 'text/csv',
    });
    service.importarCsvArchivo(5, file, true).subscribe();
    const reqCsv = httpMock.expectOne(
      (r) =>
        r.url === `${API_CONFIG.baseUrl}/conciliaciones-bancarias/5/importar-csv-archivo` &&
        r.params.get('tieneEncabezado') === 'true',
    );
    expect(reqCsv.request.method).toBe('POST');
    expect(reqCsv.request.body instanceof FormData).toBe(true);
    expect((reqCsv.request.body as FormData).get('archivo')).toBeTruthy();
    reqCsv.flush({});

    service.emparejarAutomatico(5, { toleranciaDias: 3 }).subscribe();
    const reqAuto = httpMock.expectOne(
      `${API_CONFIG.baseUrl}/conciliaciones-bancarias/5/emparejar-automatico`,
    );
    expect(reqAuto.request.body).toEqual({ toleranciaDias: 3 });
    reqAuto.flush({});

    service.emparejarManual(5, 10, { movimientoBancarioId: 77 }).subscribe();
    const reqMan = httpMock.expectOne(
      `${API_CONFIG.baseUrl}/conciliaciones-bancarias/5/lineas/10/emparejar`,
    );
    expect(reqMan.request.body).toEqual({ movimientoBancarioId: 77 });
    reqMan.flush({});

    service.desemparejar(5, 10).subscribe();
    expect(
      httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/5/lineas/10/desemparejar`).request.method,
    ).toBe('POST');

    service.cerrar(5, { rowVersion: 'RV-1==', observacion: 'Conforme' }).subscribe();
    const reqCerrar = httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/5/cerrar`);
    expect(reqCerrar.request.body).toEqual({ rowVersion: 'RV-1==', observacion: 'Conforme' });
    reqCerrar.flush({});

    httpMock.verify();
  });

  it('reconoce conflicto 409 de RowVersion en cierre de conciliación bancaria', () => {
    TestBed.configureTestingModule({});
    const errorSvc = TestBed.inject(ErrorFinanzasService);

    const err = new HttpErrorResponse({
      status: 409,
      error: {
        mensaje:
          'La conciliación bancaria fue modificada por otro usuario. Actualice antes de cerrar.',
      },
    });
    const det = errorSvc.procesarError(err);
    expect(det.esConflictoRowVersion).toBe(true);
    expect(det.requiereRecargar).toBe(true);
  });
});
