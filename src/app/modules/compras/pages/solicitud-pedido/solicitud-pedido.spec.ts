import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { CatalogoServicioService } from '../../../../core/services/compras/catalogo-servicio.service';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { ProductoCatalogo } from '../../../../core/models/compras/catalogos';
import { SolicitudPedido } from './solicitud-pedido';

describe('Catálogo de solicitud de pedido', () => {
  const productos: ProductoCatalogo[] = [
    { id: 1, sku: 'PROD-031', nombre: 'Leche', tipoCatalogo: 'MATERIAL', unidad: 'UND', pesoKg: 1 },
    { id: 2, sku: 'ACT-001', nombre: 'Vitrina', tipoCatalogo: 'ACTIVO', unidad: 'UND', pesoKg: 20 },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudPedido],
      providers: [
        { provide: CatalogosService, useValue: { productos: () => of(productos) } },
        { provide: CatalogoServicioService, useValue: { listar: () => of([]) } },
        { provide: SolicitudPedidoService, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      ],
    }).overrideComponent(SolicitudPedido, { set: { template: '' } }).compileComponents();
  });

  it('separa materiales y activos e impide agregar un producto del tipo equivocado', () => {
    const fixture = TestBed.createComponent(SolicitudPedido);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;

    expect(pagina.itemsCatalogo().map(x => x.valor)).toEqual(['1']);
    pagina.cambiarTipo('ACTIVO');
    expect(pagina.itemsCatalogo().map(x => x.valor)).toEqual(['2']);

    pagina.itemSel.set('1');
    pagina.cantidad.set(1);
    pagina.agregar();
    expect(pagina.lineas()).toEqual([]);

    pagina.itemSel.set('2');
    pagina.agregar();
    expect(pagina.lineas().map(x => x.productoId)).toEqual([2]);
  });

  it('rechaza cantidades fraccionarias en la solicitud', () => {
    const fixture = TestBed.createComponent(SolicitudPedido);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;
    pagina.itemSel.set('1');
    pagina.cantidad.set(1.5);
    expect(pagina.puedeAgregar()).toBe(false);
    pagina.agregar();
    expect(pagina.lineas()).toEqual([]);
    pagina.cantidad.set(2);
    pagina.agregar();
    expect(pagina.lineas().map(x => x.cantidad)).toEqual([2]);
    pagina.cantidad.set(2);
    const campo = { value: '2.5' } as HTMLInputElement;
    pagina.escribirCantidad({ target: campo } as unknown as Event);
    expect(campo.value).toBe('2');
    expect(pagina.cantidad()).toBe(2);
  });
});
