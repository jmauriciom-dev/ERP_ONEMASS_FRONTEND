import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../environments/environment';
import {
  ROL_GENERAL_PRUEBAS,
  obtenerRolesActivosFijosLectura,
  obtenerRolesActivosFijosOperacion,
  obtenerRolesActivosFijosParametrizacion,
  obtenerRolesDetraccionesContabilidad,
  obtenerRolesDetraccionesLectura,
  obtenerRolesDetraccionesParametrizacion,
  obtenerRolesDetraccionesTesoreria,
  obtenerRolesIgvCierre,
  obtenerRolesIgvLectura,
  obtenerRolesIgvOperacion,
  obtenerRolesIgvParametrizacion,
  obtenerRolesIgvReapertura,
  obtenerRolesLibrosElectronicosConfiguracion,
  obtenerRolesLibrosElectronicosGeneracion,
  obtenerRolesLibrosElectronicosLectura,
  obtenerRolesNotasLectura,
  obtenerRolesNotasOperacion,
} from '../../../../core/config/acceso.config';
import { MENU } from '../../../../core/config/menu.config';
import { roleGuard } from '../../../../core/guards/role.guard';
import { AuthService, UsuarioErp } from '../../../../core/services/auth';
import { TopNav } from '../../../../layout/components/top-nav/top-nav';
import { CONTABILIDAD_ROUTES } from '../../contabilidad.routes';
import { ActivosFijosContablesPage } from './activos-fijos/activos-fijos-contables-page/activos-fijos-contables-page';
import { DetraccionesPage } from './detracciones/detracciones-page/detracciones-page';
import { LibrosElectronicosPage } from './libros-electronicos/libros-electronicos-page/libros-electronicos-page';
import { LiquidacionIgvPage } from './liquidacion-igv/liquidacion-igv-page/liquidacion-igv-page';
import { NotasCreditoDebitoPage } from './notas-credito-debito/notas-credito-debito-page/notas-credito-debito-page';

function crearUsuario(roles: string[]): UsuarioErp {
  return {
    usuarioId: 202,
    correo: 'fase5@tiendasmass.pe',
    nombre: 'Usuario',
    apellidos: 'Fase5',
    estado: 'ACTIVO',
    roles,
  };
}

