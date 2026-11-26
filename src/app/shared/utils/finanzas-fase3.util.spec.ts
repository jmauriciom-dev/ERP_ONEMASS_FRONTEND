import { describe, expect, it } from 'vitest';
import {
  calcularSubtotalDenominacion,
  calcularTotalDenominaciones,
  enmascararCuentaBancaria,
  etiquetaCuentaBancaria,
  normalizarReferencia,
  requiereCentroCostoCategoria,
} from './finanzas-fase3.util';

describe('Utilidades Fase 3 - Tesorería, Caja y Bancos', () => {
  it('enmascara cuentas bancarias dejando visibles únicamente los últimos 4 dígitos', () => {
    expect(enmascararCuentaBancaria('191-1234567-0-0001')).toBe('****0001');
    expect(enmascararCuentaBancaria('****5030')).toBe('****5030');
    expect(enmascararCuentaBancaria('00110222333444555030')).toBe('****5030');
    expect(enmascararCuentaBancaria('')).toBe('****----');
  });

  it('arma etiqueta de cuenta bancaria sin exponer dígitos completos', () => {
    const etiqueta = etiquetaCuentaBancaria({
      entidadBancariaNombre: 'BCP',
      numeroCuentaEnmascarado: '191-987654-0-0001',
      monedaCodigo: 'PEN',
    });
    expect(etiqueta).toContain('****0001');
    expect(etiqueta).not.toContain('987654');
  });

  it('normaliza referencias bancarias y de caja en mayúsculas sin espacios extra', () => {
    expect(normalizarReferencia('  op-bcp   2026-01 ')).toBe('OP-BCP 2026-01');
  });

  it('detecta exigencia de centro de costo para cuenta 636 o flag requiereCentroCosto', () => {
    expect(
      requiereCentroCostoCategoria({
        categoriaEgresoId: 1,
        codigo: 'SERV',
        nombre: 'Servicios',
        cuentaContableId: 10,
        codigoCuenta: '6361',
        requiereCentroCosto: false,
        esAnticipo: false,
        habilitado: true,
      }),
    ).toBe(true);

    expect(
      requiereCentroCostoCategoria({
        categoriaEgresoId: 2,
        codigo: 'OTR',
        nombre: 'Otros',
        cuentaContableId: 11,
        codigoCuenta: '6591',
        requiereCentroCosto: true,
        esAnticipo: false,
        habilitado: true,
      }),
    ).toBe(true);
  });

  it('calcula vista previa de arqueo por denominaciones correctamente', () => {
    expect(calcularSubtotalDenominacion(100, 3)).toBe(300);
    expect(calcularSubtotalDenominacion(0.5, 5)).toBe(2.5);
    const total = calcularTotalDenominaciones([
      { denominacion: 200, cantidad: 2 },
      { denominacion: 50, cantidad: 1 },
      { denominacion: 0.2, cantidad: 5 },
    ]);
    expect(total).toBe(451);
  });
});
