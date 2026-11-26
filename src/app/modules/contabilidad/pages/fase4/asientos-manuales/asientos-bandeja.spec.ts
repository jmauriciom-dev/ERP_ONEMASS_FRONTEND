import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_CONFIG } from '../../../../../core/config/api.config';
import { MENU } from '../../../../../core/config/menu.config';
import { roleGuard } from '../../../../../core/guards/role.guard';
import { AsientoContableConsultaDto } from '../../../../../core/models/finanzas';
import { AuthService, UsuarioErp } from '../../../../../core/services/auth';
import { environment } from '../../../../../../environments/environment';
import { CONTABILIDAD_ROUTES } from '../../../contabilidad.routes';
import { AsientosBandeja } from './asientos-bandeja/asientos-bandeja';

function usuarioMock(usuarioId: number, roles: string[]): UsuarioErp {
  return {
    usuarioId,
    correo: 'contador@tiendasmass.pe',
    nombre: 'Contador',
    apellidos: 'Prueba',
    estado: 'ACTIVO',
    roles,
  };
}

function asientoMock(overrides: Partial<AsientoContableConsultaDto> = {}): AsientoContableConsultaDto {
  return {
    asientoContableId: 19,
    numeroAsiento: 'MAN-2026-00000019',
    fechaContable: '2026-11-26',
    tipoOperacionCodigo: 'ASIENTO_MANUAL',
    monedaCodigo: 'PEN',
    tipoCambio: 1,
    periodoContableId: 1,
    sucursalId: 1,
    glosa: 'Provisión mensual de energía eléctrica',
    totalDebe: 250,
    totalHaber: 250,
    estado: 'Propuesto',
    creador: 'Contador Principal',
    rowVersion: 'RV-19==',
    detalles: [
      {
        asientoContableDetalleId: 41,
        cuentaContableId: 18,
        codigoCuenta: '636',
        nombreCuenta: 'Servicios básicos',
        naturalezaCodigo: 'DEUDORA',
        centroCostoId: 1,
        codigoCentroCosto: 'CC-01',
        nombreCentroCosto: 'Tienda Centro',
        debe: 250,
        haber: 0,
        referencia: 'REC-01',
      },
      {
        asientoContableDetalleId: 42,
        cuentaContableId: 10,
        codigoCuenta: '4212',
        nombreCuenta: 'Facturas por pagar',
        naturalezaCodigo: 'ACREEDORA',
        centroCostoId: null,
        debe: 0,
        haber: 250,
        referencia: 'PROV-01',
      },
    ],
    ...overrides,
  };
}

