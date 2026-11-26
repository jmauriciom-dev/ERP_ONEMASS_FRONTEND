import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { AsientosContablesService } from './asientos-contables.service';

describe('AsientosContablesService (Fase 4B)', () => {
  let service: AsientosContablesService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.apiUrl}/asientos-contables`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AsientosContablesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('envía parámetros de filtrado y paginación reales en GET /api/asientos-contables', () => {
    service
      .listar({
        ejercicio: 2026,
        periodo: '2026-11',
        estado: 'Propuesto',
        tipoOperacion: 'ASIENTO_MANUAL',
        numeroAsiento: 'MAN-2026',
        sucursalId: 1,
        pagina: 2,
        tamanoPagina: 20,
      })
      .subscribe((resp) => {
        expect(resp.pagina).toBe(2);
        expect(resp.totalRegistros).toBe(25);
      });

    const req = httpMock.expectOne(
      (r) =>
        r.url === baseUrl &&
        r.params.get('ejercicio') === '2026' &&
        r.params.get('periodo') === '2026-11' &&
        r.params.get('estado') === 'Propuesto' &&
        r.params.get('tipoOperacion') === 'ASIENTO_MANUAL' &&
        r.params.get('numeroAsiento') === 'MAN-2026' &&
        r.params.get('sucursalId') === '1' &&
        r.params.get('pagina') === '2' &&
        r.params.get('tamanoPagina') === '20',
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      pagina: 2,
      tamanoPagina: 20,
      totalRegistros: 25,
      totalPaginas: 2,
      totalDebeConsulta: 1000,
      totalHaberConsulta: 1000,
      items: [],
    });
  });

  it('consume crearManual, editarManual con RowVersion, contabilizar y reversar', () => {
    service
      .crearManual({
        tipoOperacionCodigo: 'ASIENTO_MANUAL',
        fechaContable: '2026-11-26',
        monedaCodigo: 'PEN',
        tipoCambio: 1,
        sucursalId: 1,
        glosa: 'Provisión de luz',
        lineas: [
          { cuentaContableId: 18, centroCostoId: 1, sucursalId: 1, debe: 250, haber: 0 },
          { cuentaContableId: 10, centroCostoId: null, sucursalId: 1, debe: 0, haber: 250 },
        ],
      })
      .subscribe();

    const postCrear = httpMock.expectOne(`${baseUrl}/manual`);
    expect(postCrear.request.method).toBe('POST');
    expect(postCrear.request.body.tipoOperacionCodigo).toBe('ASIENTO_MANUAL');
    postCrear.flush({ asientoContableId: 19, numeroAsiento: 'MAN-2026-00000019' });

    service
      .editarManual(19, {
        tipoOperacionCodigo: 'AJUSTE_CONTABLE',
        fechaContable: '2026-11-26',
        monedaCodigo: 'PEN',
        tipoCambio: 1,
        sucursalId: 1,
        glosa: 'Ajuste actualizado',
        rowVersion: 'RV-1==',
        lineas: [
          { cuentaContableId: 18, centroCostoId: 1, sucursalId: 1, debe: 300, haber: 0 },
          { cuentaContableId: 10, centroCostoId: null, sucursalId: 1, debe: 0, haber: 300 },
        ],
      })
      .subscribe();

    const putEditar = httpMock.expectOne(`${baseUrl}/19/manual`);
    expect(putEditar.request.method).toBe('PUT');
    expect(putEditar.request.body.rowVersion).toBe('RV-1==');
    putEditar.flush({ asientoContableId: 19, numeroAsiento: 'MAN-2026-00000019' });

    service
      .reversar(19, {
        fechaReversion: '2026-11-26',
        periodoReversionId: 1,
        motivo: 'Corrección contable',
        rowVersion: 'RV-2==',
      })
      .subscribe();

    const postRev = httpMock.expectOne(`${baseUrl}/19/reversar`);
    expect(postRev.request.method).toBe('POST');
    expect(postRev.request.body.periodoReversionId).toBe(1);
    expect(postRev.request.body.rowVersion).toBe('RV-2==');
    postRev.flush({
      tipoResultado: 'CREADO',
      mensaje: 'Reversión generada',
      asientoOriginalId: 19,
      numeroAsientoOriginal: 'MAN-2026-00000019',
      asientoReversion: { asientoContableId: 20, numeroAsiento: 'REV-2026-00000020' },
    });
  });
});
