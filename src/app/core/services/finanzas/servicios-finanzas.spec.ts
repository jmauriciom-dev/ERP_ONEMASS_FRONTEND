import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import {
  AsientosContablesService,
  AutorizacionesPagoService,
  ComprobantesProveedorService,
  CuentasBancariasService,
  CuentasContablesService,
  CuentasPorPagarService,
  EntidadesBancariasService,
  OrdenesPagoService,
  PagosProveedorService,
  ParametrizacionesContablesService,
  PeriodosContablesService,
  ProgramacionesPagoService,
} from './index';

describe('Servicios HTTP Financieros - Contrato, Rutas, Auditoría y Concurrencia', () => {
  let httpMock: HttpTestingController;

  let comprobantesSvc: ComprobantesProveedorService;
  let cxpSvc: CuentasPorPagarService;
  let programacionesSvc: ProgramacionesPagoService;
  let autorizacionesSvc: AutorizacionesPagoService;
  let ordenesSvc: OrdenesPagoService;
  let pagosSvc: PagosProveedorService;
  let asientosSvc: AsientosContablesService;
  let entidadesSvc: EntidadesBancariasService;
  let cuentasBancariasSvc: CuentasBancariasService;
  let cuentasContablesSvc: CuentasContablesService;
  let periodosSvc: PeriodosContablesService;
  let parametrizacionesSvc: ParametrizacionesContablesService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ComprobantesProveedorService,
        CuentasPorPagarService,
        ProgramacionesPagoService,
        AutorizacionesPagoService,
        OrdenesPagoService,
        PagosProveedorService,
        AsientosContablesService,
        EntidadesBancariasService,
        CuentasBancariasService,
        CuentasContablesService,
        PeriodosContablesService,
        ParametrizacionesContablesService,
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    comprobantesSvc = TestBed.inject(ComprobantesProveedorService);
    cxpSvc = TestBed.inject(CuentasPorPagarService);
    programacionesSvc = TestBed.inject(ProgramacionesPagoService);
    autorizacionesSvc = TestBed.inject(AutorizacionesPagoService);
    ordenesSvc = TestBed.inject(OrdenesPagoService);
    pagosSvc = TestBed.inject(PagosProveedorService);
    asientosSvc = TestBed.inject(AsientosContablesService);
    entidadesSvc = TestBed.inject(EntidadesBancariasService);
    cuentasBancariasSvc = TestBed.inject(CuentasBancariasService);
    cuentasContablesSvc = TestBed.inject(CuentasContablesService);
    periodosSvc = TestBed.inject(PeriodosContablesService);
    parametrizacionesSvc = TestBed.inject(ParametrizacionesContablesService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('8. Todos los servicios financieros usan environment.apiUrl y no endpoints hardcodeados', () => {
    expect(environment.apiUrl).toBeDefined();

    comprobantesSvc.listar().subscribe();
    const req1 = httpMock.expectOne(`${environment.apiUrl}/comprobantes-proveedor`);
    expect(req1.request.url.startsWith(environment.apiUrl)).toBe(true);
    req1.flush([]);

    cxpSvc.listar().subscribe();
    const req2 = httpMock.expectOne(`${environment.apiUrl}/cuentas-por-pagar`);
    expect(req2.request.url.startsWith(environment.apiUrl)).toBe(true);
    req2.flush([]);

    programacionesSvc.listar().subscribe();
    const req3 = httpMock.expectOne(`${environment.apiUrl}/programaciones-pago`);
    expect(req3.request.url.startsWith(environment.apiUrl)).toBe(true);
    req3.flush([]);

    entidadesSvc.listar().subscribe();
    const req4 = httpMock.expectOne(`${environment.apiUrl}/entidades-bancarias`);
    expect(req4.request.url.startsWith(environment.apiUrl)).toBe(true);
    req4.flush([]);

    cuentasBancariasSvc.listar().subscribe();
    const req5 = httpMock.expectOne(`${environment.apiUrl}/cuentas-bancarias`);
    expect(req5.request.url.startsWith(environment.apiUrl)).toBe(true);
    req5.flush([]);

    cuentasContablesSvc.listar().subscribe();
    const req6 = httpMock.expectOne(`${environment.apiUrl}/cuentas-contables`);
    expect(req6.request.url.startsWith(environment.apiUrl)).toBe(true);
    req6.flush([]);

    periodosSvc.listar().subscribe();
    const req7 = httpMock.expectOne(`${environment.apiUrl}/periodos-contables`);
    expect(req7.request.url.startsWith(environment.apiUrl)).toBe(true);
    req7.flush([]);

    parametrizacionesSvc.listar().subscribe();
    const req8 = httpMock.expectOne(`${environment.apiUrl}/parametrizaciones-contables`);
    expect(req8.request.url.startsWith(environment.apiUrl)).toBe(true);
    req8.flush([]);
  });

  it('9. Requests de creación y ejecución no contienen UsuarioId ni en body ni en URL', () => {
    programacionesSvc
      .crear({
        fechaProgramacion: '2026-11-19',
        fechaPropuestaPago: '2026-11-20',
        monedaCodigo: 'PEN',
        detalles: [
          {
            cuotaCuentaPorPagarId: 10,
            importeProgramado: 150,
            prioridad: 1,
            descuentoProntoPago: 0,
          },
        ],
      })
      .subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/programaciones-pago`);
    expect(req.request.body).toBeDefined();
    expect((req.request.body as any).usuarioId).toBeUndefined();
    expect((req.request.body as any).UsuarioId).toBeUndefined();
    expect((req.request.body as any).creadoPorUsuarioId).toBeUndefined();
    expect(req.request.urlWithParams.toLowerCase()).not.toContain('usuarioid');
    req.flush({ programacionPagoId: 1, codigo: 'PROG-001' });
  });

  it('10. Requests no contienen UsuarioEjecutorId en ninguna operación', () => {
    ordenesSvc
      .ejecutar(5, {
        resultado: 'Confirmado',
        referenciaBancaria: 'BANCO-OP-20261119-0001',
        codigoRespuesta: '00',
        mensajeRespuesta: 'Procesado',
        importeConfirmado: 150.0,
        rowVersion: 'AQIDBAUGBwg=',
      })
      .subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/ordenes-pago/5/ejecutar`);
    expect(req.request.body).toBeDefined();
    expect((req.request.body as any).usuarioEjecutorId).toBeUndefined();
    expect((req.request.body as any).UsuarioEjecutorId).toBeUndefined();
    expect((req.request.body as any).usuarioId).toBeUndefined();
    expect(req.request.urlWithParams.toLowerCase()).not.toContain('ejecutor');
    req.flush({ ordenPagoId: 5, resultado: 'Confirmado', estadoOrden: 'EJECUTADA' });
  });

  it('11. RowVersion se envía obligatoriamente en operaciones críticas de decisión, orden, ejecución, pago y contabilidad', () => {
    const ROW_VERSION_PRUEBA = 'AQIDBAUGBwg=';

    // 1. Decidir autorización
    autorizacionesSvc
      .decidir(1, 2, {
        decision: 'Aprobada',
        comentario: null,
        rowVersion: ROW_VERSION_PRUEBA,
      })
      .subscribe();
    const reqDec = httpMock.expectOne(
      `${environment.apiUrl}/programaciones-pago/1/autorizaciones/2/decision`,
    );
    expect(reqDec.request.body.rowVersion).toBe(ROW_VERSION_PRUEBA);
    reqDec.flush({ decision: 'Aprobada', rowVersion: 'CAcGBQQDAgE=' });

    // 2. Generar orden de pago
    programacionesSvc
      .generarOrdenPago(1, {
        cuentaBancariaOrigenId: 10,
        rowVersion: ROW_VERSION_PRUEBA,
      })
      .subscribe();
    const reqGen = httpMock.expectOne(
      `${environment.apiUrl}/programaciones-pago/1/generar-orden-pago`,
    );
    expect(reqGen.request.body.rowVersion).toBe(ROW_VERSION_PRUEBA);
    reqGen.flush({ ordenPagoId: 100, codigo: 'OP-001', rowVersion: 'CAcGBQQDAgE=' });

    // 3. Aplicar pago proveedor
    pagosSvc
      .aplicar(50, {
        rowVersionPagoProveedor: ROW_VERSION_PRUEBA,
        rowVersionProgramacionPago: 'CAcGBQQDAgE=',
      })
      .subscribe();
    const reqApl = httpMock.expectOne(`${environment.apiUrl}/pagos-proveedor/50/aplicar`);
    expect(reqApl.request.body.rowVersionPagoProveedor).toBe(ROW_VERSION_PRUEBA);
    expect(reqApl.request.body.rowVersionProgramacionPago).toBe('CAcGBQQDAgE=');
    reqApl.flush({ pagoProveedorId: 50, estadoPago: 'APLICADO' });

    // 4. Generar asiento contable
    pagosSvc
      .generarAsientoContable(50, {
        rowVersionPagoProveedor: ROW_VERSION_PRUEBA,
      })
      .subscribe();
    const reqGenAsiento = httpMock.expectOne(
      `${environment.apiUrl}/pagos-proveedor/50/generar-asiento-contable`,
    );
    expect(reqGenAsiento.request.body.rowVersionPagoProveedor).toBe(ROW_VERSION_PRUEBA);
    reqGenAsiento.flush({ asientoContableId: 300, rowVersion: 'DAcGBQQDAgE=' });

    // 5. Contabilizar asiento
    asientosSvc
      .contabilizar(300, {
        rowVersion: ROW_VERSION_PRUEBA,
      })
      .subscribe();
    const reqCont = httpMock.expectOne(
      `${environment.apiUrl}/asientos-contables/300/contabilizar`,
    );
    expect(reqCont.request.body.rowVersion).toBe(ROW_VERSION_PRUEBA);
    reqCont.flush({ asientoContableId: 300, estado: 'CONTABILIZADO' });
  });

  it('envía ?sucursalId en ProgramacionesPagoService.listar solo cuando es entero positivo', () => {
    programacionesSvc.listar(4).subscribe();
    const reqConSucursal = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/programaciones-pago`,
    );
    expect(reqConSucursal.request.params.get('sucursalId')).toBe('4');
    reqConSucursal.flush([]);

    programacionesSvc.listar(null).subscribe();
    const reqSinSucursal = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/programaciones-pago`,
    );
    expect(reqSinSucursal.request.params.has('sucursalId')).toBe(false);
    reqSinSucursal.flush([]);
  });
});
