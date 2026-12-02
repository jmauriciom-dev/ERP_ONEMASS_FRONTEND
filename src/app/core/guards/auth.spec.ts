import { TestBed } from '@angular/core/testing';
import { provideRouter, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { AuthService } from '../services/auth';
import { authGuard, cambioContrasenaObligatorioGuard } from './auth';
import { ROLES_MODULO } from '../config/acceso.config';
import { COMPRAS_ROUTES } from '../../modules/compras/compras.routes';

describe('Control de rutas del ERP', () => {
  const ruta = { data: { roles: ROLES_MODULO['seguridad'] } };

  async function evaluar(
    usuario: { roles: string[]; requiereCambioContrasena?: boolean } | null,
    rutaEvaluada: { data?: Record<string, unknown> } = ruta,
  ): Promise<boolean | UrlTree> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            verificar: () => of(usuario),
            requiereCambioContrasena: () => Boolean(usuario?.requiereCambioContrasena),
          },
        },
      ],
    });
    const respuesta = TestBed.runInInjectionContext(() => authGuard(rutaEvaluada as never, {} as never));
    return firstValueFrom(respuesta as Observable<boolean | UrlTree>);
  }

  it('envía al login si no hay sesión', async () => {
    const resultado = await evaluar(null);
    expect((resultado as UrlTree).toString()).toBe('/');
  });

  it('niega Seguridad a Auditor y la permite a Administrador ERP', async () => {
    expect((await evaluar({ roles: ['AUDITOR'] }) as UrlTree).toString()).toBe('/acceso-denegado');
    TestBed.resetTestingModule();
    expect(await evaluar({ roles: ['ADMIN_ERP'] })).toBe(true);
  });

  it('permite Seguridad a la cuenta general de pruebas', async () => {
    expect(await evaluar({ roles: ['ACCESO_GENERAL_PRUEBAS'] })).toBe(true);
  });

  it('separa autorización de jefatura y cotizaciones de analista', async () => {
    const autorizacion = COMPRAS_ROUTES.find(r => r.path === 'solicitudes/autorizacion')!;
    expect((await evaluar({ roles: ['SOLICITANTE_AREA'] }, autorizacion) as UrlTree).toString()).toBe('/acceso-denegado');
    TestBed.resetTestingModule();
    expect(await evaluar({ roles: ['JEFATURA_AREA'] }, autorizacion)).toBe(true);
    TestBed.resetTestingModule();
    const registro = COMPRAS_ROUTES.find(r => r.path === 'cotizaciones/registro')!;
    expect((await evaluar({ roles: ['COMITE_COMPRAS'] }, registro) as UrlTree).toString()).toBe('/acceso-denegado');
    TestBed.resetTestingModule();
    expect(await evaluar({ roles: ['ANALISTA_COMPRAS'] }, registro)).toBe(true);
  });

  it('18. impide navegar a módulos y redirige a /cambiar-contrasena-obligatorio mientras el cambio está pendiente', async () => {
    const resultado = await evaluar({ roles: ['ADMIN_ERP'], requiereCambioContrasena: true });
    expect((resultado as UrlTree).toString()).toBe('/cambiar-contrasena-obligatorio');
  });

  it('21. cambioContrasenaObligatorioGuard evita ciclos: permite con cambio pendiente y saca a /dashboard cuando ya cambió', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            verificar: () => of({ roles: ['CAJERO_TESORERIA'], requiereCambioContrasena: true }),
            requiereCambioContrasena: () => true,
          },
        },
      ],
    });
    const permitir = await firstValueFrom(
      TestBed.runInInjectionContext(() => cambioContrasenaObligatorioGuard({} as never, {} as never)) as Observable<
        boolean | UrlTree
      >,
    );
    expect(permitir).toBe(true);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            verificar: () => of({ roles: ['CAJERO_TESORERIA'], requiereCambioContrasena: false }),
            requiereCambioContrasena: () => false,
          },
        },
      ],
    });
    const redirigirDashboard = await firstValueFrom(
      TestBed.runInInjectionContext(() => cambioContrasenaObligatorioGuard({} as never, {} as never)) as Observable<
        boolean | UrlTree
      >,
    );
    expect((redirigirDashboard as UrlTree).toString()).toBe('/dashboard');
  });
});
