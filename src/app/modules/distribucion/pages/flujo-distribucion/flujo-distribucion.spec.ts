import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { PedidoReposicionLista } from '../../../../core/models/distribucion/distribucion';
import { DistribucionService } from '../../../../core/services/distribucion/distribucion.service';
import { FlujoDistribucion } from './flujo-distribucion';
import { AuthService } from '../../../../core/services/auth';

describe('Navegación del flujo de distribución', () => {
  const navigate = vi.fn().mockResolvedValue(true);
  let rolesActivos: string[];
  const api = {
    listar: vi.fn(() => of([] as PedidoReposicionLista[])),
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
    rolesActivos = ['ACCESO_GENERAL_PRUEBAS'];
    await TestBed.configureTestingModule({
      imports: [FlujoDistribucion],
      providers: [
        { provide: DistribucionService, useValue: api },
        { provide: CatalogosService, useValue: catalogos },
        { provide: AuthService, useValue: { tieneRol: (...roles: string[]) => roles.some(rol => rolesActivos.includes(rol)) } },
        { provide: Router, useValue: { navigate } },
        { provide: ActivatedRoute, useValue: {
          snapshot: { routeConfig: { path: '' } },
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

  it('habilita las acciones de cada etapa solo al rol operativo correspondiente', () => {
    const flujo = componente();
    const roles = ['OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'];
    for (const rol of roles) {
      rolesActivos = [rol];
      for (const accion of roles) expect(flujo.puede(accion)).toBe(rol === accion);
    }
    rolesActivos = ['ACCESO_GENERAL_PRUEBAS'];
    expect(roles.every(rol => flujo.puede(rol))).toBe(true);
  });

  it('abre la etapa correspondiente al estado de un pedido seleccionado', () => {
    const flujo = componente();
    flujo.pedidos = [{ id: 7, estado: 'EN_PICKING' }] as typeof flujo.pedidos;
    flujo.seleccionar(7);
    expect(navigate).toHaveBeenCalledWith(
      ['/inventarios/distribucion', 'picking', 'hoja'], { queryParams: { id: 7 } },
    );
  });

  it('mantiene la etapa elegida en el menú y muestra solo sus pedidos', () => {
    const flujo = componente();
    const ruta = TestBed.inject(ActivatedRoute);
    (ruta.snapshot.routeConfig as { path: string }).path = 'picking/hoja';
    flujo.pedidos = [
      { id: 7, estado: 'EN_PICKING' },
      { id: 8, estado: 'REGISTRADO' },
    ] as typeof flujo.pedidos;
    expect(flujo.tituloEtapa).toBe('Hoja de picking');
    expect(flujo.listaFiltrada.map(p => p.id)).toEqual([7]);
    flujo.seleccionar(7);
    expect(navigate).toHaveBeenCalledWith(
      ['/inventarios/distribucion', 'picking', 'hoja'], { queryParams: { id: 7 } },
    );
  });

  it('muestra en recepción los pedidos pendientes de despacho y en ruta sin habilitar un conteo decimal', () => {
    const flujo = componente();
    const ruta = TestBed.inject(ActivatedRoute);
    (ruta.snapshot.routeConfig as { path: string }).path = 'recepcion/tienda';
    flujo.pedidos = [
      { id: 1, estado: 'POR_DESPACHAR' },
      { id: 2, estado: 'EN_RUTA' },
      { id: 3, estado: 'ENTREGADO' },
      { id: 4, estado: 'EN_PICKING' },
    ] as typeof flujo.pedidos;
    expect(flujo.listaFiltrada.map(p => p.id)).toEqual([1, 2, 3]);
    expect(flujo.estadoRecepcion('POR_DESPACHAR')).toContain('CEDI');
    flujo.guia = { detalles: [{ productoId: 10, cantidad: 2 }] } as typeof flujo.guia;
    flujo.recibido[10] = 1.5;
    expect(flujo.recepcionCompleta).toBe(false);
    flujo.recibido[10] = 2;
    expect(flujo.recepcionCompleta).toBe(true);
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
        { provide: AuthService, useValue: { tieneRol: (...roles: string[]) => roles.includes('ACCESO_GENERAL_PRUEBAS') } },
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

  it('muestra una vista distinta al abrir picking desde el menú sin pedido seleccionado', async () => {
    TestBed.resetTestingModule();
    api.listar.mockReturnValue(of([
      { id: 7, numero: 'PICK-7', estado: 'EN_PICKING', fechaPedido: '', almacenOrigen: 'CEDI', almacenDestino: 'Tienda', prioridad: 'NORMAL', cantidadItems: 1 },
      { id: 8, numero: 'REG-8', estado: 'REGISTRADO', fechaPedido: '', almacenOrigen: 'CEDI', almacenDestino: 'Tienda', prioridad: 'NORMAL', cantidadItems: 1 },
    ]));
    await TestBed.configureTestingModule({
      imports: [FlujoDistribucion],
      providers: [
        provideRouter([]),
        { provide: DistribucionService, useValue: api },
        { provide: CatalogosService, useValue: catalogos },
        { provide: AuthService, useValue: { tieneRol: (...roles: string[]) => roles.includes('ACCESO_GENERAL_PRUEBAS') } },
        { provide: ActivatedRoute, useValue: {
          snapshot: { routeConfig: { path: 'picking/hoja' } },
          queryParamMap: of(convertToParamMap({})),
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(FlujoDistribucion);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Hoja de picking');
    expect(text).toContain('PICK-7');
    expect(text).not.toContain('REG-8');
    expect(text).not.toContain('Pedidos de reposición CEDI → Tiendas');
  });
});
