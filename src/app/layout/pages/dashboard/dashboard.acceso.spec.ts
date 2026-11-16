import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/services/auth';
import { Dashboard } from './dashboard';

describe('Aplicaciones por rol', () => {
  it('muestra Seguridad al administrador y oculta Compras', async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: {
          usuario: () => ({ nombre: 'Ana', apellidos: 'Admin', correo: 'admin@mass.pe', roles: ['ADMIN_ERP'] }),
          tieneRol: (rol: string) => rol === 'ADMIN_ERP',
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Seguridad y usuarios');
    expect(texto).not.toContain('Compras y Abastecimiento');
  });
});
