import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  obtenerRolesAsientosEscritura,
  obtenerRolesCierreAnual,
  obtenerRolesConciliacionEscritura,
  obtenerRolesContabilizarCierreEjercicio,
  obtenerRolesPeriodosCierre,
  obtenerRolesPeriodosReapertura,
  ROL_GENERAL_PRUEBAS,
} from '../../../../core/config/acceso.config';
import { MENU } from '../../../../core/config/menu.config';
import { roleGuard } from '../../../../core/guards/role.guard';
import { AuthService, UsuarioErp } from '../../../../core/services/auth';
import { TopNav } from '../../../../layout/components/top-nav/top-nav';
import { CONTABILIDAD_ROUTES } from '../../contabilidad.routes';
import { AsientoReversionDialog } from './asientos-manuales/components/asiento-reversion-dialog/asiento-reversion-dialog';
import { PeriodoCierreDialog } from './periodos-cierre/components/periodo-cierre-dialog/periodo-cierre-dialog';
import { PeriodoReaperturaDialog } from './periodos-cierre/components/periodo-reapertura-dialog/periodo-reapertura-dialog';

function usuarioConRoles(roles: string[]): UsuarioErp {
  return {
    usuarioId: 100,
    correo: 'auditoria@tiendasmass.pe',
    nombre: 'Usuario',
    apellidos: 'Integración',
    estado: 'ACTIVO',
    roles,
  };
}

describe('Fase 4E - Auditoría integral de seguridad, navegación y accesibilidad', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('verifica la matriz completa de roles (7 roles) en rutas protegidas por roleGuard para Fase 4A–4D', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    vi.spyOn(auth, 'verificar').mockImplementation(() => of(auth.usuario()));

    const puedeNavegar = async (subRuta: string, rolesUsuario: string[]): Promise<boolean> => {
      auth.usuario.set(usuarioConRoles(rolesUsuario));
      const route = CONTABILIDAD_ROUTES.find((r) => r.path === subRuta)!;
      expect(route, `Ruta faltante: ${subRuta}`).toBeDefined();
      const snap = { data: route.data } as unknown as ActivatedRouteSnapshot;
      const state = { url: `/contabilidad/${subRuta}` } as RouterStateSnapshot;
      const res = TestBed.runInInjectionContext(() => roleGuard(snap, state));
      const out = res instanceof Observable ? await firstValueFrom(res) : res;
      return out === true;
    };

    // ADMIN_ERP sin acceso a ninguna ruta Fase 4A-4D
    for (const r of [
      'bancos/conciliacion',
      'contable/asientos',
      'contable/periodos',
      'contable/estado-situacion-financiera',
      'contable/estado-resultados',
      'contable/flujo-efectivo',
    ]) {
      expect(await puedeNavegar(r, ['ADMIN_ERP']), `ADMIN_ERP en ${r}`).toBe(false);
    }

    // EJECUTOR_TESORERIA limitado a conciliación bancaria
    expect(await puedeNavegar('bancos/conciliacion', ['EJECUTOR_TESORERIA'])).toBe(true);
    expect(await puedeNavegar('contable/asientos', ['EJECUTOR_TESORERIA'])).toBe(false);
    expect(await puedeNavegar('contable/periodos', ['EJECUTOR_TESORERIA'])).toBe(false);
    expect(await puedeNavegar('contable/estado-situacion-financiera', ['EJECUTOR_TESORERIA'])).toBe(false);

    // CONTADOR, CONTADOR_GENERAL, AUDITOR y GERENCIA tienen acceso de lectura a todas las rutas 4A-4D
    for (const rol of ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA']) {
      for (const r of [
        'bancos/conciliacion',
        'contable/asientos',
        'contable/periodos',
        'contable/estados-financieros',
      ]) {
        expect(await puedeNavegar(r, [rol]), `${rol} en ${r}`).toBe(true);
      }
    }

    // Acciones exclusivas por fase en modo no desarrollo
    expect(obtenerRolesConciliacionEscritura(false)).toEqual([
      'CONTADOR',
      'CONTADOR_GENERAL',
      'EJECUTOR_TESORERIA',
    ]);
    expect(obtenerRolesAsientosEscritura(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesPeriodosCierre(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesCierreAnual(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesContabilizarCierreEjercicio(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesPeriodosReapertura(false)).toEqual(['CONTADOR_GENERAL', 'GERENCIA']);
  });

  it('filtra menú financiero ocultando ACCESO_GENERAL_PRUEBAS en producción y bloqueando ADMIN_ERP', () => {
    TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    const fix = TestBed.createComponent(TopNav);
    const topNav = fix.componentInstance;

    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const opcionesContabilidad = mod.grupos.find((g) => g.nombre === 'Contabilidad')!.opciones;

    auth.usuario.set(usuarioConRoles([ROL_GENERAL_PRUEBAS]));
    expect(topNav.opcionesVisibles(opcionesContabilidad, false)).toEqual([]);
    expect(topNav.opcionesVisibles(opcionesContabilidad, true).length).toBeGreaterThan(0);

    auth.usuario.set(usuarioConRoles(['ADMIN_ERP']));
    expect(topNav.opcionesVisibles(opcionesContabilidad, true)).toEqual([]);
  });

  it('permite cerrar los diálogos modales Fase 4B y 4C con la tecla Escape sin mutar si están procesando', () => {
    TestBed.configureTestingModule({
      imports: [AsientoReversionDialog, PeriodoCierreDialog, PeriodoReaperturaDialog],
    });

    const fRev = TestBed.createComponent(AsientoReversionDialog);
    const cRev = fRev.componentInstance;
    const spyRev = vi.fn();
    cRev.cerrar.subscribe(spyRev);
    cRev.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'MAN-2026-00000001',
      fechaContable: '2026-11-26',
      glosa: 'Test',
      estado: 'Contabilizado',
      totalDebe: 10,
      totalHaber: 10,
      rowVersion: 'RV1',
    };
    cRev.procesando = true;
    cRev.onEscapeKey();
    expect(spyRev).not.toHaveBeenCalled();
    cRev.procesando = false;
    cRev.onEscapeKey();
    expect(spyRev).toHaveBeenCalledTimes(1);

    const fCie = TestBed.createComponent(PeriodoCierreDialog);
    const cCie = fCie.componentInstance;
    const spyCie = vi.fn();
    cCie.cerrar.subscribe(spyCie);
    cCie.periodo = {
      periodoContableId: 1,
      anio: 2026,
      mes: 11,
      estado: 'Abierto',
      rowVersion: 'RV1',
    };
    cCie.onEscapeKey();
    expect(spyCie).toHaveBeenCalledTimes(1);

    const fRea = TestBed.createComponent(PeriodoReaperturaDialog);
    const cRea = fRea.componentInstance;
    const spyRea = vi.fn();
    cRea.cerrar.subscribe(spyRea);
    cRea.periodo = {
      periodoContableId: 1,
      anio: 2026,
      mes: 11,
      estado: 'Cerrado',
      rowVersion: 'RV1',
    };
    cRea.onEscapeKey();
    expect(spyRea).toHaveBeenCalledTimes(1);
  });
});
