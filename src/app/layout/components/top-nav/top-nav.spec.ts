import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MENU } from '../../../core/config/menu.config';
import { AuthService } from '../../../core/services/auth';
import { TopNav } from './top-nav';

describe('TopNav', () => {
  let component: TopNav;
  let fixture: ComponentFixture<TopNav>;
  let auth: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopNav],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    auth = TestBed.inject(AuthService);
    fixture = TestBed.createComponent(TopNav);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('abre y cierra menús por clic/Escape y restringe ACCESO_GENERAL_PRUEBAS fuera de desarrollo', () => {
    const modCont = MENU.find((m) => m.ruta === '/contabilidad')!;
    const gCont = modCont.grupos.find((g) => g.nombre === 'Contabilidad')!;

    auth.usuario.set({
      usuarioId: 99,
      correo: 'test@tiendasmass.pe',
      nombre: 'Pruebas',
      apellidos: 'Dev',
      estado: 'ACTIVO',
      roles: ['ACCESO_GENERAL_PRUEBAS'],
    });
    expect(component.opcionesVisibles(gCont.opciones, true).length).toBeGreaterThan(0);
    expect(component.opcionesVisibles(gCont.opciones, false)).toEqual([]);

    component.toggleGrupo('Contabilidad', new MouseEvent('click'));
    expect(component.grupoAbierto()).toBe('Contabilidad');
    component.onEscapeKey();
    expect(component.grupoAbierto()).toBeNull();
  });
});
