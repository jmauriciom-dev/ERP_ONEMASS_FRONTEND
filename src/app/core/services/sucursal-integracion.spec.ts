import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Header } from '../../layout/components/header/header';
import { PanelInventario } from '../../modules/inventario/pages/panel-inventario/panel-inventario';
import { CuentasPorPagarLista } from '../../modules/contabilidad/pages/cuentas-por-pagar-lista/cuentas-por-pagar-lista';
import { CuentasPorCobrarLista } from '../../modules/contabilidad/pages/fase2/cuentas-por-cobrar-lista/cuentas-por-cobrar-lista';
import { VentasFase2 } from '../../modules/contabilidad/pages/fase2/ventas/ventas-fase2';
import { CajasOperacion } from '../../modules/contabilidad/pages/fase3/cajas-operacion/cajas-operacion';
import { AsientosBandeja } from '../../modules/contabilidad/pages/fase4/asientos-manuales/asientos-bandeja/asientos-bandeja';
import { EstadoSituacionPanel } from '../../modules/contabilidad/pages/fase4/estados-financieros/components/estado-situacion-panel/estado-situacion-panel';
import { ActivosFijosContablesPage } from '../../modules/contabilidad/pages/fase5/activos-fijos/activos-fijos-contables-page/activos-fijos-contables-page';
import { AlcanceSucursalUsuarioDto } from '../models/seguridad/sucursal-contexto';
import { AuthService } from './auth';
import { SucursalContextService } from './sucursal-context.service';

const ALCANCE_MULTI: AlcanceSucursalUsuarioDto = {
  usuarioId: 50,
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
      nombre: 'Tienda Lima 01',
      tipoSucursal: 'TIENDA',
      esPrincipal: false,
      puedeConsultar: true,
      puedeOperar: true,
    },
  ],
};

