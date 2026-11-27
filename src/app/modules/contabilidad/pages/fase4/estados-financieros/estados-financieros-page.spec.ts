import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  RouterStateSnapshot,
} from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../../environments/environment';
import { API_CONFIG } from '../../../../../core/config/api.config';
import { MENU } from '../../../../../core/config/menu.config';
import { roleGuard } from '../../../../../core/guards/role.guard';
import {
  EstadoResultadosDto,
  EstadoSituacionFinancieraDto,
  FlujoEfectivoDto,
} from '../../../../../core/models/finanzas';
import { AuthService, UsuarioErp } from '../../../../../core/services/auth';
import { TopNav } from '../../../../../layout/components/top-nav/top-nav';
import { CONTABILIDAD_ROUTES } from '../../../contabilidad.routes';
import { EstadosFinancierosPage } from './estados-financieros-page/estados-financieros-page';

function usuarioMock(usuarioId: number, roles: string[]): UsuarioErp {
  return {
    usuarioId,
    correo: 'contador@tiendasmass.pe',
    nombre: 'Contador',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  };
}

function esfMock(cuadra = true): EstadoSituacionFinancieraDto {
  return {
    fechaCorte: '2026-11-30',
    ejercicio: 2026,
    sucursalId: null,
    monedaCodigo: 'PEN',
    activoCorriente: {
      codigo: 'ACTIVO_CORRIENTE',
      nombre: 'Activo Corriente',
      subtotal: 4658.56,
      lineas: [
        {
          cuentaContableId: 1,
          codigo: '1041',
          nombre: 'Cuentas corrientes operativas',
          subgrupo: 'Efectivo y equivalentes',
          importe: 4658.56,
        },
      ],
    },
    activoNoCorriente: {
      codigo: 'ACTIVO_NO_CORRIENTE',
      nombre: 'Activo No Corriente',
      subtotal: 0,
      lineas: [],
    },
    pasivoCorriente: {
      codigo: 'PASIVO_CORRIENTE',
      nombre: 'Pasivo Corriente',
      subtotal: 208.56,
      lineas: [
        {
          cuentaContableId: 10,
          codigo: '4212',
          nombre: 'Facturas por pagar emitidas',
          subgrupo: 'Cuentas por pagar',
          importe: 208.56,
        },
      ],
    },
    pasivoNoCorriente: {
      codigo: 'PASIVO_NO_CORRIENTE',
      nombre: 'Pasivo No Corriente',
      subtotal: 0,
      lineas: [],
    },
    patrimonio: {
      codigo: 'PATRIMONIO',
      nombre: 'Patrimonio',
      subtotal: 4000,
      lineas: [
        {
          cuentaContableId: 20,
          codigo: '5011',
          nombre: 'Capital social',
          subgrupo: 'Capital',
          importe: 4000,
        },
      ],
    },
    resultadoEjercicio: 450,
    totalActivo: 4658.56,
    totalPasivo: 208.56,
    totalPatrimonio: 4450,
    totalPasivoYPatrimonio: cuadra ? 4658.56 : 4558.56,
    diferencia: cuadra ? 0 : 100,
    cuadra,
  };
}

function erMock(resultadoNeto = 450): EstadoResultadosDto {
  return {
    ejercicio: 2026,
    periodo: '2026-11',
    fechaDesde: '2026-11-01',
    fechaHasta: '2026-11-30',
    sucursalId: null,
    centroCostoId: null,
    monedaCodigo: 'PEN',
    ingresosOperacionales: 600,
    costoVentas: 0,
    utilidadBruta: 600,
    gastosVentas: 0,
    gastosAdministrativos: 150,
    otrosIngresosOperativos: 0,
    otrosGastosOperativos: 2,
    otrosIngresos: 250,
    otrosGastos: 17,
    ingresosFinancieros: 250,
    gastosFinancieros: 15,
    resultadoOperativo: resultadoNeto,
    resultadoAntesImpuestos: resultadoNeto,
    impuestoRenta: 0,
    resultadoNeto,
    secciones: [
      {
        codigo: 'INGRESOS_OPERACIONALES',
        nombre: 'Ingresos Operacionales',
        subtotal: 600,
        lineas: [
          {
            cuentaContableId: 30,
            codigo: '7011',
            nombre: 'Mercaderías',
            subgrupo: 'Ventas',
            importe: 600,
          },
        ],
      },
    ],
  };
}