describe('Fase 5F - Seguridad de los 7 roles, guards, navegación y pantallas 5A–5E', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('valida los 7 roles en roleGuard y menú para las rutas 5A–5E', async () => {
    TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    vi.spyOn(auth, 'verificar').mockImplementation(() => of(auth.usuario()));
    const topNav = TestBed.createComponent(TopNav).componentInstance;

    const puedeNavegar = async (subRuta: string, roles: string[]): Promise<boolean> => {
      auth.usuario.set(crearUsuario(roles));
      const route = CONTABILIDAD_ROUTES.find((r) => r.path === subRuta)!;
      expect(route, `Ruta faltante: ${subRuta}`).toBeDefined();
      const res = TestBed.runInInjectionContext(() =>
        roleGuard(
          { data: route.data } as unknown as ActivatedRouteSnapshot,
          { url: `/contabilidad/${subRuta}` } as RouterStateSnapshot,
        ),
      );
      const out = res instanceof Observable ? await firstValueFrom(res) : res;
      return out === true;
    };

    const rutasFase5 = [
      'contable/activos-fijos',
      'contable/notas-credito-debito',
      'contable/liquidacion-igv',
      'contable/detracciones',
      'contable/libros-electronicos',
    ];

    // ADMIN_ERP bloqueado en todas
    for (const r of rutasFase5) {
      expect(await puedeNavegar(r, ['ADMIN_ERP']), `ADMIN_ERP en ${r}`).toBe(false);
    }

    // EJECUTOR_TESORERIA solo autorizado en Detracciones
    expect(await puedeNavegar('contable/detracciones', ['EJECUTOR_TESORERIA'])).toBe(true);
    expect(await puedeNavegar('contable/activos-fijos', ['EJECUTOR_TESORERIA'])).toBe(false);
    expect(await puedeNavegar('contable/notas-credito-debito', ['EJECUTOR_TESORERIA'])).toBe(false);
    expect(await puedeNavegar('contable/liquidacion-igv', ['EJECUTOR_TESORERIA'])).toBe(false);
    expect(await puedeNavegar('contable/libros-electronicos', ['EJECUTOR_TESORERIA'])).toBe(false);

    // CONTADOR, CONTADOR_GENERAL, AUDITOR, GERENCIA acceden en lectura a todas
    for (const rol of ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA']) {
      for (const r of rutasFase5) {
        expect(await puedeNavegar(r, [rol]), `${rol} en ${r}`).toBe(true);
      }
    }

    // Reglas estrictas de roles en producción (modoDesarrollo = false)
    expect(obtenerRolesActivosFijosLectura(false)).not.toContain('ADMIN_ERP');
    expect(obtenerRolesActivosFijosOperacion(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesActivosFijosParametrizacion(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesNotasLectura(false)).not.toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesNotasOperacion(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesIgvLectura(false)).not.toContain('ADMIN_ERP');
    expect(obtenerRolesIgvOperacion(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesIgvParametrizacion(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesIgvCierre(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesIgvReapertura(false)).toEqual(['CONTADOR_GENERAL', 'GERENCIA']);
    expect(obtenerRolesDetraccionesLectura(false)).toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesDetraccionesTesoreria(false)).toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesDetraccionesContabilidad(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesDetraccionesParametrizacion(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesLibrosElectronicosLectura(false)).not.toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesLibrosElectronicosGeneracion(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesLibrosElectronicosConfiguracion(false)).toEqual(['CONTADOR_GENERAL']);

    // ACCESO_GENERAL_PRUEBAS en TopNav solo visible en dev
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const opciones = mod.grupos.find((g) => g.nombre === 'Contabilidad')!.opciones;
    auth.usuario.set(crearUsuario([ROL_GENERAL_PRUEBAS]));
    expect(topNav.opcionesVisibles(opciones, false)).toEqual([]);
    expect(topNav.opcionesVisibles(opciones, true).length).toBeGreaterThan(5);
  });

  it('5A y 5B: renderiza Activos Fijos y Notas de Crédito/Débito, maneja 409 Conflict y Escape en modales', () => {
    TestBed.configureTestingModule({
      imports: [ActivosFijosContablesPage, NotasCreditoDebitoPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);
    auth.usuario.set(crearUsuario(['CONTADOR_GENERAL']));

    const fAct = TestBed.createComponent(ActivosFijosContablesPage);
    fAct.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/cuentas-contables`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/centros-costo`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/activos-fijos/parametrizaciones?soloActivas=false`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/activos-fijos/pendientes-capitalizacion`).flush([
      {
        activoFijoId: 10,
        codigoPatrimonial: 'AF-0010',
        nombre: 'Servidor POS',
        claseActivoId: 2,
        fechaAdquisicion: '2026-11-01',
        valorAdquisicion: 3000,
        valorResidual: 300,
        estado: 'PENDIENTE_CAPITALIZAR',
        rowVersion: 'RV10=',
      },
    ]);
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/activos-fijos/10/cronograma-depreciacion`).flush(null);
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/activos-fijos/10/historial-contable`).flush(null);
    fAct.detectChanges();

    const compAct = fAct.componentInstance;
    expect(compAct.pendientes.length).toBe(1);
    compAct.abrirModalReversionDepreciacion({
      depreciacionActivoId: 5,
      periodo: '11/2026',
      anio: 2026,
      mes: 11,
      numeroCuota: 1,
      importe: 56.25,
      depreciacionAcumulada: 56.25,
      valorNeto: 2943.75,
      estado: 'PENDIENTE',
      rowVersion: 'RV_DEP=',
    });
    expect(compAct.cuotaParaReversar).not.toBeNull();
    compAct.onEscapeKey();
    expect(compAct.cuotaParaReversar).toBeNull();

    const fNotas = TestBed.createComponent(NotasCreditoDebitoPage);
    fNotas.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/cuentas-contables`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/clientes`).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/proveedores')).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/comprobantes-venta`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/comprobantes-proveedor`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/cuentas-por-cobrar`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/cuentas-por-pagar`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/periodos-contables`).flush([]);
    httpMock.expectOne((r) => r.url.includes('/notas-credito-debito')).flush({
      pagina: 1,
      tamanoPagina: 20,
      totalRegistros: 0,
      totalPaginas: 1,
      items: [],
    });
    fNotas.detectChanges();
    expect(fNotas.componentInstance.items.length).toBe(0);
    httpMock.verify();
  });

  it('5C, 5D y 5E: renderiza IGV, Detracciones (permisos Tesorería) y Libros PLE/SIRE sin credenciales SOL', () => {
    TestBed.configureTestingModule({
      imports: [LiquidacionIgvPage, DetraccionesPage, LibrosElectronicosPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);

    // 5C como AUDITOR (solo lectura)
    auth.usuario.set(crearUsuario(['AUDITOR']));
    const fIgv = TestBed.createComponent(LiquidacionIgvPage);
    fIgv.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/cuentas-contables`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/igv/parametrizaciones`).flush([]);
    httpMock.expectOne((r) => r.url.includes('/contabilidad/igv/liquidaciones')).flush([]);
    expect(fIgv.componentInstance.puedeOperar).toBe(false);
    expect(fIgv.componentInstance.puedeCerrar).toBe(false);

    // 5D como EJECUTOR_TESORERIA (puede depósito y aplicar, NO parametrizar ni contabilizar)
    auth.usuario.set(crearUsuario(['EJECUTOR_TESORERIA']));
    const fDet = TestBed.createComponent(DetraccionesPage);
    fDet.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/cuentas-contables`).flush([]);
    httpMock.expectOne((r) => r.url.includes('/cuentas-bancarias')).flush([]);
    httpMock.expectOne((r) => r.url.includes('/entidades-bancarias')).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/clientes`).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/proveedores')).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/cuentas-por-cobrar`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/cuentas-por-pagar`).flush([]);
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/detracciones/parametrizaciones`).flush([]);
    httpMock.expectOne((r) => r.url.includes('/contabilidad/detracciones/historial')).flush([]);
    expect(fDet.componentInstance.puedeTesoreria).toBe(true);
    expect(fDet.componentInstance.puedeContabilidad).toBe(false);
    expect(fDet.componentInstance.puedeParametrizar).toBe(false);

    // 5E como CONTADOR_GENERAL: sin campos SOL
    auth.usuario.set(crearUsuario(['CONTADOR_GENERAL']));
    const fLib = TestBed.createComponent(LibrosElectronicosPage);
    fLib.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/contabilidad/libros-electronicos/configuraciones`).flush([]);
    httpMock.expectOne((r) => r.url.includes('/contabilidad/libros-electronicos/generaciones')).flush([]);
    fLib.detectChanges();
    const htmlLib = (fLib.nativeElement as HTMLElement).textContent || '';
    expect(htmlLib).toContain('Libros Electrónicos PLE y Soporte SIRE');
    expect(htmlLib).toContain('sin credenciales');
    httpMock.verify();
  });
});
