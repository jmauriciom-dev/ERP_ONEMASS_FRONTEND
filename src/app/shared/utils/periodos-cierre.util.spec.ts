import { describe, expect, it } from 'vitest';
import {
  obtenerRolesCierreAnual,
  obtenerRolesPeriodosCierre,
  obtenerRolesPeriodosLectura,
  obtenerRolesPeriodosReapertura,
  ROL_GENERAL_PRUEBAS,
} from '../../core/config/acceso.config';
import {
  PeriodoContableDto,
  PrevalidacionCierrePeriodoDto,
} from '../../core/models/finanzas';
import {
  evaluarPrecondicionesCierreAnual,
  fechaPerteneceAPeriodo,
  filtrarPeriodosContables,
  puedeCerrarPeriodoContable,
  puedeContabilizarAsientoCierreAnual,
  puedeEjecutarCierreAnual,
  puedeReabrirPeriodoContable,
  validarMotivoReapertura,
} from './periodos-cierre.util';

describe('PeriodosCierreUtil y matriz de permisos Fase 4C', () => {
  const periodoAbierto: PeriodoContableDto = {
    periodoContableId: 1,
    anio: 2026,
    mes: 11,
    estado: 'Abierto',
    habilitado: true,
    rowVersion: 'RV-1==',
  };

  const periodoCerrado: PeriodoContableDto = {
    periodoContableId: 2,
    anio: 2026,
    mes: 10,
    estado: 'Cerrado',
    habilitado: true,
    fechaCierre: '2026-10-31T23:59:59Z',
    rowVersion: 'RV-2==',
  };

  const prevalidacionBloqueada: PrevalidacionCierrePeriodoDto = {
    periodoContableId: 1,
    anio: 2026,
    mes: 11,
    estadoActual: 'Abierto',
    asientosPropuestosPendientes: 1,
    sesionesCajaAbiertas: 0,
    conciliacionesBancariasNoCerradas: 0,
    balanceComprobacion: {
      totalMovimientoDebe: 100,
      totalMovimientoHaber: 100,
      totalSaldoFinalDebe: 100,
      totalSaldoFinalHaber: 100,
      cuadraMovimientos: true,
      cuadraSaldos: true,
    },
    cuadraMovimientos: true,
    cuadraSaldos: true,
    bloqueos: [
      {
        codigo: 'ASIENTOS_PROPUESTOS_PENDIENTES',
        descripcion: 'Asientos pendientes',
        cantidad: 1,
        detalles: ['MAN-2026-00000019'],
      },
    ],
    advertencias: [],
    puedeCerrar: false,
  };

  it('aplica la matriz estricta de roles y mantiene ACCESO_GENERAL_PRUEBAS solo en desarrollo/testing', () => {
    expect(obtenerRolesPeriodosLectura(false)).toEqual([
      'CONTADOR',
      'CONTADOR_GENERAL',
      'AUDITOR',
      'GERENCIA',
    ]);
    expect(obtenerRolesPeriodosLectura(false)).not.toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesPeriodosLectura(false)).not.toContain('ADMIN_ERP');
    expect(obtenerRolesPeriodosLectura(false)).not.toContain(ROL_GENERAL_PRUEBAS);
    expect(obtenerRolesPeriodosLectura(true)).toContain(ROL_GENERAL_PRUEBAS);

    expect(obtenerRolesPeriodosCierre(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesCierreAnual(false)).toEqual(['CONTADOR_GENERAL']);
    expect(obtenerRolesPeriodosReapertura(false)).toEqual(['CONTADOR_GENERAL', 'GERENCIA']);
  });

  it('bloquea el cierre cuando PuedeCerrar es false y limita acciones por rol/estado', () => {
    expect(
      puedeCerrarPeriodoContable(periodoAbierto, ['CONTADOR_GENERAL'], prevalidacionBloqueada, false),
    ).toBe(false);

    const prevalidacionOk = { ...prevalidacionBloqueada, puedeCerrar: true, bloqueos: [] };
    expect(
      puedeCerrarPeriodoContable(periodoAbierto, ['CONTADOR_GENERAL'], prevalidacionOk, false),
    ).toBe(true);
    expect(
      puedeCerrarPeriodoContable(periodoAbierto, ['CONTADOR'], prevalidacionOk, false),
    ).toBe(false);

    expect(puedeReabrirPeriodoContable(periodoCerrado, ['GERENCIA'], false)).toBe(true);
    expect(puedeReabrirPeriodoContable(periodoCerrado, ['CONTADOR_GENERAL'], false)).toBe(true);
    expect(puedeReabrirPeriodoContable(periodoCerrado, ['CONTADOR'], false)).toBe(false);
    expect(puedeReabrirPeriodoContable(periodoCerrado, ['AUDITOR'], false)).toBe(false);

    expect(puedeEjecutarCierreAnual(['CONTADOR_GENERAL'], false)).toBe(true);
    expect(puedeEjecutarCierreAnual(['CONTADOR'], false)).toBe(false);
    expect(
      puedeContabilizarAsientoCierreAnual({ estado: 'Propuesto' }, ['CONTADOR_GENERAL'], false),
    ).toBe(true);
    expect(
      puedeContabilizarAsientoCierreAnual({ estado: 'Propuesto' }, ['CONTADOR'], false),
    ).toBe(false);
  });

  it('valida motivo obligatorio (>=10 caracteres), fecha del período, filtros y precondiciones anuales', () => {
    expect(validarMotivoReapertura('corto   ').valido).toBe(false);
    const valOk = validarMotivoReapertura('  Reapertura   por ajuste de provisión  ');
    expect(valOk.valido).toBe(true);
    expect(valOk.motivoNormalizado).toBe('Reapertura por ajuste de provisión');

    expect(fechaPerteneceAPeriodo('2026-11-30', 2026, 11)).toBe(true);
    expect(fechaPerteneceAPeriodo('2026-10-31', 2026, 11)).toBe(false);

    const filtrados = filtrarPeriodosContables([periodoAbierto, periodoCerrado], {
      ejercicio: 2026,
      estado: 'Cerrado',
    });
    expect(filtrados.map((p) => p.periodoContableId)).toEqual([2]);

    expect(evaluarPrecondicionesCierreAnual(2026, [periodoAbierto, periodoCerrado]).todosCerrados).toBe(
      false,
    );
    expect(evaluarPrecondicionesCierreAnual(2026, [periodoCerrado]).todosCerrados).toBe(true);
  });
});
