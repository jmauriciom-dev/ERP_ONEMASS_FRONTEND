import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_CONFIG } from '../../../../../core/config/api.config';
import {
  obtenerRolesConciliacionEscritura,
  obtenerRolesConciliacionLectura,
  ROL_GENERAL_PRUEBAS,
} from '../../../../../core/config/acceso.config';
import { MENU } from '../../../../../core/config/menu.config';
import { roleGuard } from '../../../../../core/guards/role.guard';
import { ConciliacionBancariaDetalleDto } from '../../../../../core/models/finanzas';
import { AuthService, UsuarioErp } from '../../../../../core/services/auth';
import { TopNav } from '../../../../../layout/components/top-nav/top-nav';
import { CONTABILIDAD_ROUTES } from '../../../contabilidad.routes';
import { ConciliacionBancariaDetalle } from './conciliacion-bancaria-detalle/conciliacion-bancaria-detalle';
import { ConciliacionBancariaLista } from './conciliacion-bancaria-lista/conciliacion-bancaria-lista';

function usuarioMock(usuarioId: number, roles: string[]): UsuarioErp {
  return {
    usuarioId,
    correo: 'usuario@tiendasmass.pe',
    nombre: 'Usuario',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  };
}

function detalleMock(estado: 'Borrador' | 'EnProceso' | 'Cerrada' = 'EnProceso'): ConciliacionBancariaDetalleDto {
  return {
    conciliacionBancariaId: 10,
    codigo: 'CONC-202611-000010',
    cuentaBancariaId: 1,
    entidadBancariaNombre: 'Banco de Crédito',
    numeroCuentaEnmascarado: '****0-44',
    monedaCodigo: 'PEN',
    anio: 2026,
    mes: 11,
    saldoInicialBanco: 100,
    saldoFinalExtracto: 450,
    saldoSegunLibros: 350,
    diferencia: 100,
    totalAbonosExtracto: 350,
    totalCargosExtracto: 0,
    saldoExtractoCalculado: 450,
    abonosLibrosEnTransito: 0,
    cargosLibrosEnTransito: 0,
    abonosBancoNoRegistrados: 350,
    cargosBancoNoRegistrados: 0,
    diferenciaConciliada: 0,
    estado,
    observacion: 'Prueba',
    cerradoPorUsuarioId: estado === 'Cerrada' ? 1 : null,
    fechaCierreUtc: estado === 'Cerrada' ? '2026-11-26T20:00:00Z' : null,
    rowVersion: 'RV-CONC-1==',
    lineas: [
      {
        extractoBancarioLineaId: 101,
        numeroLinea: 1,
        fecha: '2026-11-21',
        referencia: 'OP-BCP-001',
        referenciaNormalizada: 'OPBCP001',
        descripcion: 'Abono cliente',
        cargo: 0,
        abono: 350,
        estado: 'Pendiente',
        movimientoBancarioId: null,
        esEmparejamientoManual: false,
        fechaEmparejamientoUtc: null,
        rowVersion: 'RV-L1==',
      },
      {
        extractoBancarioLineaId: 102,
        numeroLinea: 2,
        fecha: '2026-11-22',
        referencia: 'COM-001',
        referenciaNormalizada: 'COM001',
        descripcion: 'Comisión',
        cargo: 15,
        abono: 0,
        estado: 'Conciliada',
        movimientoBancarioId: 50,
        esEmparejamientoManual: true,
        fechaEmparejamientoUtc: '2026-11-22T15:00:00Z',
        rowVersion: 'RV-L2==',
      },
    ],
  };
}

