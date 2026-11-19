import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MENU } from '../../../core/config/menu.config';
import { AuthService, UsuarioErp } from '../../../core/services/auth';
import { CONTABILIDAD_ROUTES } from '../../../modules/contabilidad/contabilidad.routes';
import { TopNav } from './top-nav';

describe('Navegación Financiera y Filtrado por Rol', () => {
  let topNav: TopNav;
  let authService: AuthService;

  const crearUsuario = (roles: string[]): UsuarioErp => ({
    usuarioId: 1,
    correo: 'usuario@mass.pe',
    nombre: 'Usuario',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    const fixture = TestBed.createComponent(TopNav);
    topNav = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('14a. Navegación: ANALISTA_CXP ve Comprobantes y CxP, pero no ve Autorizaciones ni Órdenes de Pago', () => {
    authService.usuario.set(crearUsuario(['ANALISTA_CXP']));

    const moduloFinanzas = MENU.find(m => m.ruta === '/contabilidad')!;
    expect(moduloFinanzas).toBeDefined();

    const grupoCxP = moduloFinanzas.grupos.find(g => g.nombre === 'Cuentas por pagar')!;
    const opcionesCxP = topNav.opcionesVisibles(grupoCxP.opciones);
    expect(opcionesCxP.some(o => o.nombre === 'Comprobantes de proveedores')).toBe(true);

    const grupoPagos = moduloFinanzas.grupos.find(g => g.nombre === 'Pagos')!;
    const opcionesPagos = topNav.opcionesVisibles(grupoPagos.opciones);
    // No puede ver Autorizaciones ni Órdenes de pago
    expect(opcionesPagos.some(o => o.nombre === 'Autorizaciones')).toBe(false);
    expect(opcionesPagos.some(o => o.nombre === 'Órdenes de pago')).toBe(false);
  });

  it('14b. Navegación: AUTORIZADOR_PAGOS ve Autorizaciones pero no ve Órdenes de Pago', () => {
    authService.usuario.set(crearUsuario(['AUTORIZADOR_PAGOS']));

    const moduloFinanzas = MENU.find(m => m.ruta === '/contabilidad')!;
    const grupoPagos = moduloFinanzas.grupos.find(g => g.nombre === 'Pagos')!;
    const opcionesPagos = topNav.opcionesVisibles(grupoPagos.opciones);

    expect(opcionesPagos.some(o => o.nombre === 'Autorizaciones')).toBe(true);
    expect(opcionesPagos.some(o => o.nombre === 'Órdenes de pago')).toBe(false);
  });

  it('14c. Navegación: EJECUTOR_TESORERIA ve Órdenes de Pago pero no Autorizaciones', () => {
    authService.usuario.set(crearUsuario(['EJECUTOR_TESORERIA']));

    const moduloFinanzas = MENU.find(m => m.ruta === '/contabilidad')!;
    const grupoPagos = moduloFinanzas.grupos.find(g => g.nombre === 'Pagos')!;
    const opcionesPagos = topNav.opcionesVisibles(grupoPagos.opciones);

    expect(opcionesPagos.some(o => o.nombre === 'Órdenes de pago')).toBe(true);
    expect(opcionesPagos.some(o => o.nombre === 'Autorizaciones')).toBe(false);
  });

  it('14d. Navegación: ADMIN_ERP no obtiene automáticamente opciones del menú financiero', () => {
    authService.usuario.set(crearUsuario(['ADMIN_ERP']));

    const moduloFinanzas = MENU.find(m => m.ruta === '/contabilidad')!;
    const grupoPagos = moduloFinanzas.grupos.find(g => g.nombre === 'Pagos')!;
    const opcionesPagos = topNav.opcionesVisibles(grupoPagos.opciones);

    expect(opcionesPagos.some(o => o.nombre === 'Autorizaciones')).toBe(false);
    expect(opcionesPagos.some(o => o.nombre === 'Órdenes de pago')).toBe(false);
    expect(opcionesPagos.some(o => o.nombre === 'Pagos a proveedores')).toBe(false);
  });

  it('14e. Cada opción del menú financiero apunta a una ruta activa y declarada en contabilidad.routes.ts', () => {
    const moduloFinanzas = MENU.find(m => m.ruta === '/contabilidad')!;
    expect(moduloFinanzas).toBeDefined();

    // Obtener todas las rutas hijas declaradas en CONTABILIDAD_ROUTES (ej. "cuentas-por-pagar/comprobantes")
    const rutasDeclaradas = new Set(CONTABILIDAD_ROUTES.map(r => r.path));

    for (const grupo of moduloFinanzas.grupos) {
      for (const opcion of grupo.opciones) {
        expect(opcion.ruta.startsWith('/contabilidad/')).toBe(true);
        // Extraer la ruta relativa quitando el prefijo '/contabilidad/'
        const subRuta = opcion.ruta.replace('/contabilidad/', '');
        expect(
          rutasDeclaradas.has(subRuta),
          `La ruta ${opcion.ruta} de la opción "${opcion.nombre}" no está declarada en CONTABILIDAD_ROUTES`
        ).toBe(true);
      }
    }
  });
});
