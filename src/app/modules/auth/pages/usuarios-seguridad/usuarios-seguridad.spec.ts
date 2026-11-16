import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth';
import { UsuariosSeguridad } from './usuarios-seguridad';

describe('Administración de usuarios del ERP', () => {
  it('impide combinar roles transversales con roles operativos', () => {
    const componente = Object.create(UsuariosSeguridad.prototype) as UsuariosSeguridad;
    componente.nuevo = { correo: '', contrasena: '', nombre: '', apellidos: '', tipoDocumento: 'DNI', numeroDocumento: '', roles: ['AUDITOR'] };
    expect(componente.rolIncompatible('SOLICITANTE_AREA')).toBe(true);
    expect(componente.rolIncompatible('AUDITOR')).toBe(false);
    componente.nuevo.roles = ['SOLICITANTE_AREA'];
    expect(componente.rolIncompatible('GERENCIA')).toBe(true);
    expect(componente.rolIncompatible('JEFATURA_AREA')).toBe(false);
  });

  it('exige un rol antes de crear una cuenta y muestra el usuario registrado', async () => {
    const crearUsuario = vi.fn(dto => of({ usuarioId: 2, correo: dto.correo, nombre: dto.nombre, apellidos: dto.apellidos, estado: 'ACTIVO', roles: dto.roles }));
    await TestBed.configureTestingModule({
      imports: [UsuariosSeguridad],
      providers: [{ provide: AuthService, useValue: {
        usuarios: () => of([]),
        roles: () => of([{ codigo: 'AUDITOR', nombre: 'Auditor' }]),
        crearUsuario,
      } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(UsuariosSeguridad);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;
    pagina.nuevo = { correo: 'auditor@mass.pe', contrasena: 'contraseña-segura', nombre: 'Ana', apellidos: 'Prueba', tipoDocumento: 'DNI', numeroDocumento: '90000003', roles: [] };
    pagina.crear();
    expect(crearUsuario).not.toHaveBeenCalled();
    pagina.cambiarRol('AUDITOR', true);
    pagina.crear();
    fixture.detectChanges();
    expect(crearUsuario).toHaveBeenCalledWith(expect.objectContaining({ roles: ['AUDITOR'] }));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('auditor@mass.pe');
  });
});