describe('Integración Reactiva de Sucursal en Pantallas del ERP', () => {
  let auth: AuthService;
  let sucursalContext: SucursalContextService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    auth = TestBed.inject(AuthService);
    sucursalContext = TestBed.inject(SucursalContextService);
    httpMock = TestBed.inject(HttpTestingController);
    auth.aplicarAlcance(ALCANCE_MULTI);
    auth.usuario.set({
      usuarioId: 50,
      correo: 'contadorgeneral@tiendasmass.pe',
      nombre: 'Contador',
      apellidos: 'General',
      estado: 'ACTIVO',
      roles: ['CONTADOR_GENERAL', 'CONTADOR', 'VENDEDOR_CAJERO', 'ANALISTA_CXC', 'ANALISTA_CXP'],
    });
  });

  afterEach(() => {
    try {
      httpMock.verify();
    } finally {
      sessionStorage.clear();
      TestBed.resetTestingModule();
    }
  });

  it('Header revierte el selector cuando el usuario rechaza perder cambios pendientes', () => {
    const fixture = TestBed.createComponent(Header);
    fixture.detectChanges();

    const desregistrar = sucursalContext.registrarProtectorCambios(() => 'Hay cambios sin guardar');
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    const select = (fixture.nativeElement as HTMLElement).querySelector('select') as HTMLSelectElement;
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(sucursalContext.sucursalActivaId()).toBe(1);
    expect(select.value).toBe('1');

    confirmSpy.mockRestore();
    desregistrar();
  });

  it('VentasFase2 limpia datos previos, cancela solicitud en curso y consulta nueva sucursalId', () => {
    const fixture = TestBed.createComponent(VentasFase2);
    fixture.detectChanges();

    const reqClientes = httpMock.expectOne((r) => r.url.endsWith('/clientes'));
    reqClientes.flush([]);
    const reqProductos = httpMock.expectOne((r) => r.url.endsWith('/catalogos/productos'));
    reqProductos.flush([]);

    const reqVentas1 = httpMock.expectOne((r) => r.url.endsWith('/ventas') && r.params.get('sucursalId') === '1');
    const reqAlm1 = httpMock.expectOne((r) => r.url.endsWith('/almacenes') && r.params.get('sucursalId') === '1');
    reqVentas1.flush([{ ventaId: 101, clienteId: 1, sucursalId: 1, almacenId: 1, serie: 'F001', numero: '1', fechaVenta: '2026-11-27', monedaCodigo: 'PEN', total: 100, estado: 'Registrada' }]);
    reqAlm1.flush([]);
    expect(fixture.componentInstance.ventas.length).toBe(1);

    // Cambia a sucursal 2: limpia antes de esperar respuesta y consulta ?sucursalId=2
    sucursalContext.solicitarCambioSucursal(2);
    expect(fixture.componentInstance.ventas).toEqual([]);

    const reqVentas2 = httpMock.expectOne((r) => r.url.endsWith('/ventas') && r.params.get('sucursalId') === '2');
    const reqAlm2 = httpMock.expectOne((r) => r.url.endsWith('/almacenes') && r.params.get('sucursalId') === '2');
    reqVentas2.flush([{ ventaId: 202, clienteId: 2, sucursalId: 2, almacenId: 2, serie: 'F002', numero: '2', fechaVenta: '2026-11-27', monedaCodigo: 'PEN', total: 250, estado: 'Registrada' }]);
    reqAlm2.flush([]);

    expect(fixture.componentInstance.ventas.length).toBe(1);
    expect(fixture.componentInstance.ventas[0].ventaId).toBe(202);
  });

  it('CxC actualiza ?sucursalId=2 y CxP recarga sin enviar parámetro sucursalId no soportado', () => {
    const fCxc = TestBed.createComponent(CuentasPorCobrarLista);
    const fCxp = TestBed.createComponent(CuentasPorPagarLista);
    fCxc.detectChanges();
    fCxp.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/cuentas-por-cobrar') && r.params.get('sucursalId') === '1').flush([]);
    const reqCxp1 = httpMock.expectOne((r) => r.url.endsWith('/cuentas-por-pagar'));
    expect(reqCxp1.request.params.has('sucursalId')).toBe(false);
    reqCxp1.flush([]);

    sucursalContext.solicitarCambioSucursal(2);

    httpMock.expectOne((r) => r.url.endsWith('/cuentas-por-cobrar') && r.params.get('sucursalId') === '2').flush([]);
    const reqCxp2 = httpMock.expectOne((r) => r.url.endsWith('/cuentas-por-pagar'));
    expect(reqCxp2.request.params.has('sucursalId')).toBe(false);
    reqCxp2.flush([]);
  });

  it('CajasOperacion (POR_SUCURSAL) limpia caja seleccionada y recarga cajas?sucursalId=2', () => {
    const fixture = TestBed.createComponent(CajasOperacion);
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/cajas') && r.params.get('sucursalId') === '1').flush([
      { cajaId: 10, codigo: 'CAJ-01', nombre: 'Caja 1', sucursalId: 1, monedaCodigo: 'PEN', cuentaContableId: 1, estado: 'Activa', toleranciaDiferencia: 5, saldoTeoricoActual: 0, habilitado: true, rowVersion: 'AA==' },
    ]);
    httpMock.expectOne((r) => r.url.endsWith('/catalogos/sucursales')).flush([]);
    expect(fixture.componentInstance.cajas.length).toBe(1);

    sucursalContext.solicitarCambioSucursal(2);
    expect(fixture.componentInstance.cajas).toEqual([]);
    expect(fixture.componentInstance.cajaSeleccionada).toBeNull();

    httpMock.expectOne((r) => r.url.endsWith('/cajas') && r.params.get('sucursalId') === '2').flush([
      { cajaId: 20, codigo: 'CAJ-02', nombre: 'Caja 2', sucursalId: 2, monedaCodigo: 'PEN', cuentaContableId: 1, estado: 'Activa', toleranciaDiferencia: 5, saldoTeoricoActual: 0, habilitado: true, rowVersion: 'AA==' },
    ]);
    httpMock.expectOne((r) => r.url.endsWith('/catalogos/sucursales')).flush([]);
    expect(fixture.componentInstance.cajas[0].cajaId).toBe(20);
  });

  it('AsientosBandeja y EstadoSituacionPanel alternan entre sucursal local (?sucursalId=2) y consolidado global', () => {
    const fAsientos = TestBed.createComponent(AsientosBandeja);
    const fEstado = TestBed.createComponent(EstadoSituacionPanel);
    fAsientos.detectChanges();
    fEstado.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/cuentas-contables')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/periodos-contables')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/centros-costo')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/catalogos/sucursales')).flush([]);

    httpMock.expectOne((r) => r.url.endsWith('/asientos-contables') && r.params.get('sucursalId') === '1').flush({ items: [], totalRegistros: 0, totalPaginas: 1, pagina: 1, tamanoPagina: 20 });
    httpMock.expectOne((r) => r.url.includes('estado-situacion-financiera') && r.params.get('sucursalId') === '1').flush({});

    sucursalContext.solicitarCambioSucursal(2);
    httpMock.expectOne((r) => r.url.endsWith('/asientos-contables') && r.params.get('sucursalId') === '2').flush({ items: [], totalRegistros: 0, totalPaginas: 1, pagina: 1, tamanoPagina: 20 });
    httpMock.expectOne((r) => r.url.includes('estado-situacion-financiera') && r.params.get('sucursalId') === '2').flush({});

    sucursalContext.establecerModoConsolidado(true);
    const reqAsientosGlobal = httpMock.expectOne((r) => r.url.endsWith('/asientos-contables'));
    expect(reqAsientosGlobal.request.params.has('sucursalId')).toBe(false);
    reqAsientosGlobal.flush({ items: [], totalRegistros: 0, totalPaginas: 1, pagina: 1, tamanoPagina: 20 });

    const reqEstadoGlobal = httpMock.expectOne((r) => r.url.includes('estado-situacion-financiera'));
    expect(reqEstadoGlobal.request.params.has('sucursalId')).toBe(false);
    reqEstadoGlobal.flush({});
  });

  it('ActivosFijosContablesPage limpia estado y filtra pendientes enviando ?sucursalId al backend', () => {
    const fixture = TestBed.createComponent(ActivosFijosContablesPage);
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/cuentas-contables')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/centros-costo')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/parametrizaciones')).flush([]);
    const reqPend1 = httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/pendientes-capitalizacion'));
    expect(reqPend1.request.params.get('sucursalId')).toBe('1');
    reqPend1.flush([
      { activoFijoId: 1, codigoPatrimonial: 'AF-1', nombre: 'Equipo Suc 1', sucursalId: 1, claseActivoId: 1, fechaAdquisicion: '2026-01-01', valorAdquisicion: 1000, valorResidual: 0, estado: 'PENDIENTE', rowVersion: 'AA==' },
      { activoFijoId: 2, codigoPatrimonial: 'AF-2', nombre: 'Equipo Suc 2', sucursalId: 2, claseActivoId: 1, fechaAdquisicion: '2026-01-01', valorAdquisicion: 2000, valorResidual: 0, estado: 'PENDIENTE', rowVersion: 'AA==' },
    ]);
    expect(fixture.componentInstance.pendientes.map((p) => p.activoFijoId)).toEqual([1]);
    httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/1/cronograma-depreciacion')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/1/historial-contable')).flush([]);

    sucursalContext.solicitarCambioSucursal(2);
    httpMock.expectOne((r) => r.url.endsWith('/cuentas-contables')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/centros-costo')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/parametrizaciones')).flush([]);
    const reqPend2 = httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/pendientes-capitalizacion'));
    expect(reqPend2.request.params.get('sucursalId')).toBe('2');
    reqPend2.flush([
      { activoFijoId: 1, codigoPatrimonial: 'AF-1', nombre: 'Equipo Suc 1', sucursalId: 1, claseActivoId: 1, fechaAdquisicion: '2026-01-01', valorAdquisicion: 1000, valorResidual: 0, estado: 'PENDIENTE', rowVersion: 'AA==' },
      { activoFijoId: 2, codigoPatrimonial: 'AF-2', nombre: 'Equipo Suc 2', sucursalId: 2, claseActivoId: 1, fechaAdquisicion: '2026-01-01', valorAdquisicion: 2000, valorResidual: 0, estado: 'PENDIENTE', rowVersion: 'AA==' },
    ]);
    expect(fixture.componentInstance.pendientes.map((p) => p.activoFijoId)).toEqual([2]);
    httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/2/cronograma-depreciacion')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/activos-fijos/2/historial-contable')).flush([]);
  });

  it('PanelInventario recarga almacenes de la sucursal y filtra Kardex por almacenId', () => {
    const fixture = TestBed.createComponent(PanelInventario);
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/productos')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/almacenes') && r.params.get('sucursalId') === '1').flush([
      { id: 11, codigo: 'ALM-S1', nombre: 'Almacén Central', sucursalId: 1, tipo: 'SECO', activo: true },
    ]);
    httpMock.expectOne((r) => r.url.endsWith('/inventario/ordenes-pendientes') && r.params.get('almacenId') === '11').flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/inventario/kardex') && r.params.get('almacenId') === '11').flush([]);
    httpMock.match((r) => r.url.endsWith('/activosfijos/pendientes')).forEach((r) => r.flush([]));

    sucursalContext.solicitarCambioSucursal(2);
    httpMock.expectOne((r) => r.url.endsWith('/almacenes') && r.params.get('sucursalId') === '2').flush([
      { id: 22, codigo: 'ALM-S2', nombre: 'Almacén Lima 01', sucursalId: 2, tipo: 'TIENDA', activo: true },
    ]);
    httpMock.expectOne((r) => r.url.endsWith('/inventario/ordenes-pendientes') && r.params.get('almacenId') === '22').flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/inventario/kardex') && r.params.get('almacenId') === '22').flush([
      { id: 90, sku: 'SKU-2', descripcion: 'Producto Suc 2', entrada: 5, costoUnitario: 10, saldoFinalCant: 5 },
    ]);
    httpMock.match((r) => r.url.endsWith('/activosfijos/pendientes')).forEach((r) => r.flush([]));

    expect(fixture.componentInstance.inventarioKardex.length).toBe(1);
    expect(fixture.componentInstance.inventarioKardex[0].sku).toBe('SKU-2');
  });
});
