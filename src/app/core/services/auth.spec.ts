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

  it('17. GET /me restaura requiereCambioContrasena tras recarga y omite /me/sucursales mientras esté bloqueado', async () => {
    sessionStorage.setItem('erp_sesion', 'token-pendiente');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);

    const promesa = firstValueFrom(service.verificar());
    httpMock.expectOne(`${seguridadUrl}/me`).flush({
      ...USUARIO_PRUEBAS,
      requiereCambioContrasena: true,
      passwordActualizadaEnUtc: '2026-12-02T06:10:00Z',
      rowVersion: 'AAAAAAAAAAM=',
    });
    httpMock.expectNone(`${seguridadUrl}/me/sucursales`);

    const usuario = await promesa;
    expect(usuario?.requiereCambioContrasena).toBe(true);
    expect(service.requiereCambioContrasena()).toBe(true);
  });

  it('login con requiereCambioContrasena=true guarda token y omite /me/sucursales; cambiarContrasenaObligatorio actualiza sesión sin borrar token', async () => {
    const promesaLogin = firstValueFrom(service.login('cajero@tiendasmass.pe', 'TemporalReset#2026'));
    httpMock.expectOne(`${seguridadUrl}/login`).flush({
      token: 'token-opaco-cajero',
      expiraUtc: '2026-12-02T14:15:00Z',
      requiereCambioContrasena: true,
      usuario: {
        usuarioId: 20,
        correo: 'cajero@tiendasmass.pe',
        nombre: 'Cajero',
        apellidos: 'Uno',
        estado: 'ACTIVO',
        roles: ['CAJERO_TESORERIA'],
        requiereCambioContrasena: true,
        rowVersion: 'AAAAAAAAAAM=',
      },
    });
    httpMock.expectNone(`${seguridadUrl}/me/sucursales`);

    const sesion = await promesaLogin;
    expect(sesion.requiereCambioContrasena).toBe(true);
    expect(service.requiereCambioContrasena()).toBe(true);
    expect(service.token()).toBe('token-opaco-cajero');

    const promesaCambio = firstValueFrom(
      service.cambiarContrasenaObligatorio({
        nuevaContrasena: 'UsuarioFinal!2027',
        confirmarContrasena: 'UsuarioFinal!2027',
      }),
    );
    const reqCambio = httpMock.expectOne(`${seguridadUrl}/cambiar-contrasena-obligatorio`);
    expect(reqCambio.request.method).toBe('POST');
    expect(reqCambio.request.body).toEqual({
      nuevaContrasena: 'UsuarioFinal!2027',
      confirmarContrasena: 'UsuarioFinal!2027',
    });
    reqCambio.flush({
      usuarioId: 20,
      correo: 'cajero@tiendasmass.pe',
      debeCambiarPassword: false,
      requiereCambioContrasena: false,
      passwordActualizadaEnUtc: '2026-12-02T06:12:00Z',
      fechaModificacionUtc: '2026-12-02T06:12:00Z',
      otrasSesionesRevocadas: 0,
      mensaje: 'Contraseña actualizada correctamente.',
    });

    await promesaCambio;
    expect(service.requiereCambioContrasena()).toBe(false);
    expect(service.usuario()?.requiereCambioContrasena).toBe(false);
    expect(service.token()).toBe('token-opaco-cajero');
  });

  it('restablecerContrasenaUsuario envía PATCH exacto al endpoint de administración', async () => {
    const promesa = firstValueFrom(
      service.restablecerContrasenaUsuario(20, {
        nuevaContrasena: 'TemporalReset#2026',
        confirmarContrasena: 'TemporalReset#2026',
        debeCambiarContrasena: true,
        cerrarSesiones: true,
        motivo: '  Solicitud mesa de ayuda  ',
        rowVersionUsuario: 'AQAAAAAAAAE=',
      }),
    );

    const req = httpMock.expectOne(`${seguridadUrl}/usuarios/20/restablecer-contrasena`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      nuevaContrasena: 'TemporalReset#2026',
      confirmarContrasena: 'TemporalReset#2026',
      debeCambiarContrasena: true,
      cerrarSesiones: true,
      motivo: 'Solicitud mesa de ayuda',
      rowVersionUsuario: 'AQAAAAAAAAE=',
    });
    req.flush({
      usuarioId: 20,
      usuarioName: 'cajero@tiendasmass.pe',
      correo: 'cajero@tiendasmass.pe',
      debeCambiarPassword: true,
      requiereCambioContrasena: true,
      passwordActualizadaEnUtc: '2026-12-02T06:10:00Z',
      fechaModificacionUtc: '2026-12-02T06:10:00Z',
      modificadoPorUsuarioId: 2,
      cerrarSesionesSolicitado: true,
      sesionesRevocadas: 1,
      rowVersionUsuario: 'AAAAAAAAAAM=',
      mensaje: 'Contraseña restablecida correctamente.',
    });

    const respuesta = await promesa;
    expect(respuesta.rowVersionUsuario).toBe('AAAAAAAAAAM=');
  });
});
