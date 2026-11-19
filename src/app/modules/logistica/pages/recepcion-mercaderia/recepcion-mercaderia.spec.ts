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

  it('inicia la recepción desde una OC pendiente y conserva el RUC del proveedor', () => {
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
    expect(component.rucTransportista()).toBe('');
  });
});
