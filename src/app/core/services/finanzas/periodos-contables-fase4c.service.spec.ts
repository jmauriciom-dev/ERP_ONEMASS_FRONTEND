import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { PeriodosContablesService } from './periodos-contables.service';

describe('PeriodosContablesService (Fase 4C)', () => {
  let service: PeriodosContablesService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/periodos-contables`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PeriodosContablesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('consume prevalidarCierre, cerrar con RowVersion, reabrir con motivo y asiento de cierre anual', () => {
    service.prevalidarCierre(1).subscribe((res) => {
      expect(res.puedeCerrar).toBe(false);
    });
    const reqPre = httpMock.expectOne(`${baseUrl}/1/prevalidacion-cierre`);
    expect(reqPre.request.method).toBe('GET');
    reqPre.flush({
      periodoContableId: 1,
      anio: 2026,
      mes: 11,
      estadoActual: 'Abierto',
      asientosPropuestosPendientes: 1,
      sesionesCajaAbiertas: 0,
      conciliacionesBancariasNoCerradas: 0,
      balanceComprobacion: {
        totalMovimientoDebe: 100,
        totalMovimientoHaber: 100,
        totalSaldoFinalDebe: 100,
        totalSaldoFinalHaber: 100,
        cuadraMovimientos: true,
        cuadraSaldos: true,
      },
      cuadraMovimientos: true,
      cuadraSaldos: true,
      bloqueos: [],
      advertencias: [],
      puedeCerrar: false,
    });

    service.cerrar(1, { rowVersion: 'RV-1==', fechaCierre: '2026-11-30' }).subscribe((res) => {
      expect(res.tipoResultado).toBe('CERRADO');
    });
    const reqCerrar = httpMock.expectOne(`${baseUrl}/1/cerrar`);
    expect(reqCerrar.request.method).toBe('POST');
    expect(reqCerrar.request.body).toEqual({
      rowVersion: 'RV-1==',
      fechaCierre: '2026-11-30',
    });
    reqCerrar.flush({
      tipoResultado: 'CERRADO',
      mensaje: 'Cerrado',
      periodo: { periodoContableId: 1, anio: 2026, mes: 11, estado: 'Cerrado', rowVersion: 'RV-2==' },
    });

    service
      .reabrir(1, { motivo: 'Reapertura autorizada para ajuste', rowVersion: 'RV-2==' })
      .subscribe((res) => {
        expect(res.tipoResultado).toBe('REABIERTO');
      });
    const reqReabrir = httpMock.expectOne(`${baseUrl}/1/reabrir`);
    expect(reqReabrir.request.method).toBe('POST');
    expect(reqReabrir.request.body).toEqual({
      motivo: 'Reapertura autorizada para ajuste',
      rowVersion: 'RV-2==',
    });
    reqReabrir.flush({
      tipoResultado: 'REABIERTO',
      mensaje: 'Reabierto',
      periodo: { periodoContableId: 1, anio: 2026, mes: 11, estado: 'Abierto', rowVersion: 'RV-3==' },
    });

    service.generarAsientoCierreAnual(2026).subscribe((res) => {
      expect(res.cuentaResultadoCodigo).toBe('891');
      expect(res.cuentaAcumuladaCodigo).toBe('591');
    });
    const reqAnual = httpMock.expectOne(`${baseUrl}/ejercicio/2026/asiento-cierre`);
    expect(reqAnual.request.method).toBe('POST');
    expect(reqAnual.request.body).toEqual({});
    reqAnual.flush({
      tipoResultado: 'CREADO',
      mensaje: 'Asiento generado',
      anio: 2026,
      totalIngresos: 600,
      totalGastos: 150,
      resultadoEjercicio: 450,
      cuentaResultadoCodigo: '891',
      cuentaAcumuladaCodigo: '591',
      asiento: { asientoContableId: 30, numeroAsiento: 'CIE-2026-00000030', estado: 'Propuesto' },
    });
  });
});
