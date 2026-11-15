import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CotizacionService } from '../../../../core/services/compras/cotizacion.service';
import { CuadroComparativo } from './cuadro-comparativo';

describe('Cuadro comparativo de compras', () => {
  it('no presenta como menor una oferta en otra moneda y exige justificar la elección', async () => {
    await TestBed.configureTestingModule({
      imports: [CuadroComparativo],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ id: 8 }) } } },
        { provide: CotizacionService, useValue: {
          listar: () => of([{ id: 8, numero: 'SC-2026-0008', estado: 'COTIZADA', cantidadCotizaciones: 3 }]),
          comparativo: () => of({
            solicitudCotizacionId: 8, numero: 'SC-2026-0008', estado: 'COTIZADA', filas: [],
            columnas: [
              { cotizacionId: 1, proveedorRazonSocial: 'Proveedor PEN', monedaCodigo: 'PEN', total: 100, esMenorPrecio: false },
              { cotizacionId: 2, proveedorRazonSocial: 'Proveedor USD', monedaCodigo: 'USD', total: 50, esMenorPrecio: true },
            ],
          }),
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CuadroComparativo);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.elegir(2);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Los totales no son comparables directamente');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('(menor)');
    expect(componente.puedeSeleccionar()).toBe(false);
    componente.justificacion.set('Se comparó el tipo de cambio y el plazo de entrega.');
    expect(componente.puedeSeleccionar()).toBe(true);
  });
});
