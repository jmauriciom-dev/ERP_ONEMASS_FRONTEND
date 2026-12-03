import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { BandejaSolicitudes } from './bandeja-solicitudes';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { SolicitudPedidoLista } from '../../../../core/models/compras/solicitud-pedido';
import { AuthService } from '../../../../core/services/auth';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { SucursalAutorizadaDto } from '../../../../core/models/seguridad/sucursal-contexto';
import { signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

describe('Bandeja de solicitudes', () => {
  let component: BandejaSolicitudes;
  let fixture: ComponentFixture<BandejaSolicitudes>;
  let roles: string[];
  const sucursales = signal<SucursalAutorizadaDto[]>([]);
  const usuario = signal({ usuarioId: 42 });

  beforeEach(async () => {
    roles = ['SOLICITANTE_AREA'];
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
      imports: [BandejaSolicitudes],
      providers: [
        provideRouter([]),
        { provide: SolicitudPedidoService, useValue: { listar: () => of([]) } },
        {
          provide: AuthService,
          useValue: {
            tieneRol: (...permitidos: string[]) => permitidos.some(rol => roles.includes(rol)),
            sucursales: () => sucursales(),
            usuario: () => usuario(),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(BandejaSolicitudes);
    component = fixture.componentInstance;
    fixture.detectChanges();
    component.solicitudes.set(Array.from({ length: 17 }, (_, i): SolicitudPedidoLista => ({
      id: i + 1, numero: 'SP-2026-' + String(i + 1).padStart(4, '0'),
      sucursalId: 1, sucursalCodigo: 'CEDI-CENTRAL',
      sucursalNombre: 'CEDI Central OneMASS', tipoSucursal: 'CEDI',
      areaSolicitante: i === 0 ? 'Almacén CEDI' : 'Transporte', tipo: 'MATERIAL',
      fechaSolicitud: '2026-11-18', cantidadItems: 2,
      estado: i === 0 ? 'RECHAZADA' : 'PENDIENTE_AUTORIZACION',
      solicitudCotizacionId: null, ordenCompraId: null,
      creadoPorUsuarioId: i === 0 ? 42 : 99,
    })));
    fixture.detectChanges();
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

  it('muestra la sucursal y conserva las solicitudes históricas sin sucursal', () => {
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'CEDI-CENTRAL - CEDI Central OneMASS',
    );
    component.solicitudes.update(datos => [
      { ...datos[0], sucursalId: null, sucursalCodigo: null, sucursalNombre: null, tipoSucursal: null },
    ]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin sucursal histórica');
  });

  it('mantiene visible una solicitud de solo consulta y bloquea la corrección sin operación', () => {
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
    component.solicitudes.update(datos => [{ ...datos[0], sucursalId: 2, sucursalCodigo: 'TDA-02' }]);
    fixture.detectChanges();

    expect(component.filas().map(s => s.id)).toContain(1);
    expect(component.puedeCorregirSolicitud(component.filas()[0])).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Solo consulta');
    expect((fixture.nativeElement as HTMLElement).querySelector('.accion')).toBeNull();
  });

  it('permite la corrección cuando coinciden rol funcional y PuedeOperar de la sucursal', () => {
    expect(component.puedeCorregirSolicitud(component.solicitudes()[0])).toBe(true);
    component.solicitudes.update(datos => [{ ...datos[0], creadoPorUsuarioId: 99 }]);
    expect(component.puedeCorregirSolicitud(component.solicitudes()[0])).toBe(false);
    component.solicitudes.update(datos => [{ ...datos[0], creadoPorUsuarioId: 42 }]);
    roles = ['ANALISTA_COMPRAS'];
    expect(component.puedeCorregirSolicitud(component.solicitudes()[0])).toBe(false);
  });

  it('envía sucursalId a SolicitudPedidoService al cambiar de sucursal o activar consolidado', async () => {
    TestBed.resetTestingModule();
    const listarSpy = vi.fn().mockReturnValue(of([]));
    const alcance$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 3,
      esConsolidado: false,
    });

    await TestBed.configureTestingModule({
      imports: [BandejaSolicitudes],
      providers: [
        provideRouter([]),
        { provide: SolicitudPedidoService, useValue: { listar: listarSpy } },
        {
          provide: AuthService,
          useValue: {
            tieneRol: () => true,
            sucursales: () => sucursales(),
            usuario: () => usuario(),
          },
        },
        {
          provide: SucursalContextService,
          useValue: {
            sucursalActivaId: () => alcance$.value.sucursalId,
            sucursalConsultaEfectivaId: () => alcance$.value.sucursalId,
            alcanceConsulta$: () => alcance$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    const f = TestBed.createComponent(BandejaSolicitudes);
    f.detectChanges();
    expect(listarSpy).toHaveBeenCalledWith(undefined, 3);

    alcance$.next({ sucursalId: 5, esConsolidado: false });
    expect(listarSpy).toHaveBeenCalledWith(undefined, 5);

    alcance$.next({ sucursalId: null, esConsolidado: true });
    expect(listarSpy).toHaveBeenCalledWith(undefined, null);
  });
});
