import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AutorizacionSolicitudes } from './autorizacion-solicitudes';
import { SolicitudPedido } from '../../../../core/models/compras/solicitud-pedido';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { AuthService } from '../../../../core/services/auth';
import { SucursalAutorizadaDto } from '../../../../core/models/seguridad/sucursal-contexto';
import { provideRouter } from '@angular/router';

describe('Revisión de solicitudes', () => {
  let fixture: ComponentFixture<AutorizacionSolicitudes>;
  let component: AutorizacionSolicitudes;
  let respuestas: Map<number, Subject<SolicitudPedido>>;
  let decisiones: number[];
  const roles = signal<string[]>([]);
  const sucursales = signal<SucursalAutorizadaDto[]>([]);

  beforeEach(async () => {
    respuestas = new Map();
    decisiones = [];
    roles.set(['JEFATURA_AREA']);
    sucursales.set([
      {
        sucursalId: 1,
        codigo: 'CEDI-CENTRAL',
        nombre: 'CEDI Central OneMASS',
        tipoSucursal: 'CEDI',
        esPrincipal: true,
        puedeConsultar: true,
        puedeOperar: true,
      },
    ]);
    await TestBed.configureTestingModule({
      imports: [AutorizacionSolicitudes],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: SolicitudPedidoService, useValue: {
          listar: () => of([]),
          obtener: (id: number) => { const respuesta = new Subject<SolicitudPedido>(); respuestas.set(id, respuesta); return respuesta; },
          aprobar: (id: number) => { decisiones.push(id); return of({ id, estado: 'APROBADA' } as SolicitudPedido); },
          rechazar: (id: number) => { decisiones.push(id); return of({ id, estado: 'RECHAZADA' } as SolicitudPedido); },
        } },
        {
          provide: AuthService,
          useValue: {
            tieneRol: (...permitidos: string[]) => permitidos.some(rol => roles().includes(rol)),
            sucursales: () => sucursales(),
            salir: () => of(null),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AutorizacionSolicitudes);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('conserva el detalle de la selección más reciente cuando las respuestas llegan desordenadas', () => {
    component.seleccionar(1);
    component.seleccionar(2);
    respuestas.get(1)!.next({ id: 1 } as SolicitudPedido);
    fixture.detectChanges();
    expect(component.detalle()).toBeNull();
    respuestas.get(2)!.next({ id: 2 } as SolicitudPedido);
    fixture.detectChanges();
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

  it('mantiene visible pero bloquea una solicitud con permiso territorial solo de consulta', () => {
    component.seleccionadaId.set(3);
    component.detalle.set({
      id: 3,
      numero: 'SP-2026-0003',
      sucursalId: 2,
      sucursalCodigo: 'TDA-02',
      sucursalNombre: 'Tienda 2',
      tipoSucursal: 'TIENDA',
      areaSolicitante: 'Mantenimiento',
      centroCostoId: null,
      tipo: 'MATERIAL',
      fechaSolicitud: '2026-11-19',
      observacion: null,
      estado: 'PENDIENTE_AUTORIZACION',
      fechaDecision: null,
      motivoRechazo: null,
      detalles: [],
    });
    sucursales.set([
      {
        sucursalId: 2,
        codigo: 'TDA-02',
        nombre: 'Tienda 2',
        tipoSucursal: 'TIENDA',
        esPrincipal: false,
        puedeConsultar: true,
        puedeOperar: false,
      },
    ]);
    fixture.detectChanges();

    expect(component.detalle()?.id).toBe(3);
    expect(component.soloConsultaTerritorial()).toBe(true);
    expect(component.puedeOperarSolicitud()).toBe(false);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('TDA-02 - Tienda 2');
    expect(texto).toContain('Solo consulta');
    expect((fixture.nativeElement as HTMLElement).querySelector('.decision')).toBeNull();
    component.aprobar();
    component.motivo.set('No cumple los requisitos');
    component.rechazar();
    expect(decisiones).toEqual([]);
    expect(component.error()).toBe('La sucursal seleccionada está disponible solo para consulta.');
  });

  it('permite decidir solo cuando el rol y PuedeOperar corresponden a la sucursal del documento', () => {
    component.detalle.set({
      id: 4,
      numero: 'SP-2026-0004',
      sucursalId: 1,
      sucursalCodigo: 'CEDI-CENTRAL',
      sucursalNombre: 'CEDI Central OneMASS',
      tipoSucursal: 'CEDI',
      areaSolicitante: 'Mantenimiento',
      centroCostoId: null,
      tipo: 'MATERIAL',
      fechaSolicitud: '2026-11-19',
      observacion: null,
      estado: 'PENDIENTE_AUTORIZACION',
      fechaDecision: null,
      motivoRechazo: null,
      detalles: [],
    });
    fixture.detectChanges();
    expect(component.puedeOperarSolicitud()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('.decision')).not.toBeNull();
    sucursales.set([]);
    expect(component.puedeOperarSolicitud()).toBe(false);
    sucursales.set([
      {
        sucursalId: 1,
        codigo: 'CEDI-CENTRAL',
        nombre: 'CEDI Central OneMASS',
        tipoSucursal: 'CEDI',
        esPrincipal: true,
        puedeConsultar: true,
        puedeOperar: true,
      },
    ]);
    roles.set(['ANALISTA_COMPRAS']);
    expect(component.puedeOperarSolicitud()).toBe(false);
  });
});
