import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AuthService, UsuarioErp } from '../../core/services/auth';
import { TieneRolDirective } from './tiene-rol.directive';

@Component({
  imports: [TieneRolDirective],
  template: `
    <div id="accion-lectura" *appTieneRol="['AUDITOR', 'ANALISTA_CXP']">
      Ver detalle financiero
    </div>
    <ng-container *appTieneRol="['ANALISTA_CXP', 'AUDITOR']; requiereEscritura: true">
      <button id="accion-escritura">
        Validar y generar CxP
      </button>
    </ng-container>
    <ng-container *appTieneRol="['EJECUTOR_TESORERIA']; requiereEscritura: true">
      <button id="accion-tesoreria">
        Ejecutar orden bancaria
      </button>
    </ng-container>
  `,
})
class TestHostComponent {}

describe('TieneRolDirective - Control Visual por Rol y Separación de Escritura', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let authService: AuthService;

  const crearUsuario = (roles: string[]): UsuarioErp => ({
    usuarioId: 1,
    correo: 'usuario@mass.pe',
    nombre: 'Usuario',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, TieneRolDirective],
      providers: [
        {
          provide: AuthService,
          useValue: {
            usuario: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
  });

  it('6. AUDITOR puede ver elementos de lectura pero se ocultan acciones de escritura', async () => {
    vi.spyOn(authService, 'usuario').mockReturnValue(crearUsuario(['AUDITOR']));

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const elLectura = fixture.debugElement.query(By.css('#accion-lectura'));
    const elEscritura = fixture.debugElement.query(By.css('#accion-escritura'));

    expect(elLectura).toBeTruthy();
    expect(elEscritura).toBeNull();
  });

  it('7. ADMIN_ERP no obtiene visibilidad de botones o acciones financieras', async () => {
    vi.spyOn(authService, 'usuario').mockReturnValue(crearUsuario(['ADMIN_ERP']));

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const elLectura = fixture.debugElement.query(By.css('#accion-lectura'));
    const elEscritura = fixture.debugElement.query(By.css('#accion-escritura'));
    const elTesoreria = fixture.debugElement.query(By.css('#accion-tesoreria'));

    expect(elLectura).toBeNull();
    expect(elEscritura).toBeNull();
    expect(elTesoreria).toBeNull();
  });

  it('Rol operativo autorizado (ANALISTA_CXP) visualiza tanto lectura como su acción de escritura', async () => {
    vi.spyOn(authService, 'usuario').mockReturnValue(crearUsuario(['ANALISTA_CXP']));

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const elLectura = fixture.debugElement.query(By.css('#accion-lectura'));
    const elEscritura = fixture.debugElement.query(By.css('#accion-escritura'));
    const elTesoreria = fixture.debugElement.query(By.css('#accion-tesoreria'));

    expect(elLectura).toBeTruthy();
    expect(elEscritura).toBeTruthy();
    // No tiene rol de tesorería
    expect(elTesoreria).toBeNull();
  });
});
