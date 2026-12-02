import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ComprobantesProveedor } from './comprobantes-proveedor';
import { ComprobantesProveedorService } from '../../../../core/services/finanzas/comprobantes-proveedor.service';
import { AuthService } from '../../../../core/services/auth';

describe('ComprobantesProveedor', () => {
  let component: ComprobantesProveedor;
  let fixture: ComponentFixture<ComprobantesProveedor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ComprobantesProveedorService,
          useValue: {
            listar: () => of({ items: [], total: 0 }),
            obtenerPorId: () => of({}),
            validar: () => of({}),
            obtenerValidacion: () => of(null),
            generarCuentaPorPagar: () => of({}),
            obtenerCuentaPorPagar: () => of(null),
          },
        },
        {
          provide: AuthService,
          useValue: {
            tieneRol: () => true,
            usuario: () => ({ usuarioId: 1, roles: ['ANALISTA_CXP'] }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComprobantesProveedor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
