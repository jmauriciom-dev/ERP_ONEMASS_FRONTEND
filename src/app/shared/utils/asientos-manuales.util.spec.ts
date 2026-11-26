import { describe, expect, it } from 'vitest';
import {
  obtenerRolesAsientosEscritura,
  obtenerRolesAsientosLectura,
  obtenerRolesContabilizarCierreEjercicio,
  ROL_GENERAL_PRUEBAS,
} from '../../core/config/acceso.config';
import {
  AsientoContableConsultaDto,
  CuentaContableDto,
  PeriodoContableDto,
} from '../../core/models/finanzas';
import {
  esPeriodoAbiertoParaFecha,
  formatearFechaPeru,
  puedeContabilizarAsiento,
  puedeEditarAsiento,
  puedeReversarAsiento,
  validarFormularioAsientoManual,
} from './asientos-manuales.util';

describe('AsientosManualesUtil y matriz de permisos Fase 4B', () => {
  const cuentas: CuentaContableDto[] = [
    {
      cuentaContableId: 18,
      codigo: '636',
      nombre: 'Servicios básicos',
      naturalezaCodigo: 'DEUDORA',
      permiteMovimiento: true,
      habilitado: true,
      requiereCentroCosto: true,
      estado: 'ACTIVA',
      rowVersion: 'RV1',
    },
    {
      cuentaContableId: 10,
      codigo: '4212',
      nombre: 'Facturas por pagar emitidas',
      naturalezaCodigo: 'ACREEDORA',
      permiteMovimiento: true,
      habilitado: true,
      requiereCentroCosto: false,
      estado: 'ACTIVA',
      rowVersion: 'RV2',
    },
    {
      cuentaContableId: 99,
      codigo: '63',
      nombre: 'Cuenta título',
      naturalezaCodigo: 'DEUDORA',
      permiteMovimiento: false,
      habilitado: true,
      requiereCentroCosto: false,
      estado: 'ACTIVA',
      rowVersion: 'RV3',
    },
  ];

  const periodos: PeriodoContableDto[] = [
    { periodoContableId: 1, anio: 2026, mes: 11, estado: 'Abierto', rowVersion: 'P1' },
    { periodoContableId: 2, anio: 2026, mes: 10, estado: 'Cerrado', rowVersion: 'P2' },
  ];

  it('restringe lectura y escritura según roles Fase 4B y ACCESO_GENERAL_PRUEBAS solo en dev', () => {
    expect(obtenerRolesAsientosLectura(false)).toEqual([
      'CONTADOR',
      'CONTADOR_GENERAL',
      'AUDITOR',
      'GERENCIA',
    ]);
    expect(obtenerRolesAsientosLectura(false)).not.toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesAsientosLectura(false)).not.toContain('ADMIN_ERP');
    expect(obtenerRolesAsientosLectura(false)).not.toContain(ROL_GENERAL_PRUEBAS);
    expect(obtenerRolesAsientosLectura(true)).toContain(ROL_GENERAL_PRUEBAS);

    expect(obtenerRolesAsientosEscritura(false)).toEqual(['CONTADOR', 'CONTADOR_GENERAL']);
    expect(obtenerRolesContabilizarCierreEjercicio(false)).toEqual(['CONTADOR_GENERAL']);
  });

  it('formatea fechas ISO a dd/MM/yyyy sin desfase de zona horaria', () => {
    expect(formatearFechaPeru('2026-11-26')).toBe('26/11/2026');
    expect(formatearFechaPeru('2026-01-05T23:45:00Z')).toBe('05/01/2026');
  });

  it('evalúa permisos de editar, contabilizar (incluyendo CIERRE_EJERCICIO) y reversar', () => {
    const manualPropuesto: Partial<AsientoContableConsultaDto> = {
      tipoOperacionCodigo: 'ASIENTO_MANUAL',
      estado: 'Propuesto',
    };
    const cierrePropuesto: Partial<AsientoContableConsultaDto> = {
      tipoOperacionCodigo: 'CIERRE_EJERCICIO',
      estado: 'Propuesto',
    };
    const contabilizadoSinReversion: Partial<AsientoContableConsultaDto> = {
      tipoOperacionCodigo: 'ASIENTO_MANUAL',
      estado: 'Contabilizado',
      asientoReversionId: null,
    };
    const contabilizadoYaReversado: Partial<AsientoContableConsultaDto> = {
      tipoOperacionCodigo: 'ASIENTO_MANUAL',
      estado: 'Contabilizado',
      asientoReversionId: 55,
      numeroAsientoReversion: 'REV-2026-00000055',
    };

    expect(puedeEditarAsiento(manualPropuesto, ['CONTADOR'], false)).toBe(true);
    expect(puedeEditarAsiento(manualPropuesto, ['AUDITOR'], false)).toBe(false);
    expect(puedeEditarAsiento(cierrePropuesto, ['CONTADOR_GENERAL'], false)).toBe(false);

    expect(puedeContabilizarAsiento(manualPropuesto, ['CONTADOR'], false)).toBe(true);
    expect(puedeContabilizarAsiento(cierrePropuesto, ['CONTADOR'], false)).toBe(false);
    expect(puedeContabilizarAsiento(cierrePropuesto, ['CONTADOR_GENERAL'], false)).toBe(true);

    expect(puedeReversarAsiento(contabilizadoSinReversion, ['CONTADOR'], false)).toBe(true);
    expect(puedeReversarAsiento(contabilizadoSinReversion, ['GERENCIA'], false)).toBe(false);
    expect(puedeReversarAsiento(contabilizadoYaReversado, ['CONTADOR_GENERAL'], false)).toBe(false);
  });

  it('verifica período abierto para la fecha y todas las validaciones previas del formulario', () => {
    expect(esPeriodoAbiertoParaFecha('2026-11-26', periodos)).toBe(true);
    expect(esPeriodoAbiertoParaFecha('2026-10-15', periodos)).toBe(false);

    const invalido = validarFormularioAsientoManual({
      tipoOperacionCodigo: 'ASIENTO_MANUAL',
      fechaContable: '2026-10-15',
      monedaCodigo: 'USD',
      tipoCambio: 0,
      glosa: 'Prueba con errores',
      cuentas,
      periodos,
      lineas: [
        {
          cuentaContableId: 18,
          centroCostoId: null,
          sucursalId: 1,
          debe: 100,
          haber: 20,
          referencia: '',
        },
      ],
    });

    expect(invalido.valido).toBe(false);
    expect(invalido.errores.some((e) => e.includes('Cerrado'))).toBe(true);
    expect(invalido.errores.some((e) => e.includes('tipo de cambio'))).toBe(true);
    expect(invalido.errores.some((e) => e.includes('al menos 2 líneas'))).toBe(true);
    expect(invalido.errores.some((e) => e.includes('centro de costo obligatorio'))).toBe(true);
    expect(invalido.errores.some((e) => e.includes('no en ambos'))).toBe(true);

    const valido = validarFormularioAsientoManual({
      tipoOperacionCodigo: 'AJUSTE_CONTABLE',
      fechaContable: '2026-11-26',
      monedaCodigo: 'PEN',
      tipoCambio: 1,
      glosa: 'Ajuste de servicios',
      cuentas,
      periodos,
      sucursalId: 1,
      requiereSucursal: true,
      lineas: [
        {
          cuentaContableId: 18,
          centroCostoId: 1,
          sucursalId: 1,
          debe: 250,
          haber: 0,
          referencia: 'REC-01',
        },
        {
          cuentaContableId: 10,
          centroCostoId: null,
          sucursalId: 1,
          debe: 0,
          haber: 250,
          referencia: 'PROV-01',
        },
      ],
    });

    expect(valido.valido).toBe(true);
    expect(valido.errores).toEqual([]);
    expect(valido.totalDebe).toBe(250);
    expect(valido.totalHaber).toBe(250);
    expect(valido.cuadrado).toBe(true);
  });
});
