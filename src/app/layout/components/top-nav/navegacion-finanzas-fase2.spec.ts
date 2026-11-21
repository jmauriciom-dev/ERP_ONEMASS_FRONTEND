import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, beforeEach } from 'vitest';

import { MENU } from '../../../core/config/menu.config';
import { AuthService, UsuarioErp } from '../../../core/services/auth';
import { ErrorFinanzasService } from '../../../core/services/finanzas';
import { CONTABILIDAD_ROUTES } from '../../../modules/contabilidad/contabilidad.routes';
import { PanelContabilidad } from '../../../modules/contabilidad/pages/panel-contabilidad/panel-contabilidad';
import { TopNav } from './top-nav';
import proxyLocal from '../../../../../proxy.local.json';
import proxyAzure from '../../../../../proxy.logistica.json';

describe('Navegación, Roles y Territorialidad - Fase 2', () => {
  let topNav: TopNav;
  let authService: AuthService;
  let errorService: ErrorFinanzasService;

  const crearUsuario = (roles: string[]): UsuarioErp => ({
    usuarioId: 2,
    correo: 'cxc@tiendasmass.pe',
    nombre: 'Usuario',
    apellidos: 'Fase2',
    estado: 'ACTIVO',
    roles,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    errorService = TestBed.inject(ErrorFinanzasService);
    const fixture = TestBed.createComponent(TopNav);
    topNav = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('1. Menú ANALISTA_CXC ve Ventas/CxC/Cobranzas y Libros pero NO Operaciones contables de ventas', () => {
    authService.usuario.set(crearUsuario(['ANALISTA_CXC']));
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;

    const grupoVta = mod.grupos.find((g) => g.nombre === 'Ventas y cuentas por cobrar')!;
    const opVta = topNav.opcionesVisibles(grupoVta.opciones).map((o) => o.nombre);
    expect(opVta).toEqual(['Clientes', 'Ventas', 'Comprobantes de venta', 'Cuentas por cobrar', 'Cobranzas']);

    const grupoCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;
    const opCont = topNav.opcionesVisibles(grupoCont.opciones).map((o) => o.nombre);
    expect(opCont).toContain('Libro Diario');
    expect(opCont).toContain('Libro Mayor');
    expect(opCont).toContain('Balance de comprobación');
    expect(opCont).not.toContain('Operaciones contables de ventas');
  });

  it('2. Menú EJECUTOR_TESORERIA ve Cobranzas/CxC/Libros pero NO Operaciones contables de ventas', () => {
    authService.usuario.set(crearUsuario(['EJECUTOR_TESORERIA']));
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;

    const grupoVta = mod.grupos.find((g) => g.nombre === 'Ventas y cuentas por cobrar')!;
    const opVta = topNav.opcionesVisibles(grupoVta.opciones).map((o) => o.nombre);
    expect(opVta).toContain('Cobranzas');
    expect(opVta).toContain('Cuentas por cobrar');

    const grupoCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;
    const opCont = topNav.opcionesVisibles(grupoCont.opciones).map((o) => o.nombre);
    expect(opCont).not.toContain('Operaciones contables de ventas');
    expect(opCont).toContain('Libro Diario');
  });

  it('3. Menú CONTADOR ve Operaciones contables de ventas, Diario, Mayor y Balance', () => {
    authService.usuario.set(crearUsuario(['CONTADOR']));
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;

    const grupoCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;
    const opCont = topNav.opcionesVisibles(grupoCont.opciones).map((o) => o.nombre);
    expect(opCont).toContain('Operaciones contables de ventas');
    expect(opCont).toContain('Libro Diario');
    expect(opCont).toContain('Libro Mayor');
    expect(opCont).toContain('Balance de comprobación');
  });

  it('4. AUDITOR y GERENCIA ven opciones de consulta; ADMIN_ERP no recibe opciones financieras de Fase 2', () => {
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const grupoVta = mod.grupos.find((g) => g.nombre === 'Ventas y cuentas por cobrar')!;
    const grupoCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;

    authService.usuario.set(crearUsuario(['AUDITOR']));
    expect(topNav.opcionesVisibles(grupoVta.opciones).length).toBe(5);
    expect(topNav.opcionesVisibles(grupoCont.opciones).length).toBeGreaterThanOrEqual(4);

    authService.usuario.set(crearUsuario(['ADMIN_ERP']));
    expect(topNav.opcionesVisibles(grupoVta.opciones).length).toBe(0);
    expect(topNav.opcionesVisibles(grupoCont.opciones).length).toBe(0);
  });

  it('5. Todas las opciones nuevas del menú Fase 2 apuntan a rutas reales declaradas en CONTABILIDAD_ROUTES', () => {
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const rutasDeclaradas = new Set(CONTABILIDAD_ROUTES.map((r) => r.path));

    const grupoVta = mod.grupos.find((g) => g.nombre === 'Ventas y cuentas por cobrar')!;
    for (const op of grupoVta.opciones) {
      const subRuta = op.ruta.replace('/contabilidad/', '');
      expect(rutasDeclaradas.has(subRuta), `Falta ruta ${op.ruta}`).toBe(true);
    }

    for (const rutaEsperada of [
      'contable/operaciones-venta',
      'contable/libro-diario',
      'contable/libro-mayor',
      'contable/balance-comprobacion',
      'ventas-cxc/cobranzas/nueva',
      'ventas-cxc/cobranzas/:id',
      'ventas-cxc/ventas/:id',
      'ventas-cxc/comprobantes/:id',
      'ventas-cxc/cuentas-por-cobrar/:id',
    ]) {
      expect(rutasDeclaradas.has(rutaEsperada), `Falta ruta ${rutaEsperada}`).toBe(true);
    }
  });

  it('6. Error 403 territorial se procesa correctamente como NO_AUTORIZADO_SUCURSAL', () => {
    const err403 = new HttpErrorResponse({
      status: 403,
      error: { detail: 'No tiene permiso para operar en la sucursal solicitada.' },
    });
    const detalle = errorService.procesarError(err403);
    expect(detalle.categoria).toBe('NO_AUTORIZADO_SUCURSAL');
    expect(detalle.esErrorAlcanceTerritorial).toBe(true);
    expect(detalle.mensaje).toContain('sucursal');
  });

  it('7. PanelContabilidad: muestra accesos Fase 2 solo según rol y oculta todo a ADMIN_ERP', () => {
    const fixPanel = TestBed.createComponent(PanelContabilidad);

    authService.usuario.set(crearUsuario(['ANALISTA_CXC']));
    fixPanel.detectChanges();
    const txtCxc = fixPanel.nativeElement.textContent || '';
    expect(txtCxc).toContain('Ventas y cuentas por cobrar');
    expect(txtCxc).toContain('Libros contables y balance');
    expect(txtCxc).not.toContain('Pagos a proveedores');

    authService.usuario.set(crearUsuario(['CONTADOR']));
    fixPanel.detectChanges();
    const txtCont = fixPanel.nativeElement.textContent || '';
    expect(txtCont).toContain('Ventas y cuentas por cobrar');
    expect(txtCont).toContain('Libros contables y balance');
    expect(txtCont).toContain('Registro contable');

    authService.usuario.set(crearUsuario(['ADMIN_ERP']));
    fixPanel.detectChanges();
    const txtAdmin = fixPanel.nativeElement.textContent || '';
    expect(txtAdmin).not.toContain('Ventas y cuentas por cobrar');
    expect(txtAdmin).not.toContain('Libros contables y balance');
    expect(txtAdmin).not.toContain('Cuentas por pagar');
  });

  it('8. Proxy local apunta a http://localhost:5027 sin alterar proxy.logistica.json de Azure', () => {
    expect(proxyLocal['/api'].target).toBe('http://localhost:5027');
    expect(proxyLocal['/api'].secure).toBe(false);
    expect(proxyLocal['/api'].changeOrigin).toBe(true);
    expect(JSON.stringify(proxyLocal)).not.toContain('password');
    expect(JSON.stringify(proxyLocal)).not.toContain('Bearer');
    expect(proxyAzure['/api'].target).toContain('azurewebsites.net');
  });
});
