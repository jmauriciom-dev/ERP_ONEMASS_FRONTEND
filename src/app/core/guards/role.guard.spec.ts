import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { AuthService, UsuarioErp } from '../services/auth';
import { roleGuard } from './role.guard';

describe('RoleGuard - Control de Acceso y Roles Financieros', () => {
  let authService: AuthService;
  let router: Router;

  const crearUsuario = (roles: string[]): UsuarioErp => ({
    usuarioId: 1,
    correo: 'usuario@mass.pe',
    nombre: 'Usuario',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  });

  const crearSnapshot = (roles: string[], requiereEscritura = false): ActivatedRouteSnapshot => {
    return {
      data: {
        roles,
        requiereEscritura,
      },
    } as unknown as ActivatedRouteSnapshot;
  };

  const ejecutarGuard = async (snapshot: ActivatedRouteSnapshot) => {
    const retorno = TestBed.runInInjectionContext(() => roleGuard(snapshot, {} as any));
    if (retorno instanceof Observable) {
      return await firstValueFrom(retorno);
    }
    return await Promise.resolve(retorno);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            verificar: vi.fn(),
          },
        },
        {
          provide: Router,
          useValue: {
            parseUrl: vi.fn((url: string) => ({ url } as unknown as UrlTree)),
          },
        },
      ],
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  it('4. RoleGuard permite el rol correcto (ANALISTA_CXP para CxP, PROGRAMADOR_PAGOS para programación, etc.)', async () => {
    vi.spyOn(authService, 'verificar').mockReturnValue(
      of(crearUsuario(['ANALISTA_CXP'])),
    );

    const snapshot = crearSnapshot(['ANALISTA_CXP', 'CONTADOR']);
    const resultado = await ejecutarGuard(snapshot);

    expect(resultado).toBe(true);
  });

  it('5. RoleGuard bloquea rol incorrecto y redirige a /acceso-denegado', async () => {
    vi.spyOn(authService, 'verificar').mockReturnValue(
      of(crearUsuario(['VENDEDOR_CAJERO'])),
    );

    const snapshot = crearSnapshot(['EJECUTOR_TESORERIA']);
    const resultado = await ejecutarGuard(snapshot);

    expect(resultado).not.toBe(true);
    expect(router.parseUrl).toHaveBeenCalledWith('/acceso-denegado');
  });

  it('6. AUDITOR y GERENCIA no tienen acceso a acciones o rutas de escritura (requiereEscritura)', async () => {
    vi.spyOn(authService, 'verificar').mockReturnValue(
      of(crearUsuario(['AUDITOR'])),
    );

    // Ruta de escritura en programación
    const snapshotEscritura = crearSnapshot(['PROGRAMADOR_PAGOS', 'AUDITOR'], true);
    const resultado = await ejecutarGuard(snapshotEscritura);

    expect(resultado).not.toBe(true);
    expect(router.parseUrl).toHaveBeenCalledWith('/acceso-denegado');
  });

  it('7. ADMIN_ERP no obtiene acciones ni acceso financiero automáticamente', async () => {
    vi.spyOn(authService, 'verificar').mockReturnValue(
      of(crearUsuario(['ADMIN_ERP'])),
    );

    // Ruta puramente financiera
    const snapshotFinanciero = crearSnapshot([
      'ANALISTA_CXP',
      'PROGRAMADOR_PAGOS',
      'AUTORIZADOR_PAGOS',
      'EJECUTOR_TESORERIA',
      'CONTADOR',
    ]);
    const resultado = await ejecutarGuard(snapshotFinanciero);

    expect(resultado).not.toBe(true);
    expect(router.parseUrl).toHaveBeenCalledWith('/acceso-denegado');
  });

  it('8. RoleGuard bloquea módulos y redirige a /cambiar-contrasena-obligatorio cuando requiereCambioContrasena es true', async () => {
    vi.spyOn(authService, 'verificar').mockReturnValue(
      of({ ...crearUsuario(['ANALISTA_CXP']), requiereCambioContrasena: true }),
    );

    const snapshot = crearSnapshot(['ANALISTA_CXP']);
    const resultado = await ejecutarGuard(snapshot);

    expect(resultado).not.toBe(true);
    expect(router.parseUrl).toHaveBeenCalledWith('/cambiar-contrasena-obligatorio');
  });
});
