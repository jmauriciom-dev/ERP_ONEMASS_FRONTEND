import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AutorizacionSolicitudes } from './autorizacion-solicitudes';
import { SolicitudPedido } from '../../../../core/models/compras/solicitud-pedido';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';

describe('Revisión de solicitudes', () => {
  let component: AutorizacionSolicitudes;
  let respuestas: Map<number, Subject<SolicitudPedido>>;
  let decisiones: number[];

  beforeEach(() => {
    respuestas = new Map();
    decisiones = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: SolicitudPedidoService, useValue: {
          listar: () => of([]),
          obtener: (id: number) => { const respuesta = new Subject<SolicitudPedido>(); respuestas.set(id, respuesta); return respuesta; },
          aprobar: (id: number) => { decisiones.push(id); return of({ id, estado: 'APROBADA' }); },
        } },
      ],
    });
    component = TestBed.runInInjectionContext(() => new AutorizacionSolicitudes());
  });

  it('conserva el detalle de la selección más reciente cuando las respuestas llegan desordenadas', () => {
    component.seleccionar(1);
    component.seleccionar(2);
    respuestas.get(1)!.next({ id: 1 } as SolicitudPedido);
    expect(component.detalle()).toBeNull();
    respuestas.get(2)!.next({ id: 2 } as SolicitudPedido);
    expect(component.detalle()?.id).toBe(2);
  });

  it('espera el detalle y bloquea cambiar de solicitud mientras guarda una decisión', () => {
    component.seleccionar(2);
    component.aprobar();
    expect(decisiones).toEqual([]);
    component.procesando.set(true);
    component.seleccionar(1);
    expect(component.seleccionadaId()).toBe(2);
  });
});
