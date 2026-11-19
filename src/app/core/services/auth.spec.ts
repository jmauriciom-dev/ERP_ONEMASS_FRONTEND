import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import {
  AlcanceSucursalUsuarioDto,
  SucursalAutorizadaDto,
} from '../models/seguridad/sucursal-contexto';
import { AuthService, SesionErp, UsuarioErp } from './auth';

const USUARIO_PRUEBAS: UsuarioErp = {
  usuarioId: 3,
  correo: 'equipo@mass.pe',
  nombre: 'Equipo',
  apellidos: 'Pruebas',
  estado: 'ACTIVO',
  roles: ['ACCESO_GENERAL_PRUEBAS'],
};

const SESION_PRUEBAS: SesionErp = {
  token: 'token-opaco-123',
  expiraUtc: '2026-12-31T00:00:00Z',
  usuario: USUARIO_PRUEBAS,
};

const SUCURSAL_CEDI: SucursalAutorizadaDto = {
  sucursalId: 1,
  codigo: 'CEDI-CENTRAL',
  nombre: 'CEDI Central',
  tipoSucursal: 'CEDI',
  esPrincipal: true,
  puedeConsultar: true,
  puedeOperar: true,
};

const SUCURSAL_TIENDA: SucursalAutorizadaDto = {
  sucursalId: 2,
  codigo: 'TDA-LIMA-01',
  nombre: 'Tienda Lima Centro',
  tipoSucursal: 'TIENDA',
  esPrincipal: false,
  puedeConsultar: true,
  puedeOperar: true,
};

const SUCURSAL_NORTE: SucursalAutorizadaDto = {
  sucursalId: 3,
  codigo: 'TDA-NORTE',
  nombre: 'Tienda Norte',
  tipoSucursal: 'TIENDA',
  esPrincipal: false,
  puedeConsultar: true,
  puedeOperar: false,
};

function crearAlcance(
  overrides: Partial<AlcanceSucursalUsuarioDto> = {},
): AlcanceSucursalUsuarioDto {
  return {
    usuarioId: 3,
    alcanceGlobalConsulta: true,
    alcanceGlobalOperacion: true,
    puedeCambiarSucursal: true,
    sucursalPrincipalId: null,
    sucursales: [],
    ...overrides,
  };
}

