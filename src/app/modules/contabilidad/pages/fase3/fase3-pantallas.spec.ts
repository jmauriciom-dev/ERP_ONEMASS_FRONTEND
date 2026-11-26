import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { API_CONFIG } from '../../../../core/config/api.config';
import { AuthService, UsuarioErp } from '../../../../core/services/auth';
import { AprobacionesEgreso } from './aprobaciones-egreso/aprobaciones-egreso';
import { CajasOperacion } from './cajas-operacion/cajas-operacion';
import { ComisionesBancarias } from './comisiones-bancarias/comisiones-bancarias';
import { EgresosTesoreria } from './egresos-tesoreria/egresos-tesoreria';
import { FondosFijos } from './fondos-fijos/fondos-fijos';
import { IngresosTesoreria } from './ingresos-tesoreria/ingresos-tesoreria';
import { OperacionesCajaBanco } from './operaciones-caja-banco/operaciones-caja-banco';
import { OperacionesContablesFase3 } from './operaciones-contables-fase3/operaciones-contables-fase3';
import { SolicitudesEgreso } from './solicitudes-egreso/solicitudes-egreso';
import { TransferenciasBancarias } from './transferencias-bancarias/transferencias-bancarias';

function usuarioMock(usuarioId: number, roles: string[]): UsuarioErp {
  return {
    usuarioId,
    correo: 'operador@tiendasmass.pe',
    nombre: 'Operador',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  };
}

