import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { RecepcionMercaderia } from './recepcion-mercaderia';

describe('RecepcionMercaderia', () => {
  let component: RecepcionMercaderia;
  let fixture: ComponentFixture<RecepcionMercaderia>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecepcionMercaderia],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecepcionMercaderia);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('inicia la entrega propia desde una OC pendiente con los datos del proveedor', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.ordenesPendientes.set([{
      ordenCompraId: 7, numero: 'OC-2026-0002', proveedorId: 3,
      proveedor: 'Proveedor de prueba', rucProveedor: '20100055237',
      sucursalId: 1, estado: 'ENVIADA', fechaEmision: '2026-11-19',
      lineasPendientes: 1, saldoPendiente: 5,
    }]);
    component.iniciarNuevaRecepcion('OC-2026-0002');
    expect(component.vistaBandeja()).toBe(false);
    expect(component.ordenCompra()).toBe('OC-2026-0002');
    expect(component.rucProveedor()).toBe('20100055237');
    expect(component.tipoEntrega()).toBe('PROVEEDOR');
    expect(component.transportista()).toBe('Proveedor de prueba');
    expect(component.rucTransportista()).toBe('20100055237');
    expect(component.conductorNombre()).toBe('');
  });

  it('al elegir un tercero limpia los datos del proveedor sin cambiar la OC', () => {
    component.ordenesPendientes.set([{
      ordenCompraId: 7, numero: 'OC-2026-0002', proveedorId: 3,
      proveedor: 'Proveedor de prueba', rucProveedor: '20100055237',
      sucursalId: 1, estado: 'ENVIADA', fechaEmision: '2026-11-19',
      lineasPendientes: 1, saldoPendiente: 5,
    }]);
    component.seleccionarOrdenPendiente('OC-2026-0002');
    component.seleccionarTipoEntrega('TERCERO');
    expect(component.ordenCompra()).toBe('OC-2026-0002');
    expect(component.rucProveedor()).toBe('20100055237');
    expect(component.transportista()).toBe('');
    expect(component.rucTransportista()).toBe('');
  });
});