describe('Fase 4B - Asientos manuales, ajustes y reversiones', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function configurarModulo(roles: string[]) {
    TestBed.configureTestingModule({
      imports: [AsientosBandeja],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(5, roles));

    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AsientosBandeja);
    fixture.detectChanges();

    // Flush inicial de catálogos + listado
    httpMock.expectOne(`${API_CONFIG.baseUrl}/cuentas-contables`).flush([
      {
        cuentaContableId: 18,
        codigo: '636',
        nombre: 'Servicios básicos',
        naturalezaCodigo: 'DEUDORA',
        permiteMovimiento: true,
        habilitado: true,
        requiereCentroCosto: true,
        estado: 'ACTIVA',
        rowVersion: 'C1',
      },
      {
        cuentaContableId: 10,
        codigo: '4212',
        nombre: 'Facturas por pagar',
        naturalezaCodigo: 'ACREEDORA',
        permiteMovimiento: true,
        habilitado: true,
        requiereCentroCosto: false,
        estado: 'ACTIVA',
        rowVersion: 'C2',
      },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/periodos-contables`).flush([
      { periodoContableId: 1, anio: 2026, mes: 11, estado: 'Abierto', rowVersion: 'P1' },
      { periodoContableId: 2, anio: 2026, mes: 10, estado: 'Cerrado', rowVersion: 'P2' },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/centros-costo`).flush([
      { centroCostoId: 1, codigo: 'CC-01', nombre: 'Tienda Centro' },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush([
      { id: 1, codigo: 'SUC-01', nombre: 'Tienda Centro', tipoSucursal: 'TIENDA', activo: true },
    ]);

    const reqLista = httpMock.expectOne((r) => r.url === `${environment.apiUrl}/asientos-contables`);
    reqLista.flush({
      pagina: 1,
      tamanoPagina: 20,
      totalRegistros: 1,
      totalPaginas: 1,
      totalDebeConsulta: 250,
      totalHaberConsulta: 250,
      items: [asientoMock()],
    });

    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, httpMock };
  }

  it('carga bandeja paginada, muestra asiento y oculta acciones de escritura a AUDITOR', () => {
    const { fixture, component, httpMock } = configurarModulo(['AUDITOR']);
    const texto = fixture.nativeElement.textContent as string;

    expect(component.puedeEscribir).toBe(false);
    expect(texto).toContain('Solo lectura');
    expect(texto).toContain('MAN-2026-00000019');
    expect(texto).toContain('26/11/2026');
    expect(texto).not.toContain('Nuevo asiento manual');

    httpMock.verify();
  });

  it('crea asiento manual y preserva cambios en 409 Conflict ofreciendo Recargar datos', () => {
    const { fixture, component, httpMock } = configurarModulo(['CONTADOR']);

    component.abrirEditar(asientoMock());
    httpMock.expectOne(`${environment.apiUrl}/asientos-contables/19`).flush(asientoMock());
    fixture.detectChanges();

    expect(component.mostrarFormulario).toBe(true);
    expect(component.formComponent?.glosa).toBe('Provisión mensual de energía eléctrica');

    // Simula cambio local del usuario antes de recibir 409 Conflict
    component.formComponent!.glosa = 'Glosa editada por el usuario sin perderse';
    component.guardarFormulario({
      esEdicion: true,
      asientoContableId: 19,
      payloadEditar: {
        tipoOperacionCodigo: 'ASIENTO_MANUAL',
        fechaContable: '2026-11-26',
        monedaCodigo: 'PEN',
        tipoCambio: 1,
        sucursalId: 1,
        glosa: 'Glosa editada por el usuario sin perderse',
        rowVersion: 'RV-19==',
        lineas: [
          { cuentaContableId: 18, centroCostoId: 1, sucursalId: 1, debe: 250, haber: 0 },
          { cuentaContableId: 10, centroCostoId: null, sucursalId: 1, debe: 0, haber: 250 },
        ],
      },
    });

    const putReq = httpMock.expectOne(`${environment.apiUrl}/asientos-contables/19/manual`);
    putReq.flush(
      { mensaje: 'El registro fue modificado concurrentemente. Recargue los datos.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(component.requiereRecargaFormulario).toBe(true);
    // El cambio del usuario NO se sobrescribió automáticamente
    expect(component.formComponent?.glosa).toBe('Glosa editada por el usuario sin perderse');
    expect(fixture.nativeElement.textContent).toContain('Recargar datos');

    // Al pulsar recargar datos, trae la versión fresca del servidor
    component.recargarFormularioDesdeServidor(19);
    httpMock
      .expectOne(`${environment.apiUrl}/asientos-contables/19`)
      .flush(asientoMock({ glosa: 'Versión servidor actualizada', rowVersion: 'RV-20==' }));
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/asientos-contables`)
      .flush({
        pagina: 1,
        tamanoPagina: 20,
        totalRegistros: 1,
        totalPaginas: 1,
        totalDebeConsulta: 250,
        totalHaberConsulta: 250,
        items: [asientoMock({ rowVersion: 'RV-20==' })],
      });
    fixture.detectChanges();

    expect(component.requiereRecargaFormulario).toBe(false);
    expect(component.formComponent?.glosa).toBe('Versión servidor actualizada');

    httpMock.verify();
  });

  it('contabiliza desde el detalle, muestra error de separación de funciones (403) y ejecuta reversión idempotente', () => {
    const { fixture, component, httpMock } = configurarModulo(['CONTADOR']);

    component.contabilizarAsiento(asientoMock());
    const postCont = httpMock.expectOne(`${environment.apiUrl}/asientos-contables/19/contabilizar`);
    postCont.flush(
      {
        mensaje:
          'Separación de funciones: el creador del documento origen no puede contabilizar el asiento.',
      },
      { status: 403, statusText: 'Forbidden' },
    );
    fixture.detectChanges();

    expect(component.mensajeErrorGlobal).toContain('Separación de funciones');

    // Ahora reversa un asiento contabilizado sin reversión previa
    const contabilizado = asientoMock({ estado: 'Contabilizado', rowVersion: 'RV-30==' });
    component.abrirModalReversion(contabilizado);
    expect(component.asientoParaReversar?.asientoContableId).toBe(19);

    component.ejecutarReversion({
      fechaReversion: '2026-11-26',
      periodoReversionId: 1,
      motivo: 'Corrección de centro de costo',
      rowVersion: 'RV-30==',
    });

    const postRev = httpMock.expectOne(`${environment.apiUrl}/asientos-contables/19/reversar`);
    expect(postRev.request.body.rowVersion).toBe('RV-30==');
    postRev.flush({
      tipoResultado: 'CREADO',
      mensaje: 'Asiento de reversión generado correctamente.',
      asientoOriginalId: 19,
      numeroAsientoOriginal: 'MAN-2026-00000019',
      asientoReversion: asientoMock({
        asientoContableId: 20,
        numeroAsiento: 'REV-2026-00000020',
        tipoOperacionCodigo: 'REVERSION_ASIENTO',
        estado: 'Contabilizado',
        asientoReversadoId: 19,
        numeroAsientoReversado: 'MAN-2026-00000019',
      }),
    });

    httpMock
      .expectOne(`${environment.apiUrl}/asientos-contables/19`)
      .flush(
        asientoMock({
          estado: 'Contabilizado',
          asientoReversionId: 20,
          numeroAsientoReversion: 'REV-2026-00000020',
        }),
      );
    httpMock
      .expectOne((r) => r.url === `${environment.apiUrl}/asientos-contables`)
      .flush({
        pagina: 1,
        tamanoPagina: 20,
        totalRegistros: 2,
        totalPaginas: 1,
        totalDebeConsulta: 500,
        totalHaberConsulta: 500,
        items: [],
      });

    fixture.detectChanges();

    expect(component.resultadoReversion?.tipoResultado).toBe('CREADO');
    expect(component.puedeReversarFila(component.asientoSeleccionado!)).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('REV-2026-00000020');

    httpMock.verify();
  });

  it('alinea menú y rutas de contable/asientos excluyendo EJECUTOR_TESORERIA y ADMIN_ERP', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    vi.spyOn(auth, 'verificar').mockImplementation(() => of(auth.usuario()));
    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const gCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;
    const opcAsientos = gCont.opciones.find((o) => o.ruta === '/contabilidad/contable/asientos')!;
    expect(opcAsientos.roles).toEqual(['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA']);

    const ruta = CONTABILIDAD_ROUTES.find((r) => r.path === 'contable/asientos')!;
    const evaluarGuard = async (roles: string[]) => {
      auth.usuario.set(usuarioMock(9, roles));
      const snap = { data: ruta.data } as unknown as ActivatedRouteSnapshot;
      const state = { url: '/contabilidad/contable/asientos' } as RouterStateSnapshot;
      const res = TestBed.runInInjectionContext(() => roleGuard(snap, state));
      return res instanceof Observable ? await firstValueFrom(res) : res;
    };

    expect(await evaluarGuard(['CONTADOR'])).toBe(true);
    expect(await evaluarGuard(['AUDITOR'])).toBe(true);
    expect((await evaluarGuard(['EJECUTOR_TESORERIA'])).toString()).toBe('/acceso-denegado');
    expect((await evaluarGuard(['ADMIN_ERP'])).toString()).toBe('/acceso-denegado');
    expect(await evaluarGuard(['GERENCIA'])).toBe(true);
  });
});
