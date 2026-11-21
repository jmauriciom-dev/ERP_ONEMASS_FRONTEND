import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../../environments/environment';
import {
  ClientesService,
  CobranzasClienteService,
  ComprobantesVentaService,
  ContabilidadFase2Service,
  CuentasPorCobrarService,
  LibrosContablesService,
  VentasService,
} from './index';

describe('Servicios HTTP Fase 2 - Contrato, Rutas Literales, RowVersion, Idempotencia y Errores', () => {
  let httpMock: HttpTestingController;
  let clientesSvc: ClientesService;
  let ventasSvc: VentasService;
  let comprobantesVentaSvc: ComprobantesVentaService;
  let cxcSvc: CuentasPorCobrarService;
  let cobranzasSvc: CobranzasClienteService;
  let contabilidadF2Svc: ContabilidadFase2Service;
  let librosSvc: LibrosContablesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ClientesService,
        VentasService,
        ComprobantesVentaService,
        CuentasPorCobrarService,
        CobranzasClienteService,
        ContabilidadFase2Service,
        LibrosContablesService,
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    clientesSvc = TestBed.inject(ClientesService);
    ventasSvc = TestBed.inject(VentasService);
    comprobantesVentaSvc = TestBed.inject(ComprobantesVentaService);
    cxcSvc = TestBed.inject(CuentasPorCobrarService);
    cobranzasSvc = TestBed.inject(CobranzasClienteService);
    contabilidadF2Svc = TestBed.inject(ContabilidadFase2Service);
    librosSvc = TestBed.inject(LibrosContablesService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('1. ClientesService: GET y POST usan URL literal y no envían campos prohibidos', () => {
    clientesSvc.listar().subscribe((res) => expect(res.length).toBe(1));
    const reqGet = httpMock.expectOne(`${environment.apiUrl}/clientes`);
    expect(reqGet.request.method).toBe('GET');
    reqGet.flush([{ clienteId: 1, tipoDocumento: 'RUC', numeroDocumento: '20990000001', razonSocial: 'CLIENTE PRUEBA FASE 2 S.A.C.', monedaCodigo: 'PEN', habilitado: true }]);

    clientesSvc
      .crear({
        tipoDocumento: 'ruc',
        numeroDocumento: ' 20990000001 ',
        razonSocial: ' CLIENTE PRUEBA FASE 2 S.A.C. ',
        monedaCodigo: 'pen',
        condicionPagoId: 2,
        limiteCredito: 50000,
      })
      .subscribe();

    const reqPost = httpMock.expectOne(`${environment.apiUrl}/clientes`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body).toEqual({
      tipoDocumento: 'RUC',
      numeroDocumento: '20990000001',
      razonSocial: 'CLIENTE PRUEBA FASE 2 S.A.C.',
      monedaCodigo: 'PEN',
      condicionPagoId: 2,
      limiteCredito: 50000,
    });
    expect('usuarioId' in reqPost.request.body).toBe(false);
    expect('creadoPorUsuarioId' in reqPost.request.body).toBe(false);
    reqPost.flush({ clienteId: 1 });
  });

  it('2. VentasService: POST /api/ventas no envía sucursalId, usuarioId ni costoUnitario; anular envía RowVersion', () => {
    ventasSvc
      .crear({
        clienteId: 1,
        almacenId: 1,
        condicionPagoId: 2,
        tipoComprobanteCodigo: 'factura',
        serie: 'f002',
        numero: '21112456',
        monedaCodigo: 'pen',
        esAnticipo: false,
        observacion: 'Venta fase 2',
        lineas: [{ productoId: 10, cantidad: 2, precioUnitario: 50, descuento: 0, afectoIgv: true }],
      })
      .subscribe();

    const reqCrear = httpMock.expectOne(`${environment.apiUrl}/ventas`);
    expect(reqCrear.request.method).toBe('POST');
    expect('sucursalId' in reqCrear.request.body).toBe(false);
    expect('usuarioId' in reqCrear.request.body).toBe(false);
    expect('costoUnitario' in reqCrear.request.body.lineas[0]).toBe(false);
    expect(reqCrear.request.body.serie).toBe('F002');
    reqCrear.flush({ ventaId: 1, codigo: 'VTA-2026-000001', estado: 'Confirmada' });

    ventasSvc.anular(1, { rowVersion: 'AQAAAAAAAAE=', motivo: 'Error de digitación' }).subscribe();
    const reqAnular = httpMock.expectOne(`${environment.apiUrl}/ventas/1/anular`);
    expect(reqAnular.request.method).toBe('POST');
    expect(reqAnular.request.body).toEqual({
      rowVersion: 'AQAAAAAAAAE=',
      motivo: 'Error de digitación',
    });
    reqAnular.flush({ ventaId: 1, estado: 'Anulada' });
  });

  it('3. ComprobantesVentaService: generar CxC envía body vacío y distingue CREADO (201) vs EXISTENTE (200)', () => {
    let resultadoCreado = '';
    comprobantesVentaSvc.generarCuentaPorCobrar(1).subscribe((r) => {
      resultadoCreado = r.tipoResultado || '';
    });
    const req201 = httpMock.expectOne(`${environment.apiUrl}/comprobantes-venta/1/generar-cuenta-por-cobrar`);
    expect(req201.request.method).toBe('POST');
    expect(req201.request.body).toEqual({});
    req201.flush({ cuentaPorCobrarId: 1, codigo: 'CXC-2026-000001' }, { status: 201, statusText: 'Created' });
    expect(resultadoCreado).toBe('CREADO');

    let resultadoExistente = '';
    comprobantesVentaSvc.generarCuentaPorCobrar(1).subscribe((r) => {
      resultadoExistente = r.tipoResultado || '';
    });
    const req200 = httpMock.expectOne(`${environment.apiUrl}/comprobantes-venta/1/generar-cuenta-por-cobrar`);
    req200.flush({ cuentaPorCobrarId: 1, codigo: 'CXC-2026-000001' }, { status: 200, statusText: 'OK' });
    expect(resultadoExistente).toBe('EXISTENTE');
  });

  it('4. CuentasPorCobrarService: construye query params limpios sin undefined y consulta detalle/movimientos', () => {
    cxcSvc.listar({ sucursalId: 2, clienteId: null, estado: 'Pendiente' }).subscribe();
    const reqList = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/cuentas-por-cobrar` && r.params.get('sucursalId') === '2' && r.params.get('estado') === 'Pendiente' && !r.params.has('clienteId'),
    );
    expect(reqList.request.method).toBe('GET');
    reqList.flush([]);

    cxcSvc.obtenerPorId(1).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/cuentas-por-cobrar/1`).flush({ cuentaPorCobrarId: 1 });

    cxcSvc.obtenerMovimientos(1).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/cuentas-por-cobrar/1/movimientos`).flush([]);
  });

  it('5. CobranzasClienteService: registrar no envía cuentaContableId ni usuarioId; confirmar y aplicar envían RowVersion', () => {
    cobranzasSvc
      .registrar({
        clienteId: 1,
        sucursalId: 2,
        sucursalContableId: 2,
        monedaCodigo: 'pen',
        importeRecibido: 50,
        medioPagoCodigo: 'transferencia',
        cuentaBancariaId: 1,
        referencia: ' op-bcp-20261121-001 ',
        observacion: 'Cobranza parcial',
      })
      .subscribe();

    const reqReg = httpMock.expectOne(`${environment.apiUrl}/cobranzas`);
    expect(reqReg.request.method).toBe('POST');
    expect('cuentaContableId' in reqReg.request.body).toBe(false);
    expect('usuarioId' in reqReg.request.body).toBe(false);
    expect(reqReg.request.body.referencia).toBe('OP-BCP-20261121-001');
    reqReg.flush({ cobranzaClienteId: 1, estado: 'Registrada' }, { status: 201, statusText: 'Created' });

    cobranzasSvc.confirmar(1, { rowVersion: 'RV-1', observacion: 'Verificado' }).subscribe();
    const reqConf = httpMock.expectOne(`${environment.apiUrl}/cobranzas/1/confirmar`);
    expect(reqConf.request.method).toBe('POST');
    expect(reqConf.request.body).toEqual({ rowVersion: 'RV-1', observacion: 'Verificado' });
    reqConf.flush({ cobranzaClienteId: 1, estado: 'Confirmada', rowVersion: 'RV-2' });

    cobranzasSvc
      .aplicar(1, {
        rowVersionCobranza: 'RV-2',
        aplicaciones: [
          {
            cuentaPorCobrarId: 1,
            cuotaCuentaPorCobrarId: 1,
            importeAplicado: 50,
            rowVersionCuentaPorCobrar: 'RV-CXC-1',
          },
        ],
      })
      .subscribe();

    const reqApl = httpMock.expectOne(`${environment.apiUrl}/cobranzas/1/aplicar`);
    expect(reqApl.request.method).toBe('POST');
    expect(reqApl.request.body.rowVersionCobranza).toBe('RV-2');
    expect(reqApl.request.body.aplicaciones[0].rowVersionCuentaPorCobrar).toBe('RV-CXC-1');
    reqApl.flush({ cobranzaClienteId: 1, estado: 'Aplicada', rowVersion: 'RV-3' });
  });

  it('6. ContabilidadFase2Service: consume los 4 endpoints literales de asientos y distingue EXISTENTE', () => {
    let resTipo = '';
    contabilidadF2Svc.generarReconocimientoVenta(1).subscribe((r) => (resTipo = r.tipoResultado || ''));
    const r1 = httpMock.expectOne(`${environment.apiUrl}/asientos-contables/reconocimiento-venta/1`);
    expect(r1.request.method).toBe('POST');
    r1.flush({ asientoContableId: 10 }, { status: 200, statusText: 'OK' });
    expect(resTipo).toBe('EXISTENTE');

    contabilidadF2Svc.generarCostoVenta(1).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/asientos-contables/costo-venta/1`).flush({ asientoContableId: 11 }, { status: 201, statusText: 'Created' });

    contabilidadF2Svc.generarDestinoCompra(10).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/asientos-contables/destino-compra/10`).flush({ asientoContableId: 12 }, { status: 201, statusText: 'Created' });

    contabilidadF2Svc.generarAsientoCobranza(1).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/asientos-contables/cobranza/1`).flush({ asientoContableId: 13 }, { status: 201, statusText: 'Created' });
  });

  it('7. LibrosContablesService: consulta Diario, Mayor, Balance y descarga CSV como Blob sin params undefined', () => {
    librosSvc.consultarLibroDiario({ ejercicio: 2026, periodo: 11, pagina: 1, tamanoPagina: 50, documento: undefined }).subscribe();
    const rDiario = httpMock.expectOne(
      (r) => r.url === `${environment.apiUrl}/contabilidad/libro-diario` && r.params.get('ejercicio') === '2026' && !r.params.has('documento'),
    );
    expect(rDiario.request.method).toBe('GET');
    rDiario.flush({ items: [], totalRegistros: 14, totalDebeConsulta: 273.65, totalHaberConsulta: 273.65 });

    librosSvc.exportarLibroDiarioCsv({ ejercicio: 2026 }).subscribe();
    const rCsvDiario = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/contabilidad/libro-diario/exportar`);
    expect(rCsvDiario.request.responseType).toBe('blob');
    rCsvDiario.flush(new Blob(['col1,col2']));

    librosSvc.consultarLibroMayor({ cuentaCodigo: '1212', ejercicio: 2026 }).subscribe();
    httpMock.expectOne((r) => r.url === `${environment.apiUrl}/contabilidad/libro-mayor` && r.params.get('cuentaCodigo') === '1212').flush({ cuentas: [], resumen: { totalCuentas: 0, totalMovimientoDebe: 0, totalMovimientoHaber: 0 } });

    librosSvc.consultarBalanceComprobacion({ ejercicio: 2026, soloConMovimiento: true }).subscribe();
    httpMock.expectOne((r) => r.url === `${environment.apiUrl}/contabilidad/balance-comprobacion` && r.params.get('soloConMovimiento') === 'true').flush({ lineas: [], cuadraMovimientos: true, cuadraSaldos: true });

    librosSvc.exportarBalanceComprobacionCsv({ ejercicio: 2026 }).subscribe();
    const rCsvBal = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/contabilidad/balance-comprobacion/exportar`);
    expect(rCsvBal.request.responseType).toBe('blob');
    rCsvBal.flush(new Blob(['codigo,nombre']));
  });

  it('8. Errores 403, 409 y 422 se propagan sin reintento automático', () => {
    let status403 = 0;
    cobranzasSvc.confirmar(1, { rowVersion: 'RV-1' }).subscribe({
      error: (err: HttpErrorResponse) => (status403 = err.status),
    });
    httpMock.expectOne(`${environment.apiUrl}/cobranzas/1/confirmar`).flush(
      { detail: 'El creador no puede confirmar su propia cobranza.' },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(status403).toBe(403);

    let status409 = 0;
    cobranzasSvc.aplicar(1, { rowVersionCobranza: 'OLD', aplicaciones: [] }).subscribe({
      error: (err: HttpErrorResponse) => (status409 = err.status),
    });
    httpMock.expectOne(`${environment.apiUrl}/cobranzas/1/aplicar`).flush(
      { detail: 'RowVersion obsoleto' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(status409).toBe(409);

    let status422 = 0;
    contabilidadF2Svc.generarCostoVenta(1).subscribe({
      error: (err: HttpErrorResponse) => (status422 = err.status),
    });
    httpMock.expectOne(`${environment.apiUrl}/asientos-contables/costo-venta/1`).flush(
      { detail: 'Falta costo valorizado en Kardex.' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    expect(status422).toBe(422);
  });
});
