import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService, UsuarioErp } from '../../../../core/services/auth';
import { CambiarContrasenaObligatorio } from './cambiar-contrasena-obligatorio';

describe('CambiarContrasenaObligatorio', () => {
  const usuarioPendiente: UsuarioErp = {
    usuarioId: 20,
    usuarioName: 'cajero@tiendasmass.pe',
    correo: 'cajero@tiendasmass.pe',
    nombre: 'Cajero',
    apellidos: 'Uno',
    estado: 'ACTIVO',
    roles: ['CAJERO_TESORERIA'],
    requiereCambioContrasena: true,
  };

  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  function configurar(overrides: {
    cambiarSpy?: ReturnType<typeof vi.fn>;
    verificarSpy?: ReturnType<typeof vi.fn>;
    salirSpy?: ReturnType<typeof vi.fn>;
  } = {}) {
    sessionStorage.setItem('erp_sesion', 'token-opaco-vigente');

    const cambiarSpy =
      overrides.cambiarSpy ??
      vi.fn().mockReturnValue(
        of({
          usuarioId: 20,
          correo: 'cajero@tiendasmass.pe',
          debeCambiarPassword: false,
          requiereCambioContrasena: false,
          passwordActualizadaEnUtc: '2026-12-02T06:12:00Z',
          fechaModificacionUtc: '2026-12-02T06:12:00Z',
          otrasSesionesRevocadas: 0,
          mensaje: 'Contraseña actualizada correctamente.',
        }),
      );

    const verificarSpy =
      overrides.verificarSpy ??
      vi.fn().mockReturnValue(of({ ...usuarioPendiente, requiereCambioContrasena: false }));

    const salirSpy = overrides.salirSpy ?? vi.fn().mockReturnValue(of(null));
    const cerrarSesionLocal = vi.fn(() => sessionStorage.clear());

    TestBed.configureTestingModule({
      imports: [CambiarContrasenaObligatorio],
      providers: [
        {
          provide: AuthService,
          useValue: {
            usuario: () => usuarioPendiente,
            cambiarContrasenaObligatorio: cambiarSpy,
            verificar: verificarSpy,
            salir: salirSpy,
            cerrarSesionLocal,
          },
        },
        {
          provide: Router,
          useValue: { navigate: vi.fn().mockResolvedValue(true) },
        },
      ],
    });

    const fixture = TestBed.createComponent(CambiarContrasenaObligatorio);
    const router = TestBed.inject(Router);
    fixture.detectChanges();
    return {
      fixture,
      comp: fixture.componentInstance,
      router,
      cambiarSpy,
      verificarSpy,
      salirSpy,
      cerrarSesionLocal,
    };
  }

  it('muestra título, requisitos, usuario, y no solicita contraseña temporal', () => {
    const { fixture } = configurar();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Cambio obligatorio de contraseña');
    expect(el.textContent).toContain('cajero@tiendasmass.pe');
    expect(el.textContent).toContain('Entre 12 y 64 caracteres');
    expect(el.querySelectorAll('input[type="password"]').length).toBe(2);
  });

  it('20. el cambio exitoso actualiza la sesión vía GET /me, limpia campos, conserva token y navega a /dashboard sin forzar login', () => {
    const { comp, router, cambiarSpy, verificarSpy } = configurar();

    comp.onNuevaInput('UsuarioFinal!2027');
    comp.onConfirmarInput('UsuarioFinal!2027');
    expect(comp.formularioValido()).toBe(true);

    comp.onSubmit();

    expect(cambiarSpy).toHaveBeenCalledWith({
      nuevaContrasena: 'UsuarioFinal!2027',
      confirmarContrasena: 'UsuarioFinal!2027',
    });
    expect(verificarSpy).toHaveBeenCalledTimes(1);
    expect(comp.nuevaContrasena()).toBe('');
    expect(comp.confirmarContrasena()).toBe('');
    expect(sessionStorage.getItem('erp_sesion')).toBe('token-opaco-vigente');
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('maneja 401 limpiando campos, cerrando sesión local y redirigiendo al login', () => {
    const cambiarSpy = vi.fn().mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, error: { mensaje: 'Expirada' } })),
    );
    const { comp, router, cerrarSesionLocal } = configurar({ cambiarSpy });

    comp.onNuevaInput('UsuarioFinal!2027');
    comp.onConfirmarInput('UsuarioFinal!2027');
    comp.onSubmit();

    expect(comp.nuevaContrasena()).toBe('');
    expect(comp.confirmarContrasena()).toBe('');
    expect(cerrarSesionLocal).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('22. cerrar sesión funciona desde la pantalla obligatoria', () => {
    const { comp, router, salirSpy } = configurar();

    comp.onNuevaInput('UsuarioFinal!2027');
    comp.onConfirmarInput('UsuarioFinal!2027');
    comp.cerrarSesion();

    expect(comp.nuevaContrasena()).toBe('');
    expect(comp.confirmarContrasena()).toBe('');
    expect(salirSpy).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});
