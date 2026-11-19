import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { API_CONFIG } from '../../../../core/config/api.config';
import { AuthService } from '../../../../core/services/auth';
import { SeguimientoPedidoPage } from './seguimiento-pedido';

describe('Seguimiento por número de solicitud', () => {
  let fixture: ComponentFixture<SeguimientoPedidoPage>;
  let component: SeguimientoPedidoPage;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SeguimientoPedidoPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { salir: () => of(null) } },
      ],
    });
    fixture = TestBed.createComponent(SeguimientoPedidoPage);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });
  afterEach(() => http.verify());

  it('consulta el código completo normalizado y conserva los documentos relacionados', () => {
    component.numero = ' sp-2026-0001 ';
    component.consultar();
    const request = http.expectOne(API_CONFIG.baseUrl + '/solicitudes-area/seguimiento/SP-2026-0001');
    expect(request.request.method).toBe('GET');
    request.flush({
      solicitud: {
        numero: 'SP-2026-0001',
        sucursalId: 7,
        sucursalCodigo: 'CEDI-CENTRAL',
        sucursalNombre: 'CEDI Central OneMASS',
        tipoSucursal: 'CEDI',
        estado: 'CON_ORDEN_COMPRA',
      },
      cotizaciones: [{
        numero: 'SC-2026-0002',
        estado: 'PENDIENTE',
        fechaSolicitud: '2026-11-19',
      }],
      ordenes: [{
        numero: 'OC-2026-0003',
        estado: 'EMITIDA',
        fechaEmision: '2026-11-19',
      }],
    });
    fixture.detectChanges();
    expect(component.datos()?.cotizaciones[0].numero).toBe('SC-2026-0002');
    expect(component.datos()?.ordenes[0].numero).toBe('OC-2026-0003');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'CEDI-CENTRAL - CEDI Central OneMASS',
    );
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('CEDI');
    expect(component.cargando()).toBe(false);
  });

  it('muestra la solicitud histórica sin asignarle la sucursal activa', () => {
    component.datos.set({
      solicitud: {
        numero: 'SP-2024-0001',
        sucursalId: null,
        sucursalCodigo: null,
        sucursalNombre: null,
        tipoSucursal: null,
        areaSolicitante: 'Mantenimiento',
        tipo: 'MATERIAL',
        fechaSolicitud: '2024-01-01',
        estado: 'APROBADA',
        fechaDecision: null,
      },
      cotizaciones: [],
      ordenes: [],
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin sucursal histórica');
  });

  it('muestra la respuesta de un código inexistente sin conservar el resultado anterior', () => {
    component.numero = 'SP-2026-9999';
    component.consultar();
    http.expectOne(API_CONFIG.baseUrl + '/solicitudes-area/seguimiento/SP-2026-9999')
      .flush({ mensaje: 'No se encontró una solicitud con ese número.' }, { status: 404, statusText: 'Not Found' });
    expect(component.datos()).toBeNull();
    expect(component.error()).toBe('La solicitud o la sucursal ya no está disponible.');
    expect(component.cargando()).toBe(false);
  });
});
