import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AutorizacionSolicitudes } from './pages/autorizacion-solicitudes/autorizacion-solicitudes';
import { ConsolidacionCotizaciones } from './pages/consolidacion-cotizaciones/consolidacion-cotizaciones';
import { OrdenCompra } from './pages/orden-compra/orden-compra';
import { SolicitudPedidoService } from '../../core/services/compras/solicitud-pedido.service';
import { ProveedorService } from '../../core/services/compras/proveedor.service';
import { CotizacionService } from '../../core/services/compras/cotizacion.service';
import { OrdenCompraService } from '../../core/services/compras/orden-compra.service';
import { AuthService } from '../../core/services/auth';

describe('Enlaces entre pantallas de Compras', () => {
  it('abre la solicitud indicada al entrar en autorización', async () => {
    const obtener = vi.fn(() => of({ id: 7, estado: 'PENDIENTE_AUTORIZACION' }));
    await TestBed.configureTestingModule({
      imports: [AutorizacionSolicitudes],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ id: 7 }) } } },
        { provide: SolicitudPedidoService, useValue: {
          listar: () => of([{ id: 7, estado: 'PENDIENTE_AUTORIZACION' }]), obtener,
        } },
      ],
    }).overrideComponent(AutorizacionSolicitudes, { set: { template: '' } }).compileComponents();
    const fixture = TestBed.createComponent(AutorizacionSolicitudes);
    fixture.detectChanges();
    expect(fixture.componentInstance.seleccionadaId()).toBe(7);
    expect(obtener).toHaveBeenCalledWith(7);
  });

  it('preselecciona la solicitud aprobada para consolidar', async () => {
    await TestBed.configureTestingModule({
      imports: [ConsolidacionCotizaciones],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ solicitudId: 7 }) } } },
        { provide: SolicitudPedidoService, useValue: {
          listar: () => of([{ id: 7, estado: 'APROBADA' }]), obtener: () => of({ id: 7, detalles: [] }),
        } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
        { provide: CotizacionService, useValue: { listar: () => of([]) } },
      ],
    }).overrideComponent(ConsolidacionCotizaciones, { set: { template: '' } }).compileComponents();
    const fixture = TestBed.createComponent(ConsolidacionCotizaciones);
    fixture.detectChanges();
    expect(fixture.componentInstance.solSel()).toEqual([7]);
  });

  it('elige una SC aprobada por número y carga su saldo sin pedir el ID manual', async () => {
    const obtenerCotizacion = vi.fn(() => of({
      id: 8, numero: 'SC-2026-0008', solicitudes: ['SP-2026-0011'],
      cotizaciones: [{ id: 3, estado: 'SELECCIONADA', proveedorRazonSocial: 'Proveedor de prueba', monedaCodigo: 'PEN' }],
    }));
    const saldoOrden = vi.fn(() => of({
      id: 8, numero: 'SC-2026-0008', estado: 'ADJUDICADA', tipoCompra: 'MATERIAL',
      lineas: [{ solicitudCotizacionItemId: 6, descripcion: 'Producto de prueba', unidad: 'UND', cantidadTotal: 10, cantidadPendiente: 5 }],
    }));
    await TestBed.configureTestingModule({
      imports: [OrdenCompra],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { tieneRol: () => true } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: OrdenCompraService, useValue: { listar: () => of([]), condiciones: () => of([]) } },
        { provide: CotizacionService, useValue: {
          listar: () => of([{ id: 8, numero: 'SC-2026-0008', estado: 'ADJUDICADA', cantidadCotizaciones: 3 }]),
          obtener: obtenerCotizacion, saldoOrden,
        } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(OrdenCompra);
    fixture.detectChanges();
    const selector = (fixture.nativeElement as HTMLElement).querySelector('select')!;
    expect(selector.textContent).toContain('SC-2026-0008');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('ID de solicitud de cotización');
    fixture.componentInstance.seleccionarCotizacion(8);
    fixture.detectChanges();
    expect(obtenerCotizacion).toHaveBeenCalledWith(8);
    expect(saldoOrden).toHaveBeenCalledWith(8);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Proveedor de prueba');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Producto de prueba');
  });

  it('carga la orden concreta al llegar desde la bandeja', async () => {
    const obtener = vi.fn(() => of({
      ordenCompraId: 12, numero: 'OC-2026-0012', tipoCompra: 'MATERIAL', estado: 'ENVIADA',
      proveedorRazonSocial: 'Proveedor de prueba', proveedorRuc: '20123456789', fechaEmision: '2026-11-18',
      solicitudCotizacionNumero: 'SC-2026-0008', solicitudesPedido: ['SP-2026-0011'],
      monedaCodigo: 'PEN', subtotal: 50, descuentoTotal: 0, impuestoTotal: 9, importeTotal: 59,
      detalles: [],
    }));
    await TestBed.configureTestingModule({
      imports: [OrdenCompra],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { tieneRol: () => true } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ ordenId: 12 }) } } },
        { provide: OrdenCompraService, useValue: {
          listar: () => of([]), condiciones: () => of([]), obtener,
        } },
        { provide: CotizacionService, useValue: { listar: () => of([]) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(OrdenCompra);
    fixture.detectChanges();
    expect(obtener).toHaveBeenCalledWith(12);
    expect(fixture.componentInstance.orden()?.ordenCompraId).toBe(12);
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.textContent).toContain('OC-2026-0012');
    expect(pantalla.textContent).not.toContain('Elegir cotización aprobada');
    expect(pantalla.querySelector('select')).toBeNull();
  });

  it('muestra solo cotizaciones con saldo para crear otra orden parcial', async () => {
    await TestBed.configureTestingModule({
      imports: [OrdenCompra],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { tieneRol: () => true } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: OrdenCompraService, useValue: { condiciones: () => of([]) } },
        { provide: CotizacionService, useValue: {
          listar: () => of([
            { id: 1, numero: 'SC completa', estado: 'CON_ORDEN_COMPRA' },
            { id: 2, numero: 'SC parcial', estado: 'CON_ORDEN_COMPRA' },
          ]),
          saldoOrden: (id: number) => of({ lineas: [{ cantidadPendiente: id === 2 ? 5 : 0 }] }),
        } },
      ],
    }).overrideComponent(OrdenCompra, { set: { template: '' } }).compileComponents();
    const fixture = TestBed.createComponent(OrdenCompra);
    fixture.detectChanges();
    expect(fixture.componentInstance.solicitudesCotizacion().map(s => s.id)).toEqual([2]);
  });
});