describe('Pantallas Fase 3 - Validaciones Operativas, SoD, RowVersion e Idempotencia', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function flushVacio(httpMock: HttpTestingController, baseUrl: string, urls: string[]) {
    for (const u of urls) {
      httpMock.match(`${baseUrl}${u}`).forEach((r) => r.flush([]));
    }
  }

  it('Ingresos: valida exclusividad caja/banco (EFECTIVO vs TRANSFERENCIA) y tipo de cambio distinto a PEN', async () => {
    await TestBed.configureTestingModule({
      imports: [IngresosTesoreria],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(10, ['ANALISTA_INGRESOS']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(IngresosTesoreria);
    fix.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/ingresos-tesoreria',
      '/categorias-ingreso',
      '/cajas',
      '/cuentas-bancarias',
      '/centros-costo',
      '/catalogos/sucursales',
    ]);

    const comp = fix.componentInstance;
    comp.form.sucursalId = 1;
    comp.form.categoriaIngresoId = 1;
    comp.form.importe = 250;
    comp.form.referencia = 'REF-001';
    comp.form.documentoNumero = '001';
    comp.form.concepto = 'Ingreso prueba';

    comp.form.medioPagoCodigo = 'EFECTIVO';
    comp.form.cuentaBancariaId = 2;
    comp.form.cajaId = null;
    expect(comp.formularioValido).toBe(false);
    expect(comp.erroresFormulario.some((e) => e.includes('EFECTIVO'))).toBe(true);

    comp.alCambiarMedioPago();
    expect(comp.form.cuentaBancariaId).toBeNull();
    comp.form.cajaId = 1;
    expect(comp.formularioValido).toBe(true);

    comp.form.monedaCodigo = 'USD';
    comp.form.tipoCambio = null;
    expect(comp.formularioValido).toBe(false);
    comp.form.tipoCambio = 3.75;
    comp.form.medioPagoCodigo = 'TRANSFERENCIA';
    comp.alCambiarMedioPago();
    comp.form.cuentaBancariaId = 3;
    expect(comp.formularioValido).toBe(true);
    httpMock.verify();
  });

  it('Solicitudes y Aprobaciones: cuenta 636 exige CentroCostoId y bloquea SoD/comentario vacío', async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudesEgreso, AprobacionesEgreso],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(20, ['ANALISTA_EGRESOS', 'APROBADOR_EGRESOS']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fixSol = TestBed.createComponent(SolicitudesEgreso);
    fixSol.detectChanges();
    httpMock.expectOne(`${API_CONFIG.baseUrl}/solicitudes-egreso`).flush([]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/categorias-egreso`).flush([
      {
        categoriaEgresoId: 5,
        codigo: 'ENERGIA',
        nombre: 'Energía eléctrica',
        cuentaContableId: 50,
        codigoCuenta: '6361',
        requiereCentroCosto: true,
        esAnticipo: false,
        habilitado: true,
      },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/centros-costo`).flush([]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush([]);

    const sol = fixSol.componentInstance;
    sol.form.sucursalId = 1;
    sol.form.categoriaEgresoId = 5;
    sol.form.beneficiarioNombre = 'Luz del Sur';
    sol.form.importeSolicitado = 180;
    sol.form.concepto = 'Recibo';
    sol.form.documentoSustento = 'REC-001';
    sol.form.centroCostoId = null;
    expect(sol.exigeCentroCosto).toBe(true);
    expect(sol.formularioValido).toBe(false);
    sol.form.centroCostoId = 1;
    expect(sol.formularioValido).toBe(true);

    const fixAp = TestBed.createComponent(AprobacionesEgreso);
    fixAp.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, ['/solicitudes-egreso', '/catalogos/sucursales']);
    const ap = fixAp.componentInstance;
    ap.seleccionada = {
      solicitudEgresoId: 1,
      codigo: 'SOL-001',
      solicitanteUsuarioId: 20,
      sucursalId: 1,
      centroCostoId: 1,
      categoriaEgresoId: 5,
      categoriaNombre: 'Energía',
      beneficiarioTipo: 'PROVEEDOR',
      beneficiarioNombre: 'Luz del Sur',
      fechaSolicitud: '2026-11-26',
      monedaCodigo: 'PEN',
      tipoCambio: 1,
      importeSolicitado: 180,
      concepto: 'Recibo',
      documentoSustento: 'REC-001',
      estado: 'EnAprobacion',
      rowVersion: 'RV==',
      aprobaciones: [],
    };
    expect(ap.bloqueadoPorSod).toBe(true);
    expect(ap.puedeDecidirSeleccionada).toBe(false);

    ap.seleccionada.solicitanteUsuarioId = 99;
    ap.decision = 'OBSERVAR';
    ap.comentario = '';
    expect(ap.comentarioObligatorioFaltante).toBe(true);
    expect(ap.puedeDecidirSeleccionada).toBe(false);
    ap.comentario = 'Falta sustento';
    expect(ap.puedeDecidirSeleccionada).toBe(true);
    httpMock.verify();
  });

  it('Ejecución de egresos bloquea SoD cuando actor fue solicitante o aprobador', async () => {
    await TestBed.configureTestingModule({
      imports: [EgresosTesoreria],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(30, ['EJECUTOR_TESORERIA']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(EgresosTesoreria);
    fix.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/egresos-tesoreria',
      '/cajas',
      '/cuentas-bancarias',
      '/catalogos/sucursales',
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/solicitudes-egreso`).flush([
      {
        solicitudEgresoId: 11,
        codigo: 'SOL-011',
        solicitanteUsuarioId: 30,
        aprobadoPorUsuarioId: 40,
        sucursalId: 1,
        categoriaEgresoId: 1,
        categoriaNombre: 'Servicios',
        beneficiarioTipo: 'PROVEEDOR',
        beneficiarioNombre: 'Proveedor',
        fechaSolicitud: '2026-11-26',
        monedaCodigo: 'PEN',
        tipoCambio: 1,
        importeSolicitado: 100,
        concepto: 'Pago',
        documentoSustento: 'F001',
        estado: 'Aprobada',
        rowVersion: 'RV==',
        aprobaciones: [],
      },
    ]);

    const comp = fix.componentInstance;
    comp.form.solicitudEgresoId = 11;
    expect(comp.bloqueadoRegistroSod).toBe(true);
    expect(comp.formularioValido).toBe(false);
    httpMock.verify();
  });

  it('Cajas: bloquea segunda sesión abierta, calcula arqueo previo y exige motivo/tolerancia al cerrar', async () => {
    await TestBed.configureTestingModule({
      imports: [CajasOperacion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(40, ['CAJERO_TESORERIA']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(CajasOperacion);
    fix.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/cajas',
      '/catalogos/sucursales',
    ]);

    const comp = fix.componentInstance;
    comp.cajaSeleccionada = {
      cajaId: 1,
      codigo: 'CAJ-01',
      nombre: 'Caja Principal',
      sucursalId: 1,
      monedaCodigo: 'PEN',
      cuentaContableId: 10,
      toleranciaDiferencia: 5,
      estado: 'Activa',
      sesionAbiertaId: 101,
      saldoTeoricoActual: 200,
      rowVersion: 'RV==',
    };
    comp.sesiones = [
      {
        cajaSesionId: 101,
        cajaId: 1,
        usuarioAperturaId: 40,
        fechaHoraApertura: '2026-11-26T08:00:00',
        saldoInicial: 200,
        saldoTeorico: 200,
        estado: 'Abierta',
        rowVersion: 'SES-RV==',
        movimientos: [],
        arqueos: [],
      },
    ];

    expect(comp.tieneSesionAbierta).toBe(true);
    comp.lineasArqueo[0].cantidad = 1; // 200
    comp.arqueoOtrosMedios = 10;
    expect(comp.totalContadoPreview).toBe(210);
    expect(comp.diferenciaArqueoPreview).toBe(10);

    comp.formCierre.saldoContado = 210;
    comp.formCierre.motivoDiferencia = '';
    expect(comp.faltaMotivoCierre).toBe(true);
    expect(comp.cierreSuperaTolerancia).toBe(true);
    expect(comp.puedeCerrarSesion).toBe(false);

    comp.formCierre.motivoDiferencia = 'Sobrante en arqueo';
    expect(comp.puedeCerrarSesion).toBe(true);
    httpMock.verify();
  });

  it('Fondo fijo: detecta comprobantes duplicados y muestra aviso obligatorio de entrega sin gasto', async () => {
    await TestBed.configureTestingModule({
      imports: [FondosFijos],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(50, ['RESPONSABLE_FONDO_FIJO']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(FondosFijos);
    fix.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/fondos-fijos',
      '/rendiciones-fondo',
      '/cajas',
      '/cuentas-bancarias',
      '/categorias-egreso',
      '/centros-costo',
      '/catalogos/sucursales',
    ]);

    expect(fix.nativeElement.textContent).toContain(
      'La entrega no reconoce gasto. El gasto se reconoce al aprobar la rendición.',
    );

    const comp = fix.componentInstance;
    comp.comprobantesForm = [
      {
        fechaGasto: '2026-11-26',
        categoriaEgresoId: 1,
        centroCostoId: null,
        tipoDocumento: 'BOLETA',
        serieDocumento: 'B001',
        numeroDocumento: '100',
        rucProveedor: '20601234567',
        nombreProveedor: 'Prov',
        concepto: 'Movilidad',
        importe: 20,
      },
      {
        fechaGasto: '2026-11-26',
        categoriaEgresoId: 1,
        centroCostoId: null,
        tipoDocumento: 'BOLETA',
        serieDocumento: 'b001',
        numeroDocumento: '100',
        rucProveedor: '20601234567',
        nombreProveedor: 'Prov',
        concepto: 'Duplicado',
        importe: 20,
      },
    ];
    expect(comp.comprobantesDuplicadosMensaje).toContain('duplicado');
    httpMock.verify();
  });

  it('Bancos (Transferencias, Caja-Banco, Comisiones): enmascara cuentas, bloquea misma cuenta, exige TC y muestra avisos', async () => {
    await TestBed.configureTestingModule({
      imports: [TransferenciasBancarias, OperacionesCajaBanco, ComisionesBancarias],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(60, ['EJECUTOR_TESORERIA']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fixTr = TestBed.createComponent(TransferenciasBancarias);
    fixTr.detectChanges();
    httpMock.expectOne(`${API_CONFIG.baseUrl}/transferencias-bancarias`).flush([]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/cuentas-bancarias`).flush([
      {
        cuentaBancariaId: 1,
        entidadBancariaId: 1,
        entidadBancariaNombre: 'BCP',
        numeroCuentaEnmascarado: '191000000001',
        tipoCuentaCodigo: 'CORRIENTE',
        monedaCodigo: 'PEN',
        habilitado: true,
        rowVersion: 'RV1',
      },
      {
        cuentaBancariaId: 2,
        entidadBancariaId: 2,
        entidadBancariaNombre: 'BBVA',
        numeroCuentaEnmascarado: '****5030',
        tipoCuentaCodigo: 'CORRIENTE',
        monedaCodigo: 'USD',
        habilitado: true,
        rowVersion: 'RV2',
      },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush([]);
    fixTr.detectChanges();

    expect(fixTr.nativeElement.textContent).toContain(
      'Las transferencias entre cuentas propias no reconocen ingreso ni gasto.',
    );
    expect(fixTr.nativeElement.textContent).toContain('****0001');
    expect(fixTr.nativeElement.textContent).toContain('****5030');
    expect(fixTr.nativeElement.textContent).not.toContain('191000000001');

    const tr = fixTr.componentInstance;
    tr.form.cuentaOrigenId = 1;
    tr.form.cuentaDestinoId = 1;
    tr.form.sucursalOrigenId = 1;
    tr.form.sucursalDestinoId = 1;
    tr.form.importeOrigen = 100;
    tr.form.referencia = 'TRF-001';
    tr.form.concepto = 'Traslado';
    expect(tr.mismaCuentaSeleccionada).toBe(true);
    expect(tr.formularioValido).toBe(false);

    tr.form.cuentaDestinoId = 2;
    expect(tr.monedasDiferentes).toBe(true);
    expect(tr.formularioValido).toBe(false);
    tr.form.tipoCambio = 3.75;
    expect(tr.formularioValido).toBe(true);

    const fixCb = TestBed.createComponent(OperacionesCajaBanco);
    fixCb.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, ['/cajas', '/cuentas-bancarias', '/movimientos-bancarios']);
    expect(fixCb.componentInstance.formularioValido).toBe(false);

    const fixCom = TestBed.createComponent(ComisionesBancarias);
    fixCom.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/comisiones-bancarias',
      '/cuentas-bancarias',
      '/categorias-egreso',
      '/centros-costo',
      '/catalogos/sucursales',
    ]);
    expect(fixCom.nativeElement.textContent).toContain('6391 / 1041');
    httpMock.verify();
  });

  it('Contabilización Fase 3: maneja EXISTENTE sin error, bloquea doble envío y contabiliza con RowVersion', async () => {
    await TestBed.configureTestingModule({
      imports: [OperacionesContablesFase3],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(70, ['CONTADOR_GENERAL']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(OperacionesContablesFase3);
    fix.detectChanges();
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/ingresos-tesoreria',
      '/egresos-tesoreria',
      '/rendiciones-fondo',
      '/transferencias-bancarias',
      '/comisiones-bancarias',
    ]);

    const comp = fix.componentInstance;
    comp.operacionActiva = 'INGRESO_TESORERIA';
    comp.documentoIdInput = 1;
    comp.generarAsiento();
    comp.generarAsiento(); // doble envío bloqueado mientras generando === true

    const reqGen = httpMock.expectOne(
      `${API_CONFIG.baseUrl}/asientos-contables/ingreso-tesoreria/1`,
    );
    reqGen.flush(
      {
        asientoContableId: 25,
        numeroAsiento: 'ING-2026-000025',
        documentoTipo: 'INGRESO_TESORERIA',
        documentoId: 1,
        sucursalId: 1,
        fechaContable: '2026-11-26',
        tipoOperacionCodigo: 'INGRESO_TESORERIA',
        monedaCodigo: 'PEN',
        tipoCambio: 1,
        glosa: 'Ingreso tesorería',
        totalDebe: 250,
        totalHaber: 250,
        estado: 'Propuesto',
        tipoResultado: 'EXISTENTE',
        mensaje: 'Asiento ya existente.',
        rowVersionAsiento: 'AS-RV==',
        detalles: [],
      },
      { status: 200, statusText: 'OK' },
    );

    expect(comp.mensajeError).toBe('');
    expect(comp.mensajeExito).toContain('EXISTENTE');
    expect(comp.puedeContabilizar).toBe(true);

    comp.ejecutarContabilizacion();
    const reqCont = httpMock.expectOne(`${API_CONFIG.baseUrl}/asientos-contables/25/contabilizar`);
    expect(reqCont.request.body).toEqual({ rowVersion: 'AS-RV==' });
    reqCont.flush({
      asientoContableId: 25,
      numeroAsiento: 'ING-2026-000025',
      estado: 'Contabilizado',
      fechaContabilizacion: '2026-11-26',
      mensaje: 'Contabilizado',
      rowVersion: 'AS-RV-2==',
    });
    flushVacio(httpMock, API_CONFIG.baseUrl, [
      '/ingresos-tesoreria',
      '/egresos-tesoreria',
      '/rendiciones-fondo',
      '/transferencias-bancarias',
      '/comisiones-bancarias',
    ]);

    expect(comp.asiento?.estado).toBe('Contabilizado');
    httpMock.verify();
  });
});
