import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { SucursalAutorizadaDto } from '../../../core/models/seguridad/sucursal-contexto';
import { AuthService, UsuarioErp } from '../../../core/services/auth';
import { Header } from './header';

const USUARIO_TEST: UsuarioErp = {
  usuarioId: 3,
  correo: 'equipo@mass.pe',
  nombre: 'Equipo',
  apellidos: 'Pruebas',
  estado: 'ACTIVO',
  roles: ['ACCESO_GENERAL_PRUEBAS'],
};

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

interface AuthHeaderStub {
  usuario: ReturnType<typeof signal<UsuarioErp | null>>;
  cargandoSucursales: ReturnType<typeof signal<boolean>>;
  sucursales: ReturnType<typeof signal<SucursalAutorizadaDto[]>>;
  sucursalActiva: ReturnType<typeof signal<SucursalAutorizadaDto | null>>;
  sucursalActivaId: ReturnType<typeof signal<number | null>>;
  puedeCambiarSucursal: ReturnType<typeof signal<boolean>>;
  seleccionarSucursal: ReturnType<typeof vi.fn>;
  salir: ReturnType<typeof vi.fn>;
}

function crearAuthStub(opciones: {
  usuario?: UsuarioErp | null;
  cargando?: boolean;
  sucursales?: SucursalAutorizadaDto[];
  sucursalActivaId?: number | null;
  puedeCambiarSucursal?: boolean;
} = {}): AuthHeaderStub {
  const lista = opciones.sucursales ?? [];
  const activaId = opciones.sucursalActivaId ?? null;
  const activa = lista.find(s => s.sucursalId === activaId) ?? null;

  return {
    usuario: signal(opciones.usuario === undefined ? USUARIO_TEST : opciones.usuario),
    cargandoSucursales: signal(opciones.cargando ?? false),
    sucursales: signal(lista),
    sucursalActiva: signal(activa),
    sucursalActivaId: signal(activaId),
    puedeCambiarSucursal: signal(opciones.puedeCambiarSucursal ?? false),
    seleccionarSucursal: vi.fn(),
    salir: vi.fn(() => of(null)),
  };
}

describe('Header', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function montarHeader(authStub: AuthHeaderStub): Promise<{
    fixture: ComponentFixture<Header>;
    component: Header;
    router: Router;
  }> {
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([]), { provide: AuthService, useValue: authStub }],
    }).compileComponents();

    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, component: fixture.componentInstance, router };
  }

  it('sin usuario no renderiza selector de sucursal ni botón de logout', async () => {
    const authStub = crearAuthStub({ usuario: null });
    const { fixture } = await montarHeader(authStub);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.app-header__branch')).toBeNull();
    expect(el.querySelector('.app-header__logout')).toBeNull();
  });

  it('mientras carga muestra "Cargando sucursales..."', async () => {
    const authStub = crearAuthStub({ cargando: true });
    const { fixture } = await montarHeader(authStub);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Cargando sucursales...');
  });

  it('con cero sucursales muestra "No hay sucursales disponibles"', async () => {
    const authStub = crearAuthStub({ sucursales: [] });
    const { fixture } = await montarHeader(authStub);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('No hay sucursales disponibles');
    expect(el.querySelector('select')).toBeNull();
  });

  it('con una sucursal muestra texto de solo lectura "CODIGO · Nombre"', async () => {
    const authStub = crearAuthStub({
      sucursales: [SUCURSAL_1],
      sucursalActivaId: 1,
      puedeCambiarSucursal: true,
    });
    const { fixture } = await montarHeader(authStub);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('select')).toBeNull();
    expect(el.textContent).toContain('CEDI-CENTRAL · CEDI Central');
  });

  it('con varias sucursales y puedeCambiarSucursal muestra select y marca la principal', async () => {
    const authStub = crearAuthStub({
      sucursales: [SUCURSAL_1, SUCURSAL_2],
      sucursalActivaId: 1,
      puedeCambiarSucursal: true,
    });
    const { fixture } = await montarHeader(authStub);
    const el = fixture.nativeElement as HTMLElement;

    const select = el.querySelector('select') as HTMLSelectElement | null;
    expect(select).not.toBeNull();
    const opciones = Array.from(select!.querySelectorAll('option')).map(o => o.textContent?.trim());
    expect(opciones).toEqual([
      'CEDI-CENTRAL - CEDI Central (CEDI) (Principal)',
      'TDA-LIMA-01 - Tienda Lima Centro (TIENDA)',
    ]);
    expect(select!.value).toBe('1');
  });

  it('al cambiar opción llama a auth.seleccionarSucursal con el ID numérico', async () => {
    const authStub = crearAuthStub({
      sucursales: [SUCURSAL_1, SUCURSAL_2],
      sucursalActivaId: 1,
      puedeCambiarSucursal: true,
    });
    const { fixture } = await montarHeader(authStub);
    const select = (fixture.nativeElement as HTMLElement).querySelector(
      'select',
    ) as HTMLSelectElement;

    select.value = '2';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(authStub.seleccionarSucursal).toHaveBeenCalledWith(2);
  });

  it('ejecuta salir() y navega al login en logout', async () => {
    const authStub = crearAuthStub({ sucursales: [SUCURSAL_1], sucursalActivaId: 1 });
    const { fixture, router } = await montarHeader(authStub);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const btnLogout = (fixture.nativeElement as HTMLElement).querySelector(
      '.app-header__logout',
    ) as HTMLButtonElement;
    btnLogout.click();

    expect(authStub.salir).toHaveBeenCalledTimes(1);
    expect(navSpy).toHaveBeenCalledWith(['/']);
  });
});
