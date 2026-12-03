import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of, switchMap } from 'rxjs';
import { resolverAlcancePantalla } from '../config/alcance-pantallas.config';
import { authGuard, roleGuard } from '../guards/auth';
import { sesionInterceptor } from '../interceptors/jwt';
import { AlcanceSucursalUsuarioDto, SucursalAutorizadaDto } from '../models/seguridad/sucursal-contexto';
import { AuthService } from './auth';
import { ContextoSucursalFinanzasService } from './finanzas/contexto-sucursal-finanzas.service';
import { SucursalContextService } from './sucursal-context.service';

const SUCURSAL_1: SucursalAutorizadaDto = {
  sucursalId: 1,
  codigo: 'CEDI-CENTRAL',
  nombre: 'CEDI Central',
  tipoSucursal: 'CEDI',
  esPrincipal: true,
  puedeConsultar: true,
  puedeOperar: true,
};

const SUCURSAL_2: SucursalAutorizadaDto = {
  sucursalId: 2,
  codigo: 'TDA-LIMA-01',
  nombre: 'Tienda Lima Centro',
  tipoSucursal: 'TIENDA',
  esPrincipal: false,
  puedeConsultar: true,
  puedeOperar: true,
};

function alcanceUnico(): AlcanceSucursalUsuarioDto {
  return {
    usuarioId: 10,
    alcanceGlobalConsulta: false,
    alcanceGlobalOperacion: false,
    puedeCambiarSucursal: false,
    sucursalPrincipalId: 1,
    sucursales: [SUCURSAL_1],
  };
}

function alcanceMultisucursal(): AlcanceSucursalUsuarioDto {
  return {
    usuarioId: 11,
    alcanceGlobalConsulta: false,
    alcanceGlobalOperacion: false,
    puedeCambiarSucursal: true,
    sucursalPrincipalId: 1,
    sucursales: [SUCURSAL_1, SUCURSAL_2],
  };
}

function alcanceGlobal(): AlcanceSucursalUsuarioDto {
  return {
    usuarioId: 12,
    alcanceGlobalConsulta: true,
    alcanceGlobalOperacion: true,
    puedeCambiarSucursal: true,
    sucursalPrincipalId: 1,
    sucursales: [SUCURSAL_1, SUCURSAL_2],
  };
}

