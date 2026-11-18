import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { BandejaSolicitudes } from './bandeja-solicitudes';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { SolicitudPedidoLista } from '../../../../core/models/compras/solicitud-pedido';

describe('Bandeja de solicitudes', () => {
  let component: BandejaSolicitudes;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BandejaSolicitudes],
      providers: [provideRouter([]), { provide: SolicitudPedidoService, useValue: { listar: () => of([]) } }],
    });
    component = TestBed.runInInjectionContext(() => new BandejaSolicitudes());
    component.solicitudes.set(Array.from({ length: 17 }, (_, i): SolicitudPedidoLista => ({
      id: i + 1, numero: 'SP-2026-' + String(i + 1).padStart(4, '0'),
      areaSolicitante: i === 0 ? 'Almacén CEDI' : 'Transporte', tipo: 'MATERIAL',
      fechaSolicitud: '2026-11-18', cantidadItems: 2,
      estado: i === 0 ? 'RECHAZADA' : 'PENDIENTE_AUTORIZACION',
      solicitudCotizacionId: null, ordenCompraId: null,
    })));
  });

  it('pagina los registros y conserva el último registro', () => {
    expect(component.filasPagina().length).toBe(8);
    component.pagina.set(3);
    expect(component.filasPagina().map(s => s.id)).toEqual([17]);
    expect(component.desde()).toBe(17);
    expect(component.hasta()).toBe(17);
  });

  it('reinicia la página al filtrar y limita la página si se actualizan los datos', () => {
    component.pagina.set(3);
    component.filtrar('RECHAZADA');
    expect(component.paginaActual()).toBe(1);
    expect(component.filasPagina().map(s => s.id)).toEqual([1]);
    component.filtrar('TODAS');
    component.pagina.set(3);
    component.solicitudes.update(datos => datos.slice(0, 2));
    expect(component.paginaActual()).toBe(1);
  });

  it('encuentra el código y el área sin depender de mayúsculas o tildes', () => {
    component.buscar('sp-2026-0017');
    expect(component.filas().map(s => s.id)).toEqual([17]);
    component.buscar('almacen');
    expect(component.filas().map(s => s.id)).toEqual([1]);
    expect(component.cantidad('RECHAZADA')).toBe(1);
  });
});
