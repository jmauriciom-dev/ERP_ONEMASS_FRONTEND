import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { EstadosFinancierosService } from './estados-financieros.service';

describe('EstadosFinancierosService (Fase 4D)', () => {
  let service: EstadosFinancierosService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/contabilidad`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EstadosFinancierosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('construye parámetros exactos para Situación Financiera, Resultados y Flujo de Efectivo', () => {
    service
      .consultarEstadoSituacionFinanciera({
        fechaCorte: '2026-11-30',
        ejercicio: 2026,
        sucursalId: 1,
        monedaCodigo: 'PEN',
      })
      .subscribe();

    const reqEsf = httpMock.expectOne(
      (r) =>
        r.url === `${baseUrl}/estado-situacion-financiera` &&
        r.params.get('fechaCorte') === '2026-11-30' &&
        r.params.get('ejercicio') === '2026' &&
        r.params.get('sucursalId') === '1' &&
        r.params.get('monedaCodigo') === 'PEN',
    );
    expect(reqEsf.request.method).toBe('GET');
    reqEsf.flush({ cuadra: true });

    service
      .consultarEstadoResultados({
        ejercicio: 2026,
        periodo: '2026-11',
        fechaDesde: '2026-11-01',
        fechaHasta: '2026-11-30',
        sucursalId: 1,
        centroCostoId: 2,
        monedaCodigo: 'PEN',
      })
      .subscribe();

    const reqEr = httpMock.expectOne(
      (r) =>
        r.url === `${baseUrl}/estado-resultados` &&
        r.params.get('ejercicio') === '2026' &&
        r.params.get('periodo') === '2026-11' &&
        r.params.get('fechaDesde') === '2026-11-01' &&
        r.params.get('fechaHasta') === '2026-11-30' &&
        r.params.get('sucursalId') === '1' &&
        r.params.get('centroCostoId') === '2' &&
        r.params.get('monedaCodigo') === 'PEN',
    );
    expect(reqEr.request.method).toBe('GET');
    reqEr.flush({ resultadoNeto: 450 });

    service
      .consultarFlujoEfectivo({
        ejercicio: 2026,
        periodo: '2026-11',
        fechaDesde: '2026-11-01',
        fechaHasta: '2026-11-30',
        sucursalId: 1,
        monedaCodigo: 'USD',
      })
      .subscribe();

    const reqFe = httpMock.expectOne(
      (r) =>
        r.url === `${baseUrl}/flujo-efectivo` &&
        r.params.get('ejercicio') === '2026' &&
        r.params.get('periodo') === '2026-11' &&
        r.params.get('sucursalId') === '1' &&
        r.params.get('monedaCodigo') === 'USD',
    );
    expect(reqFe.request.method).toBe('GET');
    reqFe.flush({ conciliado: true });
  });

  it('descarga los tres CSV como Blob leyendo Content-Disposition', () => {
    const csvSituacion = new Blob(['\uFEFFSeccion;Cuenta;Importe\nActivo;101;100.00'], {
      type: 'text/csv; charset=utf-8',
    });
    service.exportarEstadoSituacionFinancieraCsv({ fechaCorte: '2026-11-30' }).subscribe((res) => {
      expect(res.nombreArchivo).toBe('esf-20261130.csv');
      expect(res.blob).toBeInstanceOf(Blob);
    });
    const req1 = httpMock.expectOne(
      (r) => r.url === `${baseUrl}/estado-situacion-financiera/exportar`,
    );
    expect(req1.request.responseType).toBe('blob');
    req1.flush(csvSituacion, {
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="esf-20261130.csv"' }),
    });

    const csvResultados = new Blob(['\uFEFFRubro;Importe\nIngresos;600.00'], {
      type: 'text/csv; charset=utf-8',
    });
    service.exportarEstadoResultadosCsv({ ejercicio: 2026 }).subscribe((res) => {
      expect(res.nombreArchivo).toBe('er-2026.csv');
      expect(res.blob.size).toBe(csvResultados.size);
    });
    const req2 = httpMock.expectOne((r) => r.url === `${baseUrl}/estado-resultados/exportar`);
    expect(req2.request.responseType).toBe('blob');
    req2.flush(csvResultados, {
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="er-2026.csv"' }),
    });

    const csvFlujo = new Blob(['\uFEFFActividad;Fecha;NumeroAsiento\nOperacion;2026-11-26;ING-1'], {
      type: 'text/csv; charset=utf-8',
    });
    service.exportarFlujoEfectivoCsv({ ejercicio: 2026 }).subscribe((res) => {
      expect(res.nombreArchivo).toBe('flujo-2026.csv');
      expect(res.blob.size).toBe(csvFlujo.size);
    });
    const req3 = httpMock.expectOne((r) => r.url === `${baseUrl}/flujo-efectivo/exportar`);
    expect(req3.request.responseType).toBe('blob');
    req3.flush(csvFlujo, {
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="flujo-2026.csv"' }),
    });
  });
});