describe('AuthService - contexto de sucursal activa', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  const seguridadUrl = `${API_CONFIG.baseUrl}/seguridad`;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('en login() guarda sesión, carga /me/sucursales y evita doble llamada en verificar()', async () => {
    const promesaLogin = firstValueFrom(service.login('equipo@mass.pe', 'clave-segura'));

    const reqLogin = httpMock.expectOne(`${seguridadUrl}/login`);
    expect(reqLogin.request.method).toBe('POST');
    reqLogin.flush(SESION_PRUEBAS);

    const reqAlcance = httpMock.expectOne(`${seguridadUrl}/me/sucursales`);
    expect(reqAlcance.request.method).toBe('GET');
    reqAlcance.flush(crearAlcance({ sucursales: [SUCURSAL_CEDI] }));

    const sesion = await promesaLogin;
    expect(sesion.token).toBe('token-opaco-123');
    expect(service.usuario()?.usuarioId).toBe(3);
    expect(service.sucursalActivaId()).toBe(1);
    expect(service.sucursalActiva()?.codigo).toBe('CEDI-CENTRAL');

    const promesaVerificar = firstValueFrom(service.verificar());
    const reqMe = httpMock.expectOne(`${seguridadUrl}/me`);
    reqMe.flush(USUARIO_PRUEBAS);
    httpMock.expectNone(`${seguridadUrl}/me/sucursales`);

    const usuario = await promesaVerificar;
    expect(usuario?.usuarioId).toBe(3);
  });

  it('en verificar() carga /me/sucursales cuando no existe alcance en memoria', async () => {
    sessionStorage.setItem('erp_sesion', 'token-opaco-recarga');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);

    const promesa = firstValueFrom(service.verificar());

    const reqMe = httpMock.expectOne(`${seguridadUrl}/me`);
    reqMe.flush(USUARIO_PRUEBAS);

    const reqAlcance = httpMock.expectOne(`${seguridadUrl}/me/sucursales`);
    reqAlcance.flush(
      crearAlcance({
        sucursalPrincipalId: 2,
        sucursales: [SUCURSAL_CEDI, SUCURSAL_TIENDA],
      }),
    );

    const usuario = await promesa;
    expect(usuario?.usuarioId).toBe(3);
    expect(service.sucursalActivaId()).toBe(2);
  });

  it('con cero sucursales deja sucursalActivaId en null y limpia erp_sucursal_activa', () => {
    sessionStorage.setItem(
      'erp_sucursal_activa',
      JSON.stringify({ usuarioId: 3, sucursalId: 1 }),
    );

    service.aplicarAlcance(crearAlcance({ sucursales: [] }));

    expect(service.sucursalActivaId()).toBeNull();
    expect(service.sucursalActiva()).toBeNull();
    expect(service.sucursales()).toEqual([]);
    expect(service.tieneAlcanceGlobal()).toBe(true);
    expect(sessionStorage.getItem('erp_sucursal_activa')).toBeNull();
  });

  it('con una sucursal la selecciona automáticamente y la persiste en sessionStorage', () => {
    service.aplicarAlcance(crearAlcance({ sucursales: [SUCURSAL_CEDI] }));

    expect(service.sucursalActivaId()).toBe(1);
    expect(service.sucursalActiva()?.codigo).toBe('CEDI-CENTRAL');
    expect(JSON.parse(sessionStorage.getItem('erp_sucursal_activa')!)).toEqual({
      usuarioId: 3,
      sucursalId: 1,
    });
  });

  it('con varias sucursales prioriza selección guardada válida del mismo usuario', () => {
    sessionStorage.setItem(
      'erp_sucursal_activa',
      JSON.stringify({ usuarioId: 3, sucursalId: 3 }),
    );

    service.aplicarAlcance(
      crearAlcance({
        sucursalPrincipalId: 2,
        sucursales: [SUCURSAL_CEDI, SUCURSAL_TIENDA, SUCURSAL_NORTE],
      }),
    );

    expect(service.sucursalActivaId()).toBe(3);
    expect(service.sucursalActiva()?.codigo).toBe('TDA-NORTE');
  });

  it('ignora selección guardada de otro usuario y usa sucursalPrincipalId válida', () => {
    sessionStorage.setItem(
      'erp_sucursal_activa',
      JSON.stringify({ usuarioId: 99, sucursalId: 3 }),
    );

    service.aplicarAlcance(
      crearAlcance({
        usuarioId: 3,
        sucursalPrincipalId: 2,
        sucursales: [SUCURSAL_CEDI, SUCURSAL_TIENDA, SUCURSAL_NORTE],
      }),
    );

    expect(service.sucursalActivaId()).toBe(2);
    expect(JSON.parse(sessionStorage.getItem('erp_sucursal_activa')!)).toEqual({
      usuarioId: 3,
      sucursalId: 2,
    });
  });

  it('usa la primera sucursal como fallback cuando no hay guardada válida ni principal válida', () => {
    sessionStorage.setItem(
      'erp_sucursal_activa',
      JSON.stringify({ usuarioId: 3, sucursalId: 999 }),
    );

    service.aplicarAlcance(
      crearAlcance({
        sucursalPrincipalId: 888,
        sucursales: [SUCURSAL_CEDI, SUCURSAL_TIENDA],
      }),
    );

    expect(service.sucursalActivaId()).toBe(1);
    expect(JSON.parse(sessionStorage.getItem('erp_sucursal_activa')!)).toEqual({
      usuarioId: 3,
      sucursalId: 1,
    });
  });

  it('rechaza ID no autorizado, 0 y NaN, y persiste cuando el nuevo ID es válido', () => {
    service.aplicarAlcance(
      crearAlcance({
        sucursalPrincipalId: 1,
        sucursales: [SUCURSAL_CEDI, SUCURSAL_TIENDA],
      }),
    );

    service.seleccionarSucursal(0);
    service.seleccionarSucursal(Number.NaN);
    service.seleccionarSucursal(999);
    expect(service.sucursalActivaId()).toBe(1);

    service.seleccionarSucursal(2);
    expect(service.sucursalActivaId()).toBe(2);
    expect(service.sucursalActiva()?.codigo).toBe('TDA-LIMA-01');
    expect(JSON.parse(sessionStorage.getItem('erp_sucursal_activa')!)).toEqual({
      usuarioId: 3,
      sucursalId: 2,
    });
  });

  it('no guarda 0 ni NaN mediante guardarSucursalActiva', () => {
    service.guardarSucursalActiva(3, 0);
    service.guardarSucursalActiva(3, Number.NaN);
    service.guardarSucursalActiva(0, 1);

    expect(sessionStorage.getItem('erp_sucursal_activa')).toBeNull();
  });

  it('limpia sesión y contexto de sucursal en logout', async () => {
    const promesaLogin = firstValueFrom(service.login('equipo@mass.pe', 'clave-segura'));
    httpMock.expectOne(`${seguridadUrl}/login`).flush(SESION_PRUEBAS);
    httpMock
      .expectOne(`${seguridadUrl}/me/sucursales`)
      .flush(crearAlcance({ sucursales: [SUCURSAL_CEDI] }));
    await promesaLogin;

    const promesaSalir = firstValueFrom(service.salir());
    const reqLogout = httpMock.expectOne(`${seguridadUrl}/logout`);
    expect(reqLogout.request.method).toBe('POST');
    reqLogout.flush(null);
    await promesaSalir;

    expect(service.token()).toBeNull();
    expect(service.usuario()).toBeNull();
    expect(service.alcanceSucursales()).toBeNull();
    expect(service.sucursalActivaId()).toBeNull();
    expect(service.cargandoSucursales()).toBe(false);
    expect(sessionStorage.getItem('erp_sesion')).toBeNull();
    expect(sessionStorage.getItem('erp_sucursal_activa')).toBeNull();
  });

  it('un error no 401 de /me/sucursales no invalida un login correcto', async () => {
    const promesaLogin = firstValueFrom(service.login('equipo@mass.pe', 'clave-segura'));

    httpMock.expectOne(`${seguridadUrl}/login`).flush(SESION_PRUEBAS);
    httpMock
      .expectOne(`${seguridadUrl}/me/sucursales`)
      .flush({ mensaje: 'Error interno' }, { status: 500, statusText: 'Server Error' });

    const sesion = await promesaLogin;
    expect(sesion.token).toBe('token-opaco-123');
    expect(service.token()).toBe('token-opaco-123');
    expect(service.usuario()?.usuarioId).toBe(3);
    expect(service.alcanceSucursales()).toBeNull();
    expect(service.sucursalActivaId()).toBeNull();
    expect(service.cargandoSucursales()).toBe(false);
    expect(sessionStorage.getItem('erp_sesion')).toBe('token-opaco-123');
  });
});