function feMock(conciliado = true): FlujoEfectivoDto {
  return {
    ejercicio: 2026,
    periodo: '2026-11',
    fechaDesde: '2026-11-01',
    fechaHasta: '2026-11-30',
    sucursalId: null,
    monedaCodigo: 'PEN',
    cuentasEfectivoIncluidas: ['1011', '1041'],
    saldoInicial: 1000,
    totalEntradas: 600,
    totalSalidas: 150,
    flujoNeto: 450,
    saldoFinal: 1450,
    saldoFinalLibroMayor: conciliado ? 1450 : 1400,
    diferenciaConciliacion: conciliado ? 0 : 50,
    conciliado,
    movimientosInternosExcluidos: 2,
    operacion: {
      codigo: 'OPERACION',
      nombre: 'Actividades de Operación',
      totalEntradas: 600,
      totalSalidas: 150,
      flujoNeto: 450,
      movimientos: [
        {
          asientoContableId: 12,
          numeroAsiento: 'ING-2026-00000012',
          fechaContable: '2026-11-26',
          tipoOperacionCodigo: 'INGRESO_TESORERIA',
          glosa: 'Cobro factura cliente',
          cuentaContrapartida: '1212',
          entrada: 600,
          salida: 0,
          neto: 600,
        },
      ],
    },
    inversion: {
      codigo: 'INVERSION',
      nombre: 'Actividades de Inversión',
      totalEntradas: 0,
      totalSalidas: 0,
      flujoNeto: 0,
      movimientos: [],
    },
    financiamiento: {
      codigo: 'FINANCIAMIENTO',
      nombre: 'Actividades de Financiamiento',
      totalEntradas: 0,
      totalSalidas: 0,
      flujoNeto: 0,
      movimientos: [],
    },
    detalleLibroMayorEfectivo: [
      {
        cuentaContableId: 1,
        codigo: '1041',
        nombre: 'Cuentas corrientes operativas',
        saldoInicial: 1000,
        movimientoDebe: 600,
        movimientoHaber: 150,
        saldoFinal: 1450,
      },
    ],
  };
}

