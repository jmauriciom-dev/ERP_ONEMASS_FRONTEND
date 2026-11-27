import { describe, expect, it } from 'vitest';
import {
  obtenerRolesEstadosFinancierosLectura,
  ROL_GENERAL_PRUEBAS,
} from '../../core/config/acceso.config';
import {
  clasificarResultadoContable,
  deduplicarMovimientosFlujo,
  extraerNombreArchivoContentDisposition,
  normalizarPeriodoConEjercicio,
  tieneRolEstadosFinancieros,
} from './estados-financieros.util';

describe('EstadosFinancierosUtil y permisos Fase 4D', () => {
  it('aplica matriz de roles Fase 4D y restringe ACCESO_GENERAL_PRUEBAS a dev/test', () => {
    expect(obtenerRolesEstadosFinancierosLectura(false)).toEqual([
      'CONTADOR',
      'CONTADOR_GENERAL',
      'AUDITOR',
      'GERENCIA',
    ]);
    expect(obtenerRolesEstadosFinancierosLectura(false)).not.toContain('EJECUTOR_TESORERIA');
    expect(obtenerRolesEstadosFinancierosLectura(false)).not.toContain('ADMIN_ERP');
    expect(obtenerRolesEstadosFinancierosLectura(false)).not.toContain(ROL_GENERAL_PRUEBAS);
    expect(obtenerRolesEstadosFinancierosLectura(true)).toContain(ROL_GENERAL_PRUEBAS);

    expect(tieneRolEstadosFinancieros(['AUDITOR'], false)).toBe(true);
    expect(tieneRolEstadosFinancieros(['EJECUTOR_TESORERIA'], false)).toBe(false);
    expect(tieneRolEstadosFinancieros(['ADMIN_ERP'], false)).toBe(false);
  });

  it('extrae nombre de archivo desde Content-Disposition con filename y filename*', () => {
    expect(
      extraerNombreArchivoContentDisposition(
        'attachment; filename="estado-situacion-financiera-20261126.csv"',
        'fallback.csv',
      ),
    ).toBe('estado-situacion-financiera-20261126.csv');

    expect(
      extraerNombreArchivoContentDisposition(
        "attachment; filename=ignored.csv; filename*=UTF-8''estado-resultados-2026.csv",
        'fallback.csv',
      ),
    ).toBe('estado-resultados-2026.csv');

    expect(extraerNombreArchivoContentDisposition(null, 'flujo-efectivo.csv')).toBe(
      'flujo-efectivo.csv',
    );
  });

  it('diferencia utilidades, pérdidas y equilibrio de forma textual e icónica', () => {
    const util = clasificarResultadoContable(450);
    expect(util.tipo).toBe('UTILIDAD');
    expect(util.etiqueta).toBe('UTILIDAD (+)');

    const perd = clasificarResultadoContable(-120.5);
    expect(perd.tipo).toBe('PERDIDA');
    expect(perd.etiqueta).toBe('PÉRDIDA (-)');

    const eq = clasificarResultadoContable(0);
    expect(eq.tipo).toBe('NEUTRO');
    expect(eq.etiqueta).toBe('EQUILIBRIO (0.00)');
  });

  it('normaliza períodos y deduplica movimientos del flujo de efectivo', () => {
    expect(normalizarPeriodoConEjercicio(2026, '11')).toBe('2026-11');
    expect(normalizarPeriodoConEjercicio(2026, '2026-11')).toBe('2026-11');
    expect(normalizarPeriodoConEjercicio(2026, '')).toBeNull();

    const lista = deduplicarMovimientosFlujo([
      {
        asientoContableId: 5,
        numeroAsiento: 'ING-2026-0005',
        fechaContable: '2026-11-26',
        tipoOperacionCodigo: 'INGRESO_TESORERIA',
        glosa: 'Ingreso caja',
        cuentaContrapartida: '7011',
        entrada: 200,
        salida: 0,
        neto: 200,
      },
      {
        asientoContableId: 5,
        numeroAsiento: 'ING-2026-0005',
        fechaContable: '2026-11-26',
        tipoOperacionCodigo: 'INGRESO_TESORERIA',
        glosa: 'Ingreso caja',
        cuentaContrapartida: '7011',
        entrada: 200,
        salida: 0,
        neto: 200,
      },
    ]);
    expect(lista.length).toBe(1);
  });
});
