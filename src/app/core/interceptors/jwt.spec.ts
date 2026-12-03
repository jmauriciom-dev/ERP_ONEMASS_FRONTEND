import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth';
import { SucursalContextService } from '../services/sucursal-context.service';
import { sesionInterceptor } from './jwt';

describe('SesionInterceptor - Seguridad y JWT', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let sucursalContext: SucursalContextService;
  let router: Router;

  const TOKEN_PRUEBA = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTYiLCJ1c2VySWQiOiIxMCJ9.signature';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sesionInterceptor])),
        provideHttpClientTesting(),
        {
          provide: Router,
          useValue: { navigate: vi.fn() },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    sucursalContext = TestBed.inject(SucursalContextService);
    router = TestBed.inject(Router);

    authService.token.set(TOKEN_PRUEBA);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('1. Interceptor agrega cabecera Authorization: Bearer con el token actual', () => {
    http.get(`${environment.apiUrl}/comprobantes-proveedor`).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/comprobantes-proveedor`);
    expect(req.request.headers.has('Authorization')).toBe(true);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN_PRUEBA}`);
    req.flush([]);
  });

  it('2. Interceptor no imprime el token en consola ni en logs', () => {
    const logSpy = vi.spyOn(console, 'log');
    const infoSpy = vi.spyOn(console, 'info');
    const warnSpy = vi.spyOn(console, 'warn');
    const errorSpy = vi.spyOn(console, 'error');

    http.get(`${environment.apiUrl}/cuentas-por-pagar`).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/cuentas-por-pagar`);
    req.flush([]);

    const todosLosLogs = [
      ...logSpy.mock.calls.flat(),
      ...infoSpy.mock.calls.flat(),
      ...warnSpy.mock.calls.flat(),
      ...errorSpy.mock.calls.flat(),
    ].join(' ');

    expect(todosLosLogs).not.toContain(TOKEN_PRUEBA);

    logSpy.mockRestore();
    infoSpy.mockRestore();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it('3. Error 401 termina la sesión local y navega a la raíz (login)', () => {
    let errorRecibido: unknown;

    http.get(`${environment.apiUrl}/programaciones-pago`).subscribe({
      next: () => {
        throw new Error('No debió tener éxito con 401');
      },
      error: err => {
        errorRecibido = err;
      },
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/programaciones-pago`);
    req.flush({ detail: 'Token inválido o expirado' }, { status: 401, statusText: 'Unauthorized' });

    expect(errorRecibido).toBeDefined();
    expect(authService.token()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('4. Reconoce HTTP 403 CAMBIO_CONTRASENA_OBLIGATORIO, actualiza estado y redirige sin bucle ni error territorial', () => {
    let errorCapturado: unknown;
    http.get(`${environment.apiUrl}/comprobantes-proveedor`).subscribe({
      error: err => (errorCapturado = err),
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/comprobantes-proveedor`);
    req.flush(
      {
        codigo: 'CAMBIO_CONTRASENA_OBLIGATORIO',
        mensaje: 'Debes cambiar tu contraseña antes de continuar operando en el ERP.',
        requiereCambioContrasena: true,
      },
      { status: 403, statusText: 'Forbidden' },
    );

    expect(errorCapturado).toBeDefined();
    expect(authService.requiereCambioContrasena()).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/cambiar-contrasena-obligatorio']);

    (router.navigate as ReturnType<typeof vi.fn>).mockClear();

    http.get(`${environment.apiUrl}/seguridad/me`).subscribe({ error: () => {} });
    httpMock.expectOne(`${environment.apiUrl}/seguridad/me`).flush(
      {
        codigo: 'CAMBIO_CONTRASENA_OBLIGATORIO',
        mensaje: 'Debes cambiar tu contraseña.',
        requiereCambioContrasena: true,
      },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(router.navigate).not.toHaveBeenCalled();

    http.post(`${environment.apiUrl}/seguridad/cambiar-contrasena-obligatorio`, {}).subscribe({ error: () => {} });
    httpMock.expectOne(`${environment.apiUrl}/seguridad/cambiar-contrasena-obligatorio`).flush(
      {
        codigo: 'CAMBIO_CONTRASENA_OBLIGATORIO',
        mensaje: 'Debes cambiar tu contraseña.',
        requiereCambioContrasena: true,
      },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('5. HTTP 403 con cuerpo vacío en sucursal autorizada no activa falso error territorial', () => {
    authService.aplicarAlcance({
      usuarioId: 3,
      alcanceGlobalConsulta: false,
      alcanceGlobalOperacion: false,
      puedeCambiarSucursal: false,
      sucursalPrincipalId: 1,
      sucursales: [
        {
          sucursalId: 1,
          codigo: 'CEDI-CENTRAL',
          nombre: 'CEDI Central',
          tipoSucursal: 'CEDI',
          esPrincipal: true,
          puedeConsultar: true,
          puedeOperar: true,
        },
      ],
    });

    http.get(`${environment.apiUrl}/ordenes-compra`, { params: { sucursalId: '1' } }).subscribe({
      error: () => {},
    });
    httpMock
      .expectOne(`${environment.apiUrl}/ordenes-compra?sucursalId=1`)
      .flush(null, { status: 403, statusText: 'Forbidden' });

    expect(sucursalContext.errorTerritorial()).toBeNull();
  });

  it('6. HTTP 403 con mensaje territorial explícito o sucursal no autorizada sí activa errorTerritorial', () => {
    authService.aplicarAlcance({
      usuarioId: 3,
      alcanceGlobalConsulta: false,
      alcanceGlobalOperacion: false,
      puedeCambiarSucursal: false,
      sucursalPrincipalId: 1,
      sucursales: [
        {
          sucursalId: 1,
          codigo: 'CEDI-CENTRAL',
          nombre: 'CEDI Central',
          tipoSucursal: 'CEDI',
          esPrincipal: true,
          puedeConsultar: true,
          puedeOperar: true,
        },
      ],
    });

    http.get(`${environment.apiUrl}/ventas?sucursalId=99`).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiUrl}/ventas?sucursalId=99`)
      .flush(null, { status: 403, statusText: 'Forbidden' });

    expect(sucursalContext.errorTerritorial()).toContain('Alcance territorial insuficiente');

    sucursalContext.limpiarErrorTerritorial();
    http.get(`${environment.apiUrl}/ventas`).subscribe({ error: () => {} });
    httpMock
      .expectOne(`${environment.apiUrl}/ventas`)
      .flush(
        { mensaje: 'No tienes permiso para consultar la sucursal solicitada.' },
        { status: 403, statusText: 'Forbidden' },
      );

    expect(sucursalContext.errorTerritorial()).toContain('No tienes permiso para consultar la sucursal');
  });
});
