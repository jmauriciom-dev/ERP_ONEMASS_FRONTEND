import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { MATRIZ_ALCANCE_PANTALLAS } from '../../../core/config/alcance-pantallas.config';
import { AlcanceSucursalUsuarioDto } from '../../../core/models/seguridad/sucursal-contexto';
import { AuthService } from '../../../core/services/auth';
import { SucursalContextService } from '../../../core/services/sucursal-context.service';
import { BarraContextoSucursal } from './barra-contexto-sucursal';

const ALCANCE_GLOBAL: AlcanceSucursalUsuarioDto = {
  usuarioId: 1,
  alcanceGlobalConsulta: true,
  alcanceGlobalOperacion: true,
  puedeCambiarSucursal: true,
  sucursalPrincipalId: 1,
  sucursales: [
    {
      sucursalId: 1,
      codigo: 'CEDI-CENTRAL',
      nombre: 'CEDI Central',
      tipoSucursal: 'CEDI',
      esPrincipal: true,
      puedeConsultar: true,
      puedeOperar: true,
    },
    {
      sucursalId: 2,
      codigo: 'TDA-LIMA-01',
      nombre: 'Tienda Lima Centro',
      tipoSucursal: 'TIENDA',
      esPrincipal: false,
      puedeConsultar: true,
      puedeOperar: true,
    },
  ],
};

describe('BarraContextoSucursal', () => {
  let fixture: ComponentFixture<BarraContextoSucursal>;
  let auth: AuthService;
  let sucursalContext: SucursalContextService;
  let eventsSubject: Subject<unknown>;

  beforeEach(async () => {
    eventsSubject = new Subject<unknown>();

    await TestBed.configureTestingModule({
      imports: [BarraContextoSucursal],
      providers: [
        provideRouter([]),
        {
          provide: Router,
          useValue: {
            url: '/contabilidad/contable/asientos',
            events: eventsSubject.asObservable(),
          },
        },
      ],
    }).compileComponents();

    auth = TestBed.inject(AuthService);
    sucursalContext = TestBed.inject(SucursalContextService);
    fixture = TestBed.createComponent(BarraContextoSucursal);
  });

  afterEach(() => {
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  it('muestra botones Sucursal activa / Todas las sucursales únicamente para alcance global en LOCAL_O_CONSOLIDADA', () => {
    auth.aplicarAlcance(ALCANCE_GLOBAL);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('CEDI-CENTRAL · CEDI Central');
    expect(el.textContent).toContain('Todas las sucursales');

    const botones = Array.from(el.querySelectorAll('.barra-sucursal__btn')) as HTMLButtonElement[];
    expect(botones.length).toBe(2);
    botones[1].click();
    fixture.detectChanges();
    expect(sucursalContext.modoConsolidado()).toBe(true);
  });

  it('oculta Todas las sucursales para usuarios sin alcance global', () => {
    auth.aplicarAlcance({
      ...ALCANCE_GLOBAL,
      alcanceGlobalConsulta: false,
      alcanceGlobalOperacion: false,
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('Todas las sucursales');
    expect(el.textContent).toContain('Alcance: Sucursal activa');
  });

  it('muestra etiqueta Información corporativa en rutas CORPORATIVA y alerta territorial si ocurre 403', () => {
    auth.aplicarAlcance(ALCANCE_GLOBAL);
    eventsSubject.next(new NavigationEnd(1, '/contabilidad/contable/plan-cuentas', '/contabilidad/contable/plan-cuentas'));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Información corporativa');

    sucursalContext.notificarErrorTerritorial('Alcance territorial insuficiente para sucursal #9');
    fixture.detectChanges();
    expect(el.querySelector('.barra-sucursal__alerta')?.textContent).toContain('sucursal #9');
  });

  it('ninguna pantalla expone notas técnicas internas (Backend, ?sucursalId, GET /api o pendiente)', () => {
    for (const pantalla of MATRIZ_ALCANCE_PANTALLAS) {
      const nota = pantalla.notaAlcance ?? '';
      expect(nota).not.toMatch(/backend|\?sucursalid|sucursalid|get\s+\/api|pendiente/i);
    }
  });

  it('limpia errorTerritorial previo al navegar entre pantallas y avisa si el usuario no tiene sucursal vigente', () => {
    auth.aplicarAlcance({
      usuarioId: 25,
      alcanceGlobalConsulta: false,
      alcanceGlobalOperacion: false,
      puedeCambiarSucursal: false,
      sucursalPrincipalId: null,
      sucursales: [],
    });
    sucursalContext.notificarErrorTerritorial('Error residual de pantalla anterior');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.barra-sucursal__alerta')?.textContent).toContain('residual');

    eventsSubject.next(new NavigationEnd(2, '/contabilidad/caja/cajas', '/contabilidad/caja/cajas'));
    fixture.detectChanges();

    expect(sucursalContext.errorTerritorial()).toBeNull();
    expect(el.querySelector('.barra-sucursal__alerta')).toBeNull();
    expect(el.textContent).toContain('Tu cuenta aún no tiene una sucursal vigente asignada');
  });
});
