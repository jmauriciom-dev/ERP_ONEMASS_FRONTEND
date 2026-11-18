import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { API_CONFIG } from '../../../../core/config/api.config';
import { SeguimientoPedidoPage } from './seguimiento-pedido';

describe('Seguimiento por número de solicitud', () => {
  let component: SeguimientoPedidoPage;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SeguimientoPedidoPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    component = TestBed.createComponent(SeguimientoPedidoPage).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('consulta el código completo normalizado y conserva los documentos relacionados', () => {
    component.numero = ' sp-2026-0001 ';
    component.consultar();
    const request = http.expectOne(API_CONFIG.baseUrl + '/solicitudes-area/seguimiento/SP-2026-0001');
    expect(request.request.method).toBe('GET');
    request.flush({
      solicitud: { numero: 'SP-2026-0001', estado: 'CON_ORDEN_COMPRA' },
      cotizaciones: [{ numero: 'SC-2026-0002' }],
      ordenes: [{ numero: 'OC-2026-0003' }],
    });
    expect(component.datos()?.cotizaciones[0].numero).toBe('SC-2026-0002');
    expect(component.datos()?.ordenes[0].numero).toBe('OC-2026-0003');
    expect(component.cargando()).toBe(false);
  });

  it('muestra la respuesta de un código inexistente sin conservar el resultado anterior', () => {
    component.numero = 'SP-2026-9999';
    component.consultar();
    http.expectOne(API_CONFIG.baseUrl + '/solicitudes-area/seguimiento/SP-2026-9999')
      .flush({ mensaje: 'No se encontró una solicitud con ese número.' }, { status: 404, statusText: 'Not Found' });
    expect(component.datos()).toBeNull();
    expect(component.error()).toContain('No se encontró');
    expect(component.cargando()).toBe(false);
  });
});
