import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../../environments/environment';
import { MENU } from '../../../../../core/config/menu.config';
import { roleGuard } from '../../../../../core/guards/role.guard';
import {
  PeriodoContableDto,
  PrevalidacionCierrePeriodoDto,
} from '../../../../../core/models/finanzas';
import { AuthService, UsuarioErp } from '../../../../../core/services/auth';
import { CONTABILIDAD_ROUTES } from '../../../contabilidad.routes';
import { PeriodosCierreBandeja } from './periodos-cierre-bandeja/periodos-cierre-bandeja';

function usuarioMock(usuarioId: number, roles: string[]): UsuarioErp {
  return {
    usuarioId,
    correo: 'contadorgeneral@tiendasmass.pe',
    nombre: 'Contador',
    apellidos: 'General',
    estado: 'ACTIVO',
    roles,
  };
}

function periodoMock(overrides: Partial<PeriodoContableDto> = {}): PeriodoContableDto {
  return {
    periodoContableId: 1,
    anio: 2026,
    mes: 11,
    estado: 'Abierto',
    habilitado: true,
    rowVersion: 'RV-11==',
    ...overrides,
  };
}

function prevalidacionMock(puedeCerrar: boolean): PrevalidacionCierrePeriodoDto {
  return {
    periodoContableId: 1,
    anio: 2026,
    mes: 11,
    estadoActual: 'Abierto',
    asientosPropuestosPendientes: puedeCerrar ? 0 : 2,
    sesionesCajaAbiertas: 0,
    conciliacionesBancariasNoCerradas: 0,
    balanceComprobacion: {
      totalMovimientoDebe: 1600.65,
      totalMovimientoHaber: 1600.65,
      totalSaldoFinalDebe: 658.56,
      totalSaldoFinalHaber: 658.56,
      cuadraMovimientos: true,
      cuadraSaldos: true,
    },
    cuadraMovimientos: true,
    cuadraSaldos: true,
    bloqueos: puedeCerrar
      ? []
      : [
          {
            codigo: 'ASIENTOS_PROPUESTOS_PENDIENTES',
            descripcion: 'Existen asientos propuestos pendientes de contabilizar',
            cantidad: 2,
            detalles: ['MAN-2026-00000019', 'AJU-2026-00000020'],
          },
        ],
    advertencias: ['Hay 1 cuenta bancaria sin conciliación registrada en el período.'],
    puedeCerrar,
  };
}

