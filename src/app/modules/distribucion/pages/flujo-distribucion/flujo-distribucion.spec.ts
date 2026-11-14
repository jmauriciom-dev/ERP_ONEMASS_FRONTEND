import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { DistribucionService } from '../../../../core/services/distribucion/distribucion.service';
import { FlujoDistribucion } from './flujo-distribucion';

describe('Navegación del flujo de distribución', () => {
  const navigate = vi.fn().mockResolvedValue(true);
  const api = {
    listar: vi.fn(() => of([])),
    obtener: vi.fn(() => of({ id: 7, estado: 'REGISTRADO' })),
    hoja: vi.fn(() => of({})),
    crear: vi.fn(() => of({ id: 7, numero: 'PR-2026-0007' })),
    generarHoja: vi.fn(() => of({})),
    confirmarRecoleccion: vi.fn(() => of({})),
    verificarEmpaque: vi.fn(() => of({})),
    emitirGuia: vi.fn(() => of({})),
    registrarLlegada: vi.fn(() => of({})),
  };
  const catalogos = {
    almacenes: () => of([]), productos: () => of([]),
    vehiculos: () => of([]), conductores: () => of([]), rutas: () => of([]),
  };

  beforeEach(async () => {
    navigate.mockClear();
    await TestBed.configureTestingModule({
      imports: [FlujoDistribucion],
      providers: [
        { provide: DistribucionService, useValue: api },
        { provide: CatalogosService, useValue: catalogos },
        { provide: Router, useValue: { navigate } },
        { provide: ActivatedRoute, useValue: {
          snapshot: { routeConfig: { path: 'pedidos/nuevo' } },
          queryParamMap: of(convertToParamMap({})),
        } },
      ],
    }).overrideComponent(FlujoDistribucion, { set: { template: '' } }).compileComponents();
  });

  function componente(): FlujoDistribucion {
    const fixture = TestBed.createComponent(FlujoDistribucion);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('abre la etapa correspondiente al estado de un pedido seleccionado', () => {
    const flujo = componente();
    flujo.pedidos = [{ id: 7, estado: 'EN_PICKING' }] as typeof flujo.pedidos;
    flujo.seleccionar(7);
    expect(navigate).toHaveBeenCalledWith(
      ['/inventarios/distribucion', 'picking', 'hoja'], { queryParams: { id: 7 } },
    );
  });

  it('avanza del registro a validación con el ID creado', () => {
    const flujo = componente();
    flujo.origenId = 1; flujo.destinoId = 2;
    flujo.lineas = [{ productoId: 1, cantidad: 5 }];
    flujo.crear();
    expect(navigate).toHaveBeenCalledWith(
      ['/inventarios/distribucion', 'pedidos', 'validacion'], { queryParams: { id: 7 } },
    );
  });

  it('avanza picking, empaque, guía, transporte y recepción después de cada confirmación', () => {
    const flujo = componente();
    flujo.pedido = { id: 7 } as typeof flujo.pedido;
    flujo.operario = 'Operario de prueba';
    flujo.generarHoja();
    flujo.confirmarRecoleccion();
    flujo.verificarEmpaque();
    flujo.emitirGuia();
    flujo.llegada();
    expect(navigate.mock.calls.map(call => call[0].slice(1).join('/'))).toEqual([
      'picking/hoja', 'picking/packing', 'despacho/guia',
      'despacho/transporte', 'recepcion/tienda',
    ]);
    expect(navigate.mock.calls.every(call => call[1].queryParams.id === 7)).toBe(true);
  });

  it('muestra solo la etapa de picking en su pantalla', async () => {
    TestBed.resetTestingModule();
    api.obtener.mockReturnValue(of({
      id: 7, numero: 'PR-2026-0007', estado: 'EN_PICKING',
      almacenOrigenId: 1, almacenDestinoId: 2,
      almacenDestinoNombre: 'Tienda', almacenOrigenNombre: 'CEDI',
      prioridad: 'NORMAL', fechaPedido: '2026-11-13', observacion: null,
      programacionTransporteId: null, detalles: [],
    }));
    api.hoja.mockReturnValue(of({
      id: 8, pedidoReposicionId: 7, numero: 'PK-2026-0007',
      estado: 'GENERADA', operario: 'Operario', fechaGeneracion: '2026-11-13',
      fechaConfirmacion: null, porcentajeAvance: 0, detalles: [],
    }));
    await TestBed.configureTestingModule({
      imports: [FlujoDistribucion],
      providers: [
        provideRouter([]),
        { provide: DistribucionService, useValue: api },
        { provide: CatalogosService, useValue: catalogos },
        { provide: ActivatedRoute, useValue: {
          snapshot: { routeConfig: { path: 'picking/hoja' } },
          queryParamMap: of(convertToParamMap({ id: 7 })),
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(FlujoDistribucion);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Hoja de picking PK-2026-0007');
    expect(text).not.toContain('Validar stock en CEDI');
    expect(text).not.toContain('Empaque y verificación');
  });
});
