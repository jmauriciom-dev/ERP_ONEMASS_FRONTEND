import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_CONFIG } from '../../config/api.config';
import { BancosTesoreriaService } from './bancos-tesoreria.service';
import { CajaFondoFijoService } from './caja-fondo-fijo.service';
import { ContabilidadFase3Service } from './contabilidad-fase3.service';
import { ErrorFinanzasService } from './error-finanzas.service';
import { IngresosEgresosTesoreriaService } from './ingresos-egresos-tesoreria.service';

describe('Servicios HTTP y Manejo de Errores - Fase 3', () => {
  let httpMock: HttpTestingController;
  let ingresosEgresos: IngresosEgresosTesoreriaService;
  let cajaFondo: CajaFondoFijoService;
  let bancos: BancosTesoreriaService;
  let contabilidadFase3: ContabilidadFase3Service;
  let errorService: ErrorFinanzasService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    ingresosEgresos = TestBed.inject(IngresosEgresosTesoreriaService);
    cajaFondo = TestBed.inject(CajaFondoFijoService);
    bancos = TestBed.inject(BancosTesoreriaService);
    contabilidadFase3 = TestBed.inject(ContabilidadFase3Service);
    errorService = TestBed.inject(ErrorFinanzasService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('serializa DTO y envía RowVersion intacto en confirmación, aprobación, ejecución y cierre', () => {
    const rv = 'AAAAAAAAB+Q=';

    ingresosEgresos.confirmarIngreso(10, { rowVersion: rv }).subscribe();
    const reqIng = httpMock.expectOne(`${API_CONFIG.baseUrl}/ingresos-tesoreria/10/confirmar`);
    expect(reqIng.request.method).toBe('POST');
    expect(reqIng.request.body).toEqual({ rowVersion: rv });
    reqIng.flush({});

    ingresosEgresos
      .decidirSolicitudEgreso(5, { rowVersion: rv, decision: 'APROBAR', comentario: 'OK' })
      .subscribe();
    const reqDec = httpMock.expectOne(`${API_CONFIG.baseUrl}/solicitudes-egreso/5/decidir`);
    expect(reqDec.request.body).toEqual({ rowVersion: rv, decision: 'APROBAR', comentario: 'OK' });
    reqDec.flush({});

    ingresosEgresos.ejecutarEgreso(7, { rowVersion: rv }).subscribe();
    const reqEgr = httpMock.expectOne(`${API_CONFIG.baseUrl}/egresos-tesoreria/7/ejecutar`);
    expect(reqEgr.request.body).toEqual({ rowVersion: rv });
    reqEgr.flush({});

    cajaFondo
      .cerrarCaja(2, { rowVersion: rv, saldoContado: 250, motivoDiferencia: 'Cuadre', observacion: null })
      .subscribe();
    const reqCierre = httpMock.expectOne(`${API_CONFIG.baseUrl}/cajas/2/cerrar`);
    expect(reqCierre.request.body.rowVersion).toBe(rv);
    reqCierre.flush({});
  });

  it('invoca endpoints de fondos fijos, rendiciones, reposiciones, transferencias, depósito/retiro y comisión', () => {
    cajaFondo
      .reponerFondoFijo(3, {
        rowVersionRendicion: 'RV==',
        importeRepuesto: 120,
        medioPagoCodigo: 'TRANSFERENCIA',
        cuentaBancariaId: 1,
        cajaId: null,
        referencia: 'REP-001',
      })
      .subscribe();
    const reqRep = httpMock.expectOne(`${API_CONFIG.baseUrl}/rendiciones-fondo/3/reponer`);
    expect(reqRep.request.body.rowVersionRendicion).toBe('RV==');
    reqRep.flush({});

    bancos
      .registrarDepositoCajaBanco({
        cajaId: 1,
        cuentaBancariaId: 2,
        importe: 300,
        referencia: 'DEP-001',
        concepto: 'Depósito cierre',
      })
      .subscribe();
    httpMock.expectOne(`${API_CONFIG.baseUrl}/movimientos-bancarios/deposito-caja-banco`).flush({});

    bancos
      .registrarRetiroBancoCaja({
        cajaId: 1,
        cuentaBancariaId: 2,
        importe: 150,
        referencia: 'RET-001',
        concepto: 'Retiro efectivo',
      })
      .subscribe();
    httpMock.expectOne(`${API_CONFIG.baseUrl}/movimientos-bancarios/retiro-banco-caja`).flush({});

    bancos
      .registrarComisionBancaria({
        cuentaBancariaId: 2,
        sucursalId: 1,
        importe: 15,
        referencia: 'COM-001',
        concepto: 'Comisión mantenimiento',
      })
      .subscribe();
    httpMock.expectOne(`${API_CONFIG.baseUrl}/comisiones-bancarias`).flush({});
  });

  it('reconoce idempotencia 201 CREADO y 200 EXISTENTE en ContabilidadFase3Service', () => {
    let estadoPrimero = '';
    contabilidadFase3.generarAsientoIngreso(1).subscribe((r) => (estadoPrimero = r.tipoResultado));
    const req1 = httpMock.expectOne(`${API_CONFIG.baseUrl}/asientos-contables/ingreso-tesoreria/1`);
    req1.flush(
      { asientoContableId: 12, numeroAsiento: 'ING-2026-000012' },
      { status: 201, statusText: 'Created' },
    );
    expect(estadoPrimero).toBe('CREADO');

    let estadoSegundo = '';
    contabilidadFase3.generarAsientoComisionBancaria(4).subscribe((r) => (estadoSegundo = r.tipoResultado));
    const req2 = httpMock.expectOne(`${API_CONFIG.baseUrl}/asientos-contables/comision-bancaria/4`);
    req2.flush(
      { asientoContableId: 15, numeroAsiento: 'COM-2026-000015' },
      { status: 200, statusText: 'OK' },
    );
    expect(estadoSegundo).toBe('EXISTENTE');
  });

  it('maneja HTTP 400, 401, 403, 404, 409, 422 y 500 de forma segura', () => {
    const e400 = errorService.procesarError(
      new HttpErrorResponse({ status: 400, error: { mensaje: 'Importe inválido.' } }),
    );
    expect(e400.categoria).toBe('VALIDACION');
    expect(e400.mensaje).toBe('Importe inválido.');

    const e401 = errorService.procesarError(new HttpErrorResponse({ status: 401 }));
    expect(e401.categoria).toBe('SESION_EXPIRADA');

    const e403 = errorService.procesarError(
      new HttpErrorResponse({
        status: 403,
        error: { mensaje: 'Segregación de funciones: el creador no puede aprobar.' },
      }),
    );
    expect(e403.categoria).toBe('SEPARACION_FUNCIONES');

    const e404 = errorService.procesarError(
      new HttpErrorResponse({ status: 404, error: { mensaje: 'No existe el ingreso 99.' } }),
    );
    expect(e404.categoria).toBe('NO_ENCONTRADO');

    const e409 = errorService.procesarError(
      new HttpErrorResponse({
        status: 409,
        error: { mensaje: 'La sesión de caja fue modificada concurrentemente.' },
      }),
    );
    expect(e409.categoria).toBe('CONFLICTO_ROW_VERSION');
    expect(e409.esConflictoRowVersion).toBe(true);

    const e422 = errorService.procesarError(
      new HttpErrorResponse({
        status: 422,
        error: { mensaje: 'Saldo insuficiente en caja.' },
      }),
    );
    expect(e422.categoria).toBe('PRERREQUISITO_FUNCIONAL');
    expect(e422.mensaje).toContain('Saldo insuficiente');

    const e500 = errorService.procesarError(
      new HttpErrorResponse({
        status: 500,
        error: { detail: 'Data Source=srv;Password=secret;Bearer eyJabc.def.ghi' },
      }),
    );
    expect(e500.categoria).toBe('ERROR_SERVIDOR');
    expect(e500.mensaje).not.toContain('Password');
    expect(e500.mensaje).not.toContain('Bearer');
  });

  it('envía ?sucursalId en movimientos, transferencias y comisiones bancarias solo cuando es válido', () => {
    bancos.listarMovimientosBancarios({ sucursalId: 3 }).subscribe();
    const reqMov = httpMock.expectOne(
      (req) => req.url === `${API_CONFIG.baseUrl}/movimientos-bancarios`,
    );
    expect(reqMov.request.params.get('sucursalId')).toBe('3');
    reqMov.flush([]);

    bancos.listarTransferencias(3).subscribe();
    const reqTrf = httpMock.expectOne(
      (req) => req.url === `${API_CONFIG.baseUrl}/transferencias-bancarias`,
    );
    expect(reqTrf.request.params.get('sucursalId')).toBe('3');
    reqTrf.flush([]);

    bancos.listarComisiones(null, 3).subscribe();
    const reqCom = httpMock.expectOne(
      (req) => req.url === `${API_CONFIG.baseUrl}/comisiones-bancarias`,
    );
    expect(reqCom.request.params.get('sucursalId')).toBe('3');
    expect(reqCom.request.params.has('cuentaBancariaId')).toBe(false);
    reqCom.flush([]);

    bancos.listarTransferencias(null).subscribe();
    const reqSinSucursal = httpMock.expectOne(
      (req) => req.url === `${API_CONFIG.baseUrl}/transferencias-bancarias`,
    );
    expect(reqSinSucursal.request.params.has('sucursalId')).toBe(false);
    reqSinSucursal.flush([]);
  });
});