describe('Fase 4D - Estados Financieros Oficiales y exportación CSV', () => {
  const baseUrl = `${environment.apiUrl}/contabilidad`;

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  function configurar(reporteInicial: 'situacion-financiera' | 'estado-resultados' | 'flujo-efectivo' = 'situacion-financiera') {
    TestBed.configureTestingModule({
      imports: [EstadosFinancierosPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { reporte: reporteInicial },
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    });

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(3, ['CONTADOR']));

    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(EstadosFinancierosPage);
    fixture.detectChanges();

    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush([
      { id: 1, codigo: 'SUC-01', nombre: 'Central', tipoSucursal: 'ADMINISTRATIVA', activo: true },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/centros-costo`).flush([
      { centroCostoId: 2, codigo: 'CC-01', nombre: 'Administración' },
    ]);

    return { fixture, component: fixture.componentInstance, httpMock };
  }

  it('renderiza Situación Financiera con Cuadra/Descuadre, cuentas expandibles y descarga CSV real', () => {
    const createUrlMock = vi.fn(() => 'blob:csv-mock');
    const revokeUrlMock = vi.fn();
    Object.defineProperty(window.URL, 'createObjectURL', { value: createUrlMock, configurable: true });
    Object.defineProperty(window.URL, 'revokeObjectURL', { value: revokeUrlMock, configurable: true });

    let ultimoDownload = '';
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'a') {
        const anchor = el as HTMLAnchorElement;
        vi.spyOn(anchor, 'click').mockImplementation(() => {
          ultimoDownload = anchor.download;
        });
      }
      return el;
    });

    const { fixture, httpMock } = configurar('situacion-financiera');

    const req = httpMock.expectOne((r) => r.url === `${baseUrl}/estado-situacion-financiera`);
    req.flush(esfMock(true));
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Cuadra');
    expect(text).toContain('S/ 4,658.56');
    expect(text).toContain('1041');
    expect(text).toContain('Cuentas corrientes operativas');

    // Simula exportación CSV
    const btnCsv = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('Exportar CSV'))!;
    btnCsv.click();
    fixture.detectChanges();

    const reqCsv = httpMock.expectOne((r) => r.url === `${baseUrl}/estado-situacion-financiera/exportar`);
    expect(reqCsv.request.responseType).toBe('blob');
    reqCsv.flush(new Blob(['\uFEFFSeccion;Importe\nActivo;4658.56']), {
      headers: new HttpHeaders({
        'Content-Disposition': 'attachment; filename="estado-situacion-2026.csv"',
      }),
    });
    fixture.detectChanges();

    expect(createUrlMock).toHaveBeenCalledTimes(1);
    expect(ultimoDownload).toBe('estado-situacion-2026.csv');

    // Cambia a Estado de Resultados (pérdida) mediante clic en tab real
    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('button[role="tab"]') as NodeListOf<HTMLButtonElement>,
    );
    tabs.find((b) => b.textContent?.includes('Estado de Resultados'))!.click();
    fixture.detectChanges();
    httpMock.expectOne((r) => r.url === `${baseUrl}/estado-resultados`).flush(erMock(-150));
    fixture.detectChanges();

    const textEr = fixture.nativeElement.textContent as string;
    expect(textEr).toContain('PÉRDIDA (-)');
    expect(textEr).toContain('S/ 250.00');
    expect(textEr).toContain('S/ 17.00');
    expect(textEr).not.toContain('S/ 500.00');
    expect(textEr).toContain('7011');

    tabs.find((b) => b.textContent?.includes('Flujo de Efectivo'))!.click();
    fixture.detectChanges();
    httpMock.expectOne((r) => r.url === `${baseUrl}/flujo-efectivo`).flush(feMock(true));
    fixture.detectChanges();

    const textFe = fixture.nativeElement.textContent as string;
    expect(textFe).toContain('Conciliado');
    expect(textFe).toContain('Movimientos internos excluidos: 2');
    expect(textFe).toContain('ING-2026-00000012');

    httpMock.verify();
  });

  it('muestra estados de error 403/422 sin romper la vista y maneja respuesta vacía', () => {
    const { fixture, httpMock } = configurar('estado-resultados');

    httpMock
      .expectOne((r) => r.url === `${baseUrl}/estado-resultados`)
      .flush({ mensaje: 'Acceso denegado a sucursal' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Acceso denegado');

    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('button[role="tab"]') as NodeListOf<HTMLButtonElement>,
    );
    tabs.find((b) => b.textContent?.includes('Estado de Situación Financiera'))!.click();
    fixture.detectChanges();
    httpMock
      .expectOne((r) => r.url === `${baseUrl}/estado-situacion-financiera`)
      .flush({
        ...esfMock(true),
        activoCorriente: { codigo: 'ACTIVO_CORRIENTE', nombre: 'Activo Corriente', subtotal: 0, lineas: [] },
        pasivoCorriente: { codigo: 'PASIVO_CORRIENTE', nombre: 'Pasivo Corriente', subtotal: 0, lineas: [] },
        patrimonio: { codigo: 'PATRIMONIO', nombre: 'Patrimonio', subtotal: 0, lineas: [] },
        totalActivo: 0,
        totalPasivo: 0,
        totalPatrimonio: 0,
        totalPasivoYPatrimonio: 0,
        resultadoEjercicio: 0,
      });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No existen movimientos contabilizados');
    httpMock.verify();
  });

  it('protege menú y rutas Fase 4D para CONTADOR, CONTADOR_GENERAL, AUDITOR, GERENCIA y bloquea EJECUTOR_TESORERIA y ADMIN_ERP', async () => {
    TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    const auth = TestBed.inject(AuthService);
    vi.spyOn(auth, 'verificar').mockImplementation(() => of(auth.usuario()));

    const fixNav = TestBed.createComponent(TopNav);
    const topNav = fixNav.componentInstance;

    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const gCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;

    auth.usuario.set(usuarioMock(4, ['AUDITOR']));
    const visiblesAuditor = topNav.opcionesVisibles(gCont.opciones).map((o) => o.nombre);
    expect(visiblesAuditor).toContain('Estado de Situación Financiera');
    expect(visiblesAuditor).toContain('Estado de Resultados');
    expect(visiblesAuditor).toContain('Flujo de Efectivo');

    auth.usuario.set(usuarioMock(5, ['EJECUTOR_TESORERIA']));
    const visiblesTesoreria = topNav.opcionesVisibles(gCont.opciones).map((o) => o.nombre);
    expect(visiblesTesoreria).not.toContain('Estado de Situación Financiera');

    const rutaEsf = CONTABILIDAD_ROUTES.find((r) => r.path === 'contable/estado-situacion-financiera')!;
    const evaluarGuard = async (roles: string[]) => {
      auth.usuario.set(usuarioMock(9, roles));
      const snap = { data: rutaEsf.data } as unknown as ActivatedRouteSnapshot;
      const state = { url: '/contabilidad/contable/estado-situacion-financiera' } as RouterStateSnapshot;
      const res = TestBed.runInInjectionContext(() => roleGuard(snap, state));
      return res instanceof Observable ? await firstValueFrom(res) : res;
    };

    expect(await evaluarGuard(['CONTADOR'])).toBe(true);
    expect(await evaluarGuard(['CONTADOR_GENERAL'])).toBe(true);
    expect(await evaluarGuard(['AUDITOR'])).toBe(true);
    expect(await evaluarGuard(['GERENCIA'])).toBe(true);
    expect((await evaluarGuard(['EJECUTOR_TESORERIA'])).toString()).toBe('/acceso-denegado');
    expect((await evaluarGuard(['ADMIN_ERP'])).toString()).toBe('/acceso-denegado');
  });
});
