import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_CONFIG } from '../../../../core/config/api.config';
import { IngresoUbicacion } from './ingreso-ubicacion';

describe('IngresoUbicacion', () => {
  it('ubica todas las líneas de la OI sin enviar campos de ingreso directo', () => {
    TestBed.configureTestingModule({
      imports: [IngresoUbicacion],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(IngresoUbicacion);
    const http = TestBed.inject(HttpTestingController);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne(`${API_CONFIG.baseUrl}/almacenes?soloActivos=true`).flush([
      { id: 4, codigo: 'CEDI-01', nombre: 'CEDI Central', sucursalId: 1, tipo: 'SECO', activo: true },
    ]);
    http.expectOne(`${API_CONFIG.baseUrl}/inventario/ordenes-pendientes?almacenId=4`).flush([{
      ordenIngresoId: 2, numeroOrdenIngreso: 'OI-2026-000002',
      numeroOrdenCompra: 'OC-2026-0002', proveedor: 'ALICORP S.A.A.',
      almacenId: 4, almacen: 'CEDI Central', lineas: [
        { ordenIngresoDetalleId: 10, sku: 'PROD-006', producto: 'Sal', codigoLote: 'L-002', fechaVencimiento: '2027-03-31', cantidadAceptada: 5, condicionAlmacenamiento: 'SECO' },
        { ordenIngresoDetalleId: 11, sku: 'PROD-007', producto: 'Arroz', codigoLote: 'L-003', fechaVencimiento: '2027-03-31', cantidadAceptada: 2, condicionAlmacenamiento: 'SECO' },
      ],
    }]);
    component.seleccionarOrden('2');
    http.expectOne(`${API_CONFIG.baseUrl}/almacenes/4/ubicaciones`).flush([
      { id: 8, zona: 'Rack seco', condicionAmbiente: 'SECO', codigoUbicacion: 'A-01', bloqueadoParaConteo: false, stockFisico: 0 },
    ]);
    component.asignar(10, '8');
    expect(component.puedeUbicar()).toBe(false);
    component.asignar(11, '8');
    component.confirmar();
    const req = http.expectOne(`${API_CONFIG.baseUrl}/almacenes/ubicar-mercaderia`);
    expect(req.request.body).toEqual({
      ordenIngresoId: 2,
      lineas: [
        { ordenIngresoDetalleId: 10, ubicacionAnaquelId: 8 },
        { ordenIngresoDetalleId: 11, ubicacionAnaquelId: 8 },
      ],
    });
    req.flush({ mensaje: 'Ingreso registrado.' });
    http.expectOne(`${API_CONFIG.baseUrl}/almacenes?soloActivos=true`).flush([
      { id: 4, codigo: 'CEDI-01', nombre: 'CEDI Central', sucursalId: 1, tipo: 'SECO', activo: true },
    ]);
    http.expectOne(`${API_CONFIG.baseUrl}/inventario/ordenes-pendientes?almacenId=4`).flush([]);
    expect(component.exito()).toBe('Ingreso registrado.');
    http.verify();
  });
});