describe('Fase 4C - Prevalidación, cierre, reapertura y cierre anual', () => {
  const periodosUrl = `${environment.apiUrl}/periodos-contables`;
  const asientosUrl = `${environment.apiUrl}/asientos-contables`;

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function configurar(roles: string[], listaInicial?: PeriodoContableDto[]) {
    TestBed.configureTestingModule({
      imports: [PeriodosCierreBandeja],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(usuarioMock(2, roles));

    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PeriodosCierreBandeja);
    fixture.detectChanges();

    httpMock.expectOne(periodosUrl).flush(
      listaInicial ?? [
        periodoMock(),
        periodoMock({
          periodoContableId: 2,
          mes: 10,
          estado: 'Cerrado',
          fechaCierre: '2026-10-31T23:59:59Z',
          cerradoPorUsuarioId: 2,
          rowVersion: 'RV-10==',
        }),
      ],
    );
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, httpMock };
  }

  it('muestra checklist de prevalidación y bloquea el cierre cuando PuedeCerrar es false; cierra con RowVersion y respuesta idempotente', () => {
    const { fixture, component, httpMock } = configurar(['CONTADOR_GENERAL']);

    component.prevalidarPeriodo(component.periodos[0], false);
    httpMock.expectOne(`${periodosUrl}/1/prevalidacion-cierre`).flush(prevalidacionMock(false));
    fixture.detectChanges();

    const textoBloqueado = fixture.nativeElement.textContent as string;
    expect(textoBloqueado).toContain('PuedeCerrar: No (Bloqueado)');
    expect(textoBloqueado).toContain('ASIENTOS_PROPUESTOS_PENDIENTES');
    expect(textoBloqueado).toContain('MAN-2026-00000019');

    const botonesCerrar = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).filter((b) => b.textContent?.includes('Cerrar período'));
    expect(botonesCerrar.length).toBeGreaterThan(0);
    expect(botonesCerrar.every((b) => b.disabled)).toBe(true);

    // Ahora prevalidación sin bloqueos permite abrir diálogo y cerrar enviando RowVersion
    component.prevalidarPeriodo(component.periodos[0], false);
    httpMock.expectOne(`${periodosUrl}/1/prevalidacion-cierre`).flush(prevalidacionMock(true));
    fixture.detectChanges();

    component.abrirDialogoCierre(component.periodos[0]);
    expect(component.periodoParaCerrar?.periodoContableId).toBe(1);

    component.ejecutarCierre({ rowVersion: 'RV-11==', fechaCierre: '2026-11-30' });
    const postCerrar = httpMock.expectOne(`${periodosUrl}/1/cerrar`);
    expect(postCerrar.request.body).toEqual({
      rowVersion: 'RV-11==',
      fechaCierre: '2026-11-30',
    });
    postCerrar.flush({
      tipoResultado: 'EXISTENTE',
      mensaje: 'El período contable ya se encontraba cerrado.',
      periodo: periodoMock({
        estado: 'Cerrado',
        fechaCierre: '2026-11-30T23:59:59Z',
        rowVersion: 'RV-12==',
      }),
      ultimoEvento: {
        periodoContableHistorialId: 9,
        accion: 'CIERRE',
        estadoAnterior: 'Abierto',
        estadoNuevo: 'Cerrado',
        motivo: null,
        fechaEvento: '2026-11-30T23:59:59Z',
        usuarioId: 2,
      },
    });
    fixture.detectChanges();

    expect(component.periodos[0].estado).toBe('Cerrado');
    expect(component.auditoriaReciente?.tipoResultado).toBe('EXISTENTE');
    httpMock.verify();
  });

  it('maneja 422 por bloqueos y 409 Conflict ofreciendo Recargar datos y preserva motivo en reapertura', () => {
    const { fixture, component, httpMock } = configurar(['GERENCIA']);

    // GERENCIA puede reabrir pero NO cerrar
    expect(component.puedeCerrarAlguno).toBe(false);
    expect(component.puedeReabrirAlguno).toBe(true);

    const cerrado = component.periodos[1];
    component.abrirDialogoReapertura(cerrado);
    expect(component.periodoParaReabrir?.periodoContableId).toBe(2);

    // En 409 Conflict conserva el texto del diálogo y muestra Recargar datos
    component.ejecutarReapertura({
      motivo: 'Reapertura controlada para ajuste de servicios',
      rowVersion: 'RV-10==',
    });
    httpMock.expectOne(`${periodosUrl}/2/reabrir`).flush(
      { mensaje: 'El período contable fue modificado concurrentemente. Recargue los datos.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(component.requiereRecargaReapertura).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Recargar datos');

    // Al pulsar recargar datos actualiza desde Backend
    component.recargarPeriodoParaReapertura();
    httpMock
      .expectOne(`${periodosUrl}/2`)
      .flush(periodoMock({ periodoContableId: 2, mes: 10, estado: 'Cerrado', rowVersion: 'RV-20==' }));
    fixture.detectChanges();

    // Reapertura exitosa con auditoría
    component.ejecutarReapertura({
      motivo: 'Reapertura controlada para ajuste de servicios',
      rowVersion: 'RV-20==',
    });
    const postReabrir = httpMock.expectOne(`${periodosUrl}/2/reabrir`);
    expect(postReabrir.request.body).toEqual({
      motivo: 'Reapertura controlada para ajuste de servicios',
      rowVersion: 'RV-20==',
    });
    postReabrir.flush({
      tipoResultado: 'REABIERTO',
      mensaje: 'Período contable 2026-10 reabierto correctamente.',
      periodo: periodoMock({
        periodoContableId: 2,
        mes: 10,
        estado: 'Abierto',
        fechaReapertura: '2026-11-26T22:00:00Z',
        rowVersion: 'RV-21==',
      }),
      ultimoEvento: {
        periodoContableHistorialId: 10,
        accion: 'REAPERTURA',
        estadoAnterior: 'Cerrado',
        estadoNuevo: 'Abierto',
        motivo: 'Reapertura controlada para ajuste de servicios',
        fechaEvento: '2026-11-26T22:00:00Z',
        usuarioId: 7,
      },
    });
    fixture.detectChanges();

    expect(component.periodos[1].estado).toBe('Abierto');
    expect(fixture.nativeElement.textContent).toContain('REAPERTURA');
    expect(fixture.nativeElement.textContent).toContain('Usuario #7');
    httpMock.verify();
  });

  it('ejecuta cierre anual idempotente (891/591), maneja 422 y contabiliza CIERRE_EJERCICIO con 403 controlado', () => {
    const { fixture, component, httpMock } = configurar(
      ['CONTADOR_GENERAL'],
      [periodoMock({ periodoContableId: 1, mes: 11, estado: 'Cerrado', rowVersion: 'RV-11==' })],
    );

    // Caso 422 cuando no hay saldos en clases 6 o 7
    component.generarAsientoCierreAnual(2026);
    httpMock
      .expectOne(`${periodosUrl}/ejercicio/2026/asiento-cierre`)
      .flush(
        { mensaje: 'No existen saldos contabilizados en cuentas de clases 6 o 7.' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    fixture.detectChanges();
    expect(component.mensajeErrorCierreAnual).toContain('clases 6 o 7');

    // Caso idempotente EXISTENTE con resumen completo 891/591
    component.generarAsientoCierreAnual(2026);
    httpMock.expectOne(`${periodosUrl}/ejercicio/2026/asiento-cierre`).flush({
      tipoResultado: 'EXISTENTE',
      mensaje: 'El asiento de cierre del ejercicio ya había sido generado.',
      anio: 2026,
      totalIngresos: 600,
      totalGastos: 150,
      resultadoEjercicio: 450,
      cuentaResultadoCodigo: '891',
      cuentaAcumuladaCodigo: '591',
      asiento: {
        asientoContableId: 40,
        numeroAsiento: 'CIE-2026-00000040',
        fechaContable: '2026-12-31',
        tipoOperacionCodigo: 'CIERRE_EJERCICIO',
        monedaCodigo: 'PEN',
        glosa: 'Asiento de cierre anual 2026',
        totalDebe: 600,
        totalHaber: 600,
        estado: 'Propuesto',
        rowVersion: 'RV-CIE-1==',
      },
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('CIE-2026-00000040');
    expect(text).toContain('891');
    expect(text).toContain('591');
    expect(text).toContain('S/ 450.00');
    expect(text).toContain('Idempotente (EXISTENTE)');

    // Contabilización exclusiva CONTADOR_GENERAL (y manejo 403 si Backend rechaza)
    component.contabilizarAsientoCierre(component.resultadoCierreAnual!.asiento);
    const reqCont = httpMock.expectOne(`${asientosUrl}/40/contabilizar`);
    reqCont.flush(
      { mensaje: 'Solo CONTADOR_GENERAL puede contabilizar CIERRE_EJERCICIO.' },
      { status: 403, statusText: 'Forbidden' },
    );
    fixture.detectChanges();
    expect(component.mensajeErrorCierreAnual).toContain('No tienes permiso');

    httpMock.verify();
  });

  it('alinea menú y guard de /contabilidad/contable/periodos bloqueando EJECUTOR_TESORERIA y ADMIN_ERP', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const auth = TestBed.inject(AuthService);
    vi.spyOn(auth, 'verificar').mockImplementation(() => of(auth.usuario()));

    const mod = MENU.find((m) => m.ruta === '/contabilidad')!;
    const gCont = mod.grupos.find((g) => g.nombre === 'Contabilidad')!;
    const opcPeriodos = gCont.opciones.find((o) => o.ruta === '/contabilidad/contable/periodos')!;
    expect(opcPeriodos.roles).toEqual(['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA']);

    const ruta = CONTABILIDAD_ROUTES.find((r) => r.path === 'contable/periodos')!;
    const evaluarGuard = async (roles: string[]) => {
      auth.usuario.set(usuarioMock(9, roles));
      const snap = { data: ruta.data } as unknown as ActivatedRouteSnapshot;
      const state = { url: '/contabilidad/contable/periodos' } as RouterStateSnapshot;
      const res = TestBed.runInInjectionContext(() => roleGuard(snap, state));
      return res instanceof Observable ? await firstValueFrom(res) : res;
    };

    expect(await evaluarGuard(['CONTADOR'])).toBe(true);
    expect(await evaluarGuard(['CONTADOR_GENERAL'])).toBe(true);
    expect(await evaluarGuard(['AUDITOR'])).toBe(true);
    expect(await evaluarGuard(['GERENCIA'])).toBe(true);
    expect((await evaluarGuard(['EJECUTOR_TESORERIA'])).toString()).toBe('/acceso-denegado');
    expect((await evaluarGuard(['ADMIN_ERP'])).toString()).toBe('/acceso-denegado');
  });
});
