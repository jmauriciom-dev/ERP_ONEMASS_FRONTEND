import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { RegistroCotizaciones } from './registro-cotizaciones';

describe('Registro de cotizaciones', () => {
  it('solicita precios unitarios por proveedor, usa PEN inicialmente y respeta la moneda de respuestas previas', async () => {
    const proveedores = [1, 2, 3].map(proveedorId => ({ proveedorId, razonSocial: `Proveedor ${proveedorId}`, cotizo: false }));
    const solicitud = {
      id: 3, numero: 'SC-2026-0003', estado: 'ABIERTA',
      items: [{ id: 7, descripcion: 'Aceite 1L', cantidadTotal: 5, unidad: 'UND' }],
      proveedores, cotizaciones: [],
    };
    await TestBed.configureTestingModule({
      imports: [RegistroCotizaciones],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ id: 3 }) } } },
        { provide: CotizacionService, useValue: {
          listar: () => of([{ id: 3, numero: 'SC-2026-0003', estado: 'ABIERTA', cantidadCotizaciones: 0 }]),
          obtener: (id: number) => of(id === 3 ? solicitud : {
            ...solicitud,
            proveedores: [{ ...proveedores[0], cotizo: true }, proveedores[1], proveedores[2]],
            cotizaciones: [{ proveedorId: 1, monedaCodigo: 'USD', estado: 'REGISTRADA' }],
          }),
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(RegistroCotizaciones);
    fixture.detectChanges();
    expect(fixture.componentInstance.monedaSolicitud()).toBe('PEN');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cantidad solicitada para todos');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tbody input[type="number"]').length).toBe(3);
    fixture.componentInstance.cargar(4);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.monedaSolicitud()).toBe('USD');
    expect(fixture.componentInstance.respuestasRegistradas()).toBe(1);
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('select')].some(select => select.disabled)).toBe(true);
  });
});