describe('Fase 4A — Conciliación Bancaria (Permisos, Rutas y Flujos)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('permite lectura y escritura por rol, excluye ADMIN_ERP y limita ACCESO_GENERAL_PRUEBAS a Dev/Test', () => {
    const lecturaDev = obtenerRolesConciliacionLectura(true);
    const lecturaProd = obtenerRolesConciliacionLectura(false);
    const escrituraDev = obtenerRolesConciliacionEscritura(true);
    const escrituraProd = obtenerRolesConciliacionEscritura(false);

    expect(lecturaProd).toEqual(['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA']);
    expect(escrituraProd).toEqual(['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA']);
    expect(lecturaDev).toContain(ROL_GENERAL_PRUEBAS);
    expect(escrituraDev).toContain(ROL_GENERAL_PRUEBAS);
    expect(lecturaDev).not.toContain('ADMIN_ERP');

    const grupoBancos = MENU.find((m) => m.ruta === '/contabilidad')?.grupos.find((g) => g.nombre === 'Bancos');
    const opcion = grupoBancos?.opciones.find((o) => o.ruta === '/contabilidad/bancos/conciliacion');
    expect(opcion).toBeDefined();

    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    vi.spyOn(auth, 'verificar').mockImplementation(() => of(auth.usuario()));
    const rutaLista = CONTABILIDAD_ROUTES.find((r) => r.path === 'bancos/conciliacion');
    expect(rutaLista).toBeDefined();

    auth.usuario.set(usuarioMock(1, ['ADMIN_ERP']));
    const resAdmin = TestBed.runInInjectionContext(() =>
      roleGuard({ data: rutaLista?.data ?? {} } as any, { url: '/contabilidad/bancos/conciliacion' } as any),
    );
    return firstValueFrom(resAdmin as Observable<boolean | UrlTree>).then((val) => {
      expect(val).not.toBe(true);
      expect(router.serializeUrl(val as UrlTree)).toBe('/acceso-denegado');

      auth.usuario.set(usuarioMock(2, ['AUDITOR']));
      const resAuditor = TestBed.runInInjectionContext(() =>
        roleGuard({ data: rutaLista?.data ?? {} } as any, { url: '/contabilidad/bancos/conciliacion' } as any),
      );
      return firstValueFrom(resAuditor as Observable<boolean | UrlTree>);
    }).then((val2) => {
      expect(val2).toBe(true);
    });
  });

  it('TopNav muestra Conciliación bancaria a CONTADOR_GENERAL y la oculta a ADMIN_ERP', async () => {
    await TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    const fix = TestBed.createComponent(TopNav);
    const bancOp = MENU.find((m) => m.ruta === '/contabilidad')!
      .grupos.find((g) => g.nombre === 'Bancos')!.opciones;

    auth.usuario.set(usuarioMock(1, ['CONTADOR_GENERAL']));
    expect(
      fix.componentInstance.opcionesVisibles(bancOp).some((o) => o.ruta === '/contabilidad/bancos/conciliacion'),
    ).toBe(true);

    auth.usuario.set(usuarioMock(2, ['ADMIN_ERP']));
    expect(
      fix.componentInstance.opcionesVisibles(bancOp).some((o) => o.ruta === '/contabilidad/bancos/conciliacion'),
    ).toBe(false);
  });

  it('Lista: oculta creación a AUDITOR, aplica filtros y mantiene cuentas enmascaradas ****XXXX', async () => {
    await TestBed.configureTestingModule({
      imports: [ConciliacionBancariaLista],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(10, ['AUDITOR']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(ConciliacionBancariaLista);
    fix.detectChanges();

    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias`).flush([
      {
        conciliacionBancariaId: 1,
        codigo: 'CONC-202611-000001',
        cuentaBancariaId: 1,
        entidadBancariaNombre: 'BCP',
        numeroCuentaEnmascarado: '****0-44',
        monedaCodigo: 'PEN',
        anio: 2026,
        mes: 11,
        saldoInicialBanco: 0,
        saldoFinalExtracto: 350,
        saldoSegunLibros: 350,
        diferencia: 0,
        estado: 'EnProceso',
        totalLineas: 2,
        lineasConciliadas: 1,
        lineasPendientes: 1,
        fechaCierreUtc: null,
        rowVersion: 'RV==',
      },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/cuentas-bancarias`).flush([
      {
        cuentaBancariaId: 1,
        entidadBancariaId: 1,
        entidadBancariaNombre: 'BCP',
        numeroCuentaEnmascarado: '191000000044',
        tipoCuentaCodigo: 'CORRIENTE',
        monedaCodigo: 'PEN',
        habilitado: true,
        rowVersion: 'RV==',
      },
    ]);
    fix.detectChanges();

    const html: string = fix.nativeElement.textContent;
    expect(html).toContain('CONC-202611-000001');
    expect(html).toContain('****0-44');
    expect(html).toContain('Solo lectura');
    expect(html).not.toContain('Nueva conciliación');
    expect(html).not.toContain('191000000044');

    fix.componentInstance.filtros = { cuentaBancariaId: 1, anio: 2026, mes: 11, estado: 'EnProceso' };
    fix.componentInstance.consultar();
    const reqFilt = httpMock.expectOne(
      (r) =>
        r.url === `${API_CONFIG.baseUrl}/conciliaciones-bancarias` &&
        r.params.get('anio') === '2026' &&
        r.params.get('estado') === 'EnProceso',
    );
    reqFilt.flush([]);
    httpMock.verify();
  });

  it('Detalle: ejecuta emparejamiento automático/manual/desemparejamiento, maneja 409 al cerrar y bloquea edición al Cerrar', async () => {
    await TestBed.configureTestingModule({
      imports: [ConciliacionBancariaDetalle],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } },
        },
      ],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(20, ['CONTADOR_GENERAL']));
    const httpMock = TestBed.inject(HttpTestingController);

    const fix = TestBed.createComponent(ConciliacionBancariaDetalle);
    fix.detectChanges();

    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10`).flush(detalleMock('EnProceso'));
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/partidas-pendientes`).flush({
      conciliacionBancariaId: 10,
      codigo: 'CONC-202611-000010',
      cuentaBancariaId: 1,
      numeroCuentaEnmascarado: '****0-44',
      monedaCodigo: 'PEN',
      anio: 2026,
      mes: 11,
      estado: 'EnProceso',
      saldoFinalExtracto: 450,
      saldoSegunLibros: 350,
      diferencia: 100,
      abonosLibrosEnTransito: 350,
      cargosLibrosEnTransito: 0,
      abonosBancoNoRegistrados: 350,
      cargosBancoNoRegistrados: 0,
      diferenciaConciliada: 0,
      lineasExtractoPendientes: [],
      movimientosLibrosEnTransito: [
        {
          movimientoBancarioId: 77,
          codigo: 'MOVB-2026-000077',
          sucursalId: 1,
          fechaOperacion: '2026-11-21',
          fechaValor: null,
          tipoMovimiento: 'INGRESO',
          monedaCodigo: 'PEN',
          cargo: 0,
          abono: 350,
          referencia: 'OP-BCP-001',
          referenciaNormalizada: 'OPBCP001',
          descripcion: 'Abono cliente',
          documentoOrigenTipo: 'INGRESO_TESORERIA',
          documentoOrigenId: 1,
        },
      ],
    });
    fix.detectChanges();

    const comp = fix.componentInstance;

    comp.ejecutarEmparejamientoAutomatico(3);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/emparejar-automatico`).flush({
      conciliacionBancariaId: 10,
      toleranciaDias: 3,
      lineasEvaluadas: 1,
      lineasEmparejadas: 1,
      lineasPendientesRestantes: 0,
      conciliacion: detalleMock('EnProceso'),
    });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/partidas-pendientes`).flush({} as any);
    expect(comp.mensajeExito).toContain('Emparejamiento automático');

    comp.ejecutarEmparejamientoManual({ lineaId: 101, movimientoBancarioId: 77 });
    const reqMan = httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/lineas/101/emparejar`);
    expect(reqMan.request.body).toEqual({ movimientoBancarioId: 77 });
    reqMan.flush(detalleMock('EnProceso'));
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/partidas-pendientes`).flush({} as any);

    comp.ejecutarDesemparejamiento(102);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/lineas/102/desemparejar`).flush(
      detalleMock('EnProceso'),
    );
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/partidas-pendientes`).flush({} as any);

    // 409 Conflict por RowVersion al cerrar
    comp.cerrarConciliacion();
    const req409 = httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/cerrar`);
    expect(req409.request.body).toEqual({ rowVersion: 'RV-CONC-1==', observacion: null });
    req409.flush(
      { mensaje: 'La conciliación bancaria fue modificada por otro usuario. Actualice antes de cerrar.' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(comp.errorConcurrencia).toBe(true);
    expect(comp.mensajeError).toContain('Recarga los datos');

    // Cierre exitoso y bloqueo total de edición
    comp.observacionCierre = 'Cierre conforme';
    comp.cerrarConciliacion();
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/cerrar`).flush(
      detalleMock('Cerrada'),
    );
    httpMock.expectOne(`${API_CONFIG.baseUrl}/conciliaciones-bancarias/10/partidas-pendientes`).flush({} as any);
    fix.detectChanges();

    expect(comp.esCerrada).toBe(true);
    expect(comp.puedeCerrar).toBe(false);
    expect(fix.nativeElement.textContent).toContain('Conciliación cerrada');
    expect(fix.nativeElement.textContent).not.toContain('Registrar / Importar extracto');
    httpMock.verify();
  });
});
