import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';

import { AuthService } from '../../../../core/services/auth';
import { CatalogoServicioService } from '../../../../core/services/compras/catalogo-servicio.service';
import { Producto } from '../../../inventario/models/producto.model';
import { ProductoService } from '../../../inventario/services/producto.service';
import { MaestroProductos } from './maestro-productos';

describe('Maestro de productos y servicios', () => {
  const material: Producto = {
    id: 1, sku: 'PROD-001', codigoBarras: '', nombre: 'Arroz', tipoCatalogo: 'MATERIAL',
    descripcion: '', categoriaProductoId: 1, unidadMedidaId: 1, pesoKg: 1, volumenM3: 0,
    precioVentaBase: 5, stockMinimo: 0, stockMaximo: 0, puntoReorden: 0, activo: true,
  };
  const activo: Producto = { ...material, id: 2, sku: 'ACT-001', nombre: 'Vitrina', tipoCatalogo: 'ACTIVO' };
  let puedeEditar: boolean;
  let productosApi: {
    listar: ReturnType<typeof vi.fn>;
    categorias: ReturnType<typeof vi.fn>;
    unidades: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    editar: ReturnType<typeof vi.fn>;
  };
  let serviciosApi: {
    listar: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    editar: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    puedeEditar = true;
    productosApi = {
      listar: vi.fn(() => of([material, activo])),
      categorias: vi.fn(() => of([{ id: 1, codigo: 'CAT-001', nombre: 'Alimentos', condicionAlmacenamientoDefault: 'SECO', esPerecedero: false }])),
      unidades: vi.fn(() => of([{ id: 1, codigoSunat: 'NIU', abreviatura: 'UND', nombre: 'Unidad', permiteDecimales: false }])),
      crear: vi.fn(dto => of({ ...dto, id: 3 })),
      editar: vi.fn(),
    };
    serviciosApi = {
      listar: vi.fn(() => of([{ id: 10, codigo: 'SERV-001', nombre: 'Limpieza', activo: true }])),
      crear: vi.fn((codigo: string, nombre: string) => of({ id: 11, codigo, nombre, activo: true })),
      editar: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [MaestroProductos],
      providers: [
        { provide: ProductoService, useValue: productosApi },
        { provide: CatalogoServicioService, useValue: serviciosApi },
        { provide: AuthService, useValue: { tieneRol: () => puedeEditar } },
        { provide: Router, useValue: { url: '/maestros/productos' } },
      ],
    }).overrideComponent(MaestroProductos, { set: { template: '' } }).compileComponents();
  });

  it('separa materiales, activos y servicios en el listado', () => {
    const pagina = TestBed.createComponent(MaestroProductos).componentInstance;
    pagina.ngOnInit();
    expect(pagina.filasProductos().map(p => p.sku)).toEqual(['PROD-001']);
    pagina.cambiarTipo('ACTIVO');
    expect(pagina.filasProductos().map(p => p.sku)).toEqual(['ACT-001']);
    pagina.cambiarTipo('SERVICIO');
    expect(pagina.filasServicios().map(s => s.codigo)).toEqual(['SERV-001']);
  });

  it('registra un activo con categoría y unidad seleccionadas', () => {
    const pagina = TestBed.createComponent(MaestroProductos).componentInstance;
    pagina.ngOnInit();
    pagina.cambiarTipo('ACTIVO');
    pagina.nuevo();
    pagina.formProducto.sku = 'ACT-002';
    pagina.formProducto.nombre = 'Congeladora';
    pagina.formProducto.categoriaProductoId = 1;
    pagina.formProducto.unidadMedidaId = 1;
    pagina.busqueda.set('Arroz');
    pagina.guardar();
    expect(productosApi.crear).toHaveBeenCalledWith(expect.objectContaining({
      sku: 'ACT-002', tipoCatalogo: 'ACTIVO', categoriaProductoId: 1, unidadMedidaId: 1,
    }));
    expect(pagina.productos().some(p => p.sku === 'ACT-002')).toBe(true);
    expect(pagina.filasProductos().some(p => p.sku === 'ACT-002')).toBe(true);
  });

  it('muestra un servicio recién creado en el catálogo', () => {
    const pagina = TestBed.createComponent(MaestroProductos).componentInstance;
    pagina.ngOnInit();
    pagina.cambiarTipo('SERVICIO');
    pagina.nuevo();
    pagina.formServicio = { codigo: 'SERV-002', nombre: 'Mantenimiento', activo: true };
    pagina.busqueda.set('Limpieza');
    pagina.guardar();
    expect(serviciosApi.crear).toHaveBeenCalledWith('SERV-002', 'Mantenimiento');
    expect(pagina.filasServicios().some(s => s.codigo === 'SERV-002')).toBe(true);
  });

  it('impide abrir el formulario cuando la cuenta solo consulta', () => {
    puedeEditar = false;
    const pagina = TestBed.createComponent(MaestroProductos).componentInstance;
    pagina.ngOnInit();
    pagina.nuevo();
    expect(pagina.editorAbierto()).toBe(false);
  });

  it('abre la ruta de Ventas solo en modo consulta', () => {
    (TestBed.inject(Router) as unknown as { url: string }).url = '/ventas/maestros/productos';
    const pagina = TestBed.createComponent(MaestroProductos).componentInstance;
    pagina.ngOnInit();
    expect(pagina.puedeAdministrar()).toBe(false);
    pagina.nuevo();
    expect(pagina.editorAbierto()).toBe(false);
    pagina.cambiarTipo('SERVICIO');
    expect(pagina.tipo()).toBe('MATERIAL');
  });
});
