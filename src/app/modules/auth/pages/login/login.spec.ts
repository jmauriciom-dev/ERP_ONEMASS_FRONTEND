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
});
