import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth';
import { Login } from './login';

describe('Login', () => {
  it('envía las credenciales al backend y abandona el login simulado', async () => {
    const login = vi.fn(() => of({ token: 'token', expiraUtc: '', usuario: { usuarioId: 1, correo: 'dylan@mass.pe', nombre: 'Dylan', apellidos: '', estado: 'ACTIVO', roles: ['ADMIN_ERP'] } }));
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthService, useValue: { login } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(Login);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.usuario = 'dylan@mass.pe';
    fixture.componentInstance.password = 'contraseña-larga';
    fixture.componentInstance.onSubmit();
    expect(login).toHaveBeenCalledWith('dylan@mass.pe', 'contraseña-larga');
    expect(fixture.componentInstance.password).toBe('');
  });

  it('16. requiereCambioContrasena en login redirige a /cambiar-contrasena-obligatorio', async () => {
    TestBed.resetTestingModule();
    const login = vi.fn(() =>
      of({
        token: 'token-temporal',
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
        },
      }),
    );
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthService, useValue: { login } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(Login);
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.componentInstance.usuario = 'cajero@tiendasmass.pe';
    fixture.componentInstance.password = 'TemporalReset#2026';
    fixture.componentInstance.onSubmit();

    expect(fixture.componentInstance.password).toBe('');
    expect(navigateSpy).toHaveBeenCalledWith(['/cambiar-contrasena-obligatorio']);
  });
});
