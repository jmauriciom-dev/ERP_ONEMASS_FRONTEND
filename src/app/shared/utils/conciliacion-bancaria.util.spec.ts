import { describe, expect, it } from 'vitest';
import {
  enmascararCuentaConciliacion,
  esMovimientoCompatibleConLinea,
  etiquetaCuentaConciliacion,
  formatearPeriodoConciliacion,
  normalizarReferenciaExtracto,
  TAMANO_MAX_CSV_CONCILIACION_BYTES,
  validarArchivoCsvExtracto,
  validarEstructuraCsvExtracto,
  validarLineaManualExtracto,
} from './conciliacion-bancaria.util';

describe('ConciliacionBancariaUtil', () => {
  it('enmascara cuentas bancarias sin exponer números completos', () => {
    expect(enmascararCuentaConciliacion('****0-44')).toBe('****0-44');
    expect(enmascararCuentaConciliacion('1919876543210')).toBe('****3210');
    expect(enmascararCuentaConciliacion('')).toBe('****0000');
    const etiq = etiquetaCuentaConciliacion('BCP', '191000000044', 'PEN');
    expect(etiq).toBe('BCP · ****0044 (PEN)');
    expect(etiq).not.toContain('191000000044');
  });

  it('valida extensión, archivo vacío y tamaño máximo de 5 MB en CSV', () => {
    expect(validarArchivoCsvExtracto({ name: 'extracto.txt', size: 100 }).valido).toBe(false);
    expect(validarArchivoCsvExtracto({ name: 'extracto.csv', size: 0 }).valido).toBe(false);
    expect(
      validarArchivoCsvExtracto({
        name: 'extracto.csv',
        size: TAMANO_MAX_CSV_CONCILIACION_BYTES + 1,
      }).valido,
    ).toBe(false);
    expect(validarArchivoCsvExtracto({ name: 'extracto.CSV', size: 2048 }).valido).toBe(true);
  });

  it('valida estructura CSV con BOM, punto y coma, fechas peruanas/ISO y un solo monto positivo', () => {
    const csvValido =
      '\uFEFFFecha;Referencia;Descripcion;Cargo;Abono\n' +
      '21/11/2026;OP-BCP-001;"Abono cliente, transferencia";0.00;350.00\n' +
      '2026-11-22;COM-002;Comisión bancaria;15.00;0.00';

    const ok = validarEstructuraCsvExtracto(csvValido, true);
    expect(ok.valido).toBe(true);
    expect(ok.delimitador).toBe(';');
    expect(ok.totalFilas).toBe(2);
    expect(ok.previewFilas[0].fecha).toBe('2026-11-21');
    expect(ok.previewFilas[0].abono).toBe(350);

    const headerMal = validarEstructuraCsvExtracto('Date,Ref,Desc,Debit,Credit\n2026-11-21,A,B,0,10', true);
    expect(headerMal.valido).toBe(false);

    const ambosPositivos = validarEstructuraCsvExtracto(
      'Fecha,Referencia,Descripcion,Cargo,Abono\n2026-11-21,OP-1,Ambos,10.00,20.00',
      true,
    );
    expect(ambosPositivos.valido).toBe(false);
  });

  it('normaliza referencias y valida líneas manuales y compatibilidad de importes', () => {
    expect(normalizarReferenciaExtracto(' op-bcp / 001 ')).toBe('OPBCP001');
    expect(formatearPeriodoConciliacion(2026, 11)).toContain('Noviembre 2026');
    expect(
      validarLineaManualExtracto({
        fecha: '2026-11-21',
        referencia: 'OP-01',
        descripcion: 'Abono',
        cargo: 0,
        abono: 100,
      }),
    ).toBeNull();
    expect(
      validarLineaManualExtracto({
        fecha: '2026-11-21',
        referencia: 'OP-01',
        descripcion: 'Inválido',
        cargo: 0,
        abono: 0,
      }),
    ).not.toBeNull();

    expect(
      esMovimientoCompatibleConLinea({ cargo: 0, abono: 350 }, { cargo: 0, abono: 350 }),
    ).toBe(true);
    expect(
      esMovimientoCompatibleConLinea({ cargo: 0, abono: 350 }, { cargo: 350, abono: 0 }),
    ).toBe(false);
  });
});
