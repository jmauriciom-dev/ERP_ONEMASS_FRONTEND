import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth';
import { ContextoSucursalFinanzasService } from './contexto-sucursal-finanzas.service';

describe('ContextoSucursalFinanzasService - Alcance Territorial y Validación Multisucursal', () => {
  let sucursalService: ContextoSucursalFinanzasService;
  let authService: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ContextoSucursalFinanzasService,
        {
          provide: AuthService,
          useValue: {
            sucursalActiva: vi.fn(),
            sucursalActivaId: vi.fn(),
            sucursales: vi.fn(),
            alcanceSucursales: vi.fn(),
          },
        },
      ],
    });

    sucursalService = TestBed.inject(ContextoSucursalFinanzasService);
    authService = TestBed.inject(AuthService);
  });

  it('Rechaza programaciones multisucursal (mezcla de sucursales)', () => {
    vi.spyOn(authService, 'alcanceSucursales').mockReturnValue({
      usuarioId: 1,
      alcanceGlobalConsulta: false,
      alcanceGlobalOperacion: true,
      puedeCambiarSucursal: true,
      sucursalPrincipalId: 1,
      sucursales: [],
    });

    const res = sucursalService.validarProgramacionSucursalUnica([1, 2, 1]);

    expect(res.valida).toBe(false);
    expect(res.error).toContain('Se rechazan programaciones multisucursal');
  });

  it('Acepta programación cuando todas las cuotas pertenecen a una única sucursal operable', () => {
    vi.spyOn(authService, 'sucursales').mockReturnValue([
      {
        sucursalId: 1,
        codigo: 'SUC-01',
        nombre: 'Tienda 01',
        tipoSucursal: 'TIENDA',
        esPrincipal: true,
        puedeConsultar: true,
        puedeOperar: true,
      },
    ]);
    vi.spyOn(authService, 'alcanceSucursales').mockReturnValue({
      usuarioId: 1,
      alcanceGlobalConsulta: false,
      alcanceGlobalOperacion: false,
      puedeCambiarSucursal: false,
      sucursalPrincipalId: 1,
      sucursales: [],
    });

    const res = sucursalService.validarProgramacionSucursalUnica([1, 1, 1]);

    expect(res.valida).toBe(true);
    expect(res.sucursalId).toBe(1);
  });

  it('Rechaza programación si la sucursal única no tiene permiso de operación', () => {
    vi.spyOn(authService, 'sucursales').mockReturnValue([
      {
        sucursalId: 1,
        codigo: 'SUC-01',
        nombre: 'Tienda 01',
        tipoSucursal: 'TIENDA',
        esPrincipal: true,
        puedeConsultar: true,
        puedeOperar: false, // Solo consulta
      },
    ]);
    vi.spyOn(authService, 'alcanceSucursales').mockReturnValue({
      usuarioId: 1,
      alcanceGlobalConsulta: true,
      alcanceGlobalOperacion: false,
      puedeCambiarSucursal: false,
      sucursalPrincipalId: 1,
      sucursales: [],
    });

    const res = sucursalService.validarProgramacionSucursalUnica([1, 1]);

    expect(res.valida).toBe(false);
    expect(res.error).toContain('No cuenta con permisos de operación');
  });

  it('Interpreta correctamente error 403 territorial', () => {
    const error403 = { status: 403, error: 'Forbidden' };
    const mensaje = sucursalService.interpretarErrorTerritorial(error403);
    expect(mensaje).toContain('alcance territorial');
  });
});