describe('SucursalContextService - Contexto Único Reactivo y Seguridad Territorial', () => {
  let service: SucursalContextService;
  let finanzasCtx: ContextoSucursalFinanzasService;
  let auth: AuthService;
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sesionInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    service = TestBed.inject(SucursalContextService);
    finanzasCtx = TestBed.inject(ContextoSucursalFinanzasService);
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('usuario con una sola sucursal: no puede cambiar sucursal ni activar modo consolidado', () => {
    auth.aplicarAlcance(alcanceUnico());

    expect(service.sucursalActivaId()).toBe(1);
    expect(service.puedeCambiarSucursal()).toBe(false);
    expect(service.puedeUsarModoConsolidado()).toBe(false);

    expect(service.solicitarCambioSucursal(2)).toBe(false);
    expect(service.sucursalActivaId()).toBe(1);
    expect(service.errorTerritorial()).toContain('no está autorizada');

    expect(service.establecerModoConsolidado(true)).toBe(false);
    expect(service.modoConsolidado()).toBe(false);
  });

  it('usuario con varias sucursales sin alcance global: puede alternar entre sus sucursales pero no ver todas', () => {
    auth.aplicarAlcance(alcanceMultisucursal());

    expect(service.sucursalActivaId()).toBe(1);
    expect(service.puedeCambiarSucursal()).toBe(true);
    expect(service.puedeUsarModoConsolidado()).toBe(false);

    const aceptado = service.solicitarCambioSucursal(2);
    expect(aceptado).toBe(true);
    expect(service.sucursalActivaId()).toBe(2);
    expect(finanzasCtx.sucursalActivaId()).toBe(2);
    expect(JSON.parse(sessionStorage.getItem('erp_sucursal_activa')!)).toEqual({
      usuarioId: 11,
      sucursalId: 2,
    });

    // No autorizada (99) bloqueada
    expect(service.solicitarCambioSucursal(99)).toBe(false);
    expect(service.sucursalActivaId()).toBe(2);

    // Consolidado bloqueado
    expect(service.establecerModoConsolidado(true)).toBe(false);
    expect(service.sucursalConsultaEfectivaId()).toBe(2);
  });

  it('usuario con alcance global: soporta LOCAL_O_CONSOLIDADA (sucursalId vs null) y bloquea consolidado en POR_SUCURSAL', () => {
    auth.aplicarAlcance(alcanceGlobal());

    const emisionesLocalCons: (number | null)[] = [];
    const emisionesPorSucursal: (number | null)[] = [];
    const emisionesCorporativa: (number | null)[] = [];

    const sub1 = service.alcanceConsulta$('LOCAL_O_CONSOLIDADA').subscribe((c) => emisionesLocalCons.push(c.sucursalId));
    const sub2 = service.alcanceConsulta$('POR_SUCURSAL').subscribe((c) => emisionesPorSucursal.push(c.sucursalId));
    const sub3 = service.alcanceConsulta$('CORPORATIVA').subscribe((c) => emisionesCorporativa.push(c.sucursalId));

    expect(service.establecerModoConsolidado(true)).toBe(true);
    expect(service.sucursalConsultaEfectivaId()).toBeNull();

    expect(service.solicitarCambioSucursal(2)).toBe(true);
    expect(service.modoConsolidado()).toBe(false);
    expect(service.sucursalConsultaEfectivaId()).toBe(2);

    expect(emisionesLocalCons).toEqual([1, null, 2]);
    expect(emisionesPorSucursal).toEqual([1, 2]);
    expect(emisionesCorporativa).toEqual([null]); // Solo emite una vez y no recarga

    sub1.unsubscribe();
    sub2.unsubscribe();
    sub3.unsubscribe();
  });

  it('cancela solicitudes HTTP anteriores con switchMap cuando cambia rápidamente la sucursal', () => {
    auth.aplicarAlcance(alcanceMultisucursal());
    const respuestas: unknown[] = [];

    const sub = service
      .alcanceConsulta$('POR_SUCURSAL')
      .pipe(switchMap((ctx) => http.get(`/api/ventas?sucursalId=${ctx.sucursalId}`)))
      .subscribe((r) => respuestas.push(r));

    const req1 = httpMock.expectOne('/api/ventas?sucursalId=1');
    expect(req1.cancelled).toBe(false);

    // Cambio rápido a sucursal 2 antes de que responda la 1
    service.solicitarCambioSucursal(2);
    expect(req1.cancelled).toBe(true);

    const req2 = httpMock.expectOne('/api/ventas?sucursalId=2');
    req2.flush([{ ventaId: 200 }]);
    expect(respuestas).toEqual([[{ ventaId: 200 }]]);

    sub.unsubscribe();
  });

  it('solicita confirmación cuando hay cambios pendientes sin guardar y mantiene sucursal anterior si se cancela', () => {
    auth.aplicarAlcance(alcanceMultisucursal());
    const desregistrar = service.registrarProtectorCambios(() => 'Formulario de venta modificado');

    const okCancelado = service.solicitarCambioSucursal(2, () => false);
    expect(okCancelado).toBe(false);
    expect(service.sucursalActivaId()).toBe(1);

    const okConfirmado = service.solicitarCambioSucursal(2, () => true);
    expect(okConfirmado).toBe(true);
    expect(service.sucursalActivaId()).toBe(2);

    desregistrar();
  });

  it('bloquea manipulación de sucursalId en URL mediante authGuard y roleGuard', async () => {
    vi.spyOn(auth, 'verificar').mockReturnValue(
      of({
        usuarioId: 11,
        correo: 'vendedor@tiendasmass.pe',
        nombre: 'Vendedor',
        apellidos: 'Test',
        estado: 'ACTIVO',
        roles: ['CONTADOR'],
      }),
    );
    auth.aplicarAlcance(alcanceMultisucursal());

    const rutaManipulada = {
      data: { roles: ['CONTADOR'] },
      queryParams: { sucursalId: '999' },
      queryParamMap: { get: (k: string) => (k === 'sucursalId' ? '999' : null) },
    } as unknown as ActivatedRouteSnapshot;

    const resAuth = await firstValueFrom(
      TestBed.runInInjectionContext(() => authGuard(rutaManipulada, {} as never)) as Observable<boolean | UrlTree>,
    );
    expect((resAuth as UrlTree).toString()).toContain('/acceso-denegado');
    expect((resAuth as UrlTree).toString()).toContain('alcance-territorial');
    expect(service.errorTerritorial()).toContain('sucursal #999');

    service.limpiarErrorTerritorial();
    const resRole = await firstValueFrom(
      TestBed.runInInjectionContext(() => roleGuard(rutaManipulada, {} as never)) as Observable<boolean | UrlTree>,
    );
    expect((resRole as UrlTree).toString()).toContain('/acceso-denegado');
  });

  it('interceptor HTTP captura error 403 territorial y notifica mensaje claro', () => {
    auth.token.set('token-demo');
    let capturado: HttpErrorResponse | undefined;

    http.get('/api/ventas?sucursalId=99').subscribe({
      error: (err: HttpErrorResponse) => {
        capturado = err;
      },
    });

    const req = httpMock.expectOne('/api/ventas?sucursalId=99');
    req.flush(
      { mensaje: 'No tiene autorización para consultar la sucursal #99.' },
      { status: 403, statusText: 'Forbidden' },
    );

    expect((capturado as HttpErrorResponse | undefined)?.status).toBe(403);
    expect(service.errorTerritorial()).toContain('sucursal #99');
  });

  it('resuelve correctamente la matriz de clasificación POR_SUCURSAL / CORPORATIVA / LOCAL_O_CONSOLIDADA', () => {
    expect(resolverAlcancePantalla('/contabilidad/caja/cajas').alcance).toBe('POR_SUCURSAL');
    expect(resolverAlcancePantalla('/inventarios/kardex').alcance).toBe('POR_SUCURSAL');
    expect(resolverAlcancePantalla('/contabilidad/contable/plan-cuentas').alcance).toBe('CORPORATIVA');
    expect(resolverAlcancePantalla('/contabilidad/contable/periodos').alcance).toBe('CORPORATIVA');
    expect(resolverAlcancePantalla('/contabilidad/contable/libros-electronicos').alcance).toBe('CORPORATIVA');
    expect(resolverAlcancePantalla('/contabilidad/contable/asientos').alcance).toBe('LOCAL_O_CONSOLIDADA');
    expect(resolverAlcancePantalla('/contabilidad/contable/estado-situacion-financiera').alcance).toBe('LOCAL_O_CONSOLIDADA');
  });

  it('limpia errorTerritorial y modoConsolidado al cerrar sesión o cambiar de usuario autenticado', () => {
    auth.token.set('token-contador');
    auth.usuario.set({
      usuarioId: 3,
      correo: 'contadorgeneral@tiendasmass.pe',
      nombre: 'Contador',
      apellidos: 'General',
      estado: 'ACTIVO',
      roles: ['CONTADOR_GENERAL'],
    });
    auth.aplicarAlcance(alcanceGlobal());
    service.establecerModoConsolidado(true);
    service.notificarErrorTerritorial('Error territorial previo');
    TestBed.flushEffects();

    expect(service.errorTerritorial()).toBe('Error territorial previo');
    expect(service.modoConsolidado()).toBe(true);

    // Cambio directo de usuario
    auth.usuario.set({
      usuarioId: 1,
      correo: 'admin@tiendasmass.pe',
      nombre: 'Admin',
      apellidos: 'Principal',
      estado: 'ACTIVO',
      roles: ['ADMIN_ERP'],
    });
    TestBed.flushEffects();

    expect(service.errorTerritorial()).toBeNull();
    expect(service.modoConsolidado()).toBe(false);

    // Cierre de sesión
    service.notificarErrorTerritorial('Otro error');
    auth.cerrarSesionLocal();
    TestBed.flushEffects();

    expect(service.errorTerritorial()).toBeNull();
    expect(service.modoConsolidado()).toBe(false);
  });
});
