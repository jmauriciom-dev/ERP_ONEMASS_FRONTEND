import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { BandejaOrdenes } from './bandeja-ordenes';

describe('Bandeja de órdenes de compra', () => {
  it('lista la orden y abre su detalle sin mostrar el formulario de cotización', async () => {
    await TestBed.configureTestingModule({
      imports: [BandejaOrdenes],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { tieneRol: () => true } },
        { provide: OrdenCompraService, useValue: { listar: () => of([{
          ordenCompraId: 6, numero: 'OC-2026-0001', proveedorRazonSocial: 'Proveedor A',
          monedaCodigo: 'PEN', fechaEmision: '2026-11-18', importeTotal: 59,
          estado: 'ENVIADA', tipoCompra: 'MATERIAL',
        }]) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(BandejaOrdenes);
    fixture.detectChanges();
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).toContain('OC-2026-0001');
    expect(pantalla.textContent).not.toContain('Elegir cotización aprobada');
    expect(pantalla.querySelector('a[href="/compras/ordenes/detalle?ordenId=6"]')).toBeTruthy();
  });
});
