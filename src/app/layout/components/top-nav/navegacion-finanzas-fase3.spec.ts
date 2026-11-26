import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { MENU } from '../../../core/config/menu.config';
import { roleGuard } from '../../../core/guards/role.guard';
import { AuthService, UsuarioErp } from '../../../core/services/auth';
import { CONTABILIDAD_ROUTES } from '../../../modules/contabilidad/contabilidad.routes';
import { PanelContabilidad } from '../../../modules/contabilidad/pages/panel-contabilidad/panel-contabilidad';
import { TopNav } from './top-nav';

describe('Navegación, Rutas, Guards y Roles - Fase 3', () => {
  let topNav: TopNav;
  let authService: AuthService;

  const usuarioConRoles = (roles: string[]): UsuarioErp => ({
    usuarioId: 50,
    correo: 'tesoreria@tiendasmass.pe',
    nombre: 'Usuario',
    apellidos: 'Fase3',
    estado: 'ACTIVO',
    roles,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    const fixture = TestBed.createComponent(TopNav);
    topNav = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('todas las rutas del módulo Contabilidad y Finanzas (Fases 1, 2 y 3) en MENU existen en CONTABILIDAD_ROUTES', () => {
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const rutasDeclaradas = new Set(CONTABILIDAD_ROUTES.map((r) => r.path));

    for (const grupo of mod.grupos) {
      for (const opcion of grupo.opciones) {
        expect(opcion.ruta.startsWith('/contabilidad/')).toBe(true);
        const subRuta = opcion.ruta.replace('/contabilidad/', '');
        expect(rutasDeclaradas.has(subRuta), `Falta ruta ${subRuta}`).toBe(true);
      }
    }
  });

  it('filtra menú Fase 3 por roles específicos y bloquea ADMIN_ERP', () => {
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const gTesoreria = mod.grupos.find((g) => g.nombre === 'Tesorería')!;
    const gCaja = mod.grupos.find((g) => g.nombre === 'Caja y Fondo Fijo')!;
    const gBancos = mod.grupos.find((g) => g.nombre === 'Bancos')!;
    const gCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;

    authService.usuario.set(usuarioConRoles(['ANALISTA_INGRESOS']));
    expect(topNav.opcionesVisibles(gTesoreria.opciones).map((o) => o.nombre)).toEqual([
      'Ingresos de tesorería',
    ]);
    expect(topNav.opcionesVisibles(gCont.opciones).map((o) => o.nombre)).not.toContain(
      'Operaciones contables de tesorería',
    );

    authService.usuario.set(usuarioConRoles(['CAJERO_TESORERIA']));
    expect(topNav.opcionesVisibles(gCaja.opciones).map((o) => o.nombre)).toContain('Cajas y arqueos');
    expect(topNav.opcionesVisibles(gBancos.opciones).map((o) => o.nombre)).toContain(
      'Depósitos y retiros caja-banco',
    );

    authService.usuario.set(usuarioConRoles(['CONTADOR_GENERAL']));
    expect(topNav.opcionesVisibles(gCont.opciones).map((o) => o.nombre)).toContain(
      'Operaciones contables de tesorería',
    );

    authService.usuario.set(usuarioConRoles(['ADMIN_ERP']));
    expect(topNav.opcionesVisibles(gTesoreria.opciones)).toEqual([]);
    expect(topNav.opcionesVisibles(gCaja.opciones)).toEqual([]);
    expect(topNav.opcionesVisibles(gBancos.opciones)).toEqual([]);
    expect(topNav.opcionesVisibles(gCont.opciones)).toEqual([]);
  });

  it('roleGuard protege rutas de Fase 3 para roles autorizados, bloquea ADMIN_ERP y bloquea AUDITOR en escritura', async () => {
    const authMock = {
      usuarioActual: usuarioConRoles(['ADMIN_ERP']),
      verificar: () => of(authMock.usuarioActual),
    };

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authMock },
      ],
    });

    const rutaIngresos = CONTABILIDAD_ROUTES.find((r) => r.path === 'tesoreria/ingresos')!;
    const snapshot = { data: rutaIngresos.data } as unknown as ActivatedRouteSnapshot;
    const state = {} as RouterStateSnapshot;

    const resAdmin = await firstValueFrom(
      TestBed.runInInjectionContext(() => roleGuard(snapshot, state)) as Observable<boolean | UrlTree>,
    );
    expect(resAdmin instanceof UrlTree).toBe(true);
    expect(resAdmin.toString()).toContain('acceso-denegado');

    authMock.usuarioActual = usuarioConRoles(['ANALISTA_INGRESOS']);
    const resAnalista = await firstValueFrom(
      TestBed.runInInjectionContext(() => roleGuard(snapshot, state)) as Observable<boolean | UrlTree>,
    );
    expect(resAnalista).toBe(true);

    authMock.usuarioActual = usuarioConRoles(['AUDITOR']);
    const snapshotEscritura = {
      data: { roles: ['CONTADOR', 'CONTADOR_GENERAL'], requiereEscritura: true },
    } as unknown as ActivatedRouteSnapshot;
    const resAuditor = await firstValueFrom(
      TestBed.runInInjectionContext(() =>
        roleGuard(snapshotEscritura, state),
      ) as Observable<boolean | UrlTree>,
    );
    expect(resAuditor instanceof UrlTree).toBe(true);
  });

  it('PanelContabilidad muestra secciones Fase 3 según rol y oculta todo para ADMIN_ERP', () => {
    const fix = TestBed.createComponent(PanelContabilidad);

    authService.usuario.set(usuarioConRoles(['CAJERO_TESORERIA']));
    fix.detectChanges();
    const txtCajero = fix.nativeElement.textContent || '';
    expect(txtCajero).toContain('Caja, Arqueos y Fondo Fijo');
    expect(txtCajero).toContain('Indicadores de Tesorería, Caja y Bancos');

    authService.usuario.set(usuarioConRoles(['ADMIN_ERP']));
    fix.detectChanges();
    const txtAdmin = fix.nativeElement.textContent || '';
    expect(txtAdmin).not.toContain('Tesorería: Ingresos y Egresos');
    expect(txtAdmin).not.toContain('Indicadores de Tesorería');
  });
});
