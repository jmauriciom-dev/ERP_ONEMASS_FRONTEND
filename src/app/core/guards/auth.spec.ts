import { TestBed } from '@angular/core/testing';
import { provideRouter, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { AuthService } from '../services/auth';
import { authGuard } from './auth';
import { ROLES_MODULO } from '../config/acceso.config';
import { COMPRAS_ROUTES } from '../../modules/compras/compras.routes';

describe('Control de rutas del ERP', () => {
  const ruta = { data: { roles: ROLES_MODULO['seguridad'] } };

  async function evaluar(roles: string[] | null, rutaEvaluada: { data?: Record<string, unknown> } = ruta): Promise<boolean | UrlTree> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { verificar: () => of(roles ? { roles } : null) } },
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
    expect((await evaluar(['AUDITOR']) as UrlTree).toString()).toBe('/acceso-denegado');
    TestBed.resetTestingModule();
    expect(await evaluar(['ADMIN_ERP'])).toBe(true);
  });

  it('permite Seguridad a la cuenta general de pruebas', async () => {
    expect(await evaluar(['ACCESO_GENERAL_PRUEBAS'])).toBe(true);
  });

  it('separa autorización de jefatura y cotizaciones de analista', async () => {
    const autorizacion = COMPRAS_ROUTES.find(r => r.path === 'solicitudes/autorizacion')!;
    expect((await evaluar(['SOLICITANTE_AREA'], autorizacion) as UrlTree).toString()).toBe('/acceso-denegado');
    TestBed.resetTestingModule();
    expect(await evaluar(['JEFATURA_AREA'], autorizacion)).toBe(true);
    TestBed.resetTestingModule();
    const registro = COMPRAS_ROUTES.find(r => r.path === 'cotizaciones/registro')!;
    expect((await evaluar(['COMITE_COMPRAS'], registro) as UrlTree).toString()).toBe('/acceso-denegado');
    TestBed.resetTestingModule();
    expect(await evaluar(['ANALISTA_COMPRAS'], registro)).toBe(true);
  });
});
