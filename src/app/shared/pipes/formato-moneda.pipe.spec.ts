import { describe, expect, it } from 'vitest';
import { formatearMoneda, FormatoMonedaPipe } from './formato-moneda.pipe';

describe('FormatoMonedaPipe y formatearMoneda', () => {
  const pipe = new FormatoMonedaPipe();

  it('formatea 59 a "S/ 59.00"', () => {
    expect(formatearMoneda(59)).toBe('S/ 59.00');
    expect(pipe.transform(59)).toBe('S/ 59.00');
  });

  it('formatea 0 a "S/ 0.00"', () => {
    expect(formatearMoneda(0)).toBe('S/ 0.00');
    expect(pipe.transform(0)).toBe('S/ 0.00');
  });

  it('formatea 9.09 a "S/ 9.09"', () => {
    expect(formatearMoneda(9.09)).toBe('S/ 9.09');
    expect(pipe.transform(9.09)).toBe('S/ 9.09');
  });

  it('conserva el signo negativo para números menores a cero', () => {
    expect(formatearMoneda(-59)).toBe('-S/ 59.00');
    expect(pipe.transform(-59)).toBe('-S/ 59.00');
    expect(formatearMoneda(-0.5)).toBe('-S/ 0.50');
  });

  it('retorna "—" cuando el valor es null, undefined o cadena no numérica', () => {
    expect(formatearMoneda(null)).toBe('—');
    expect(formatearMoneda(undefined)).toBe('—');
    expect(formatearMoneda('')).toBe('—');
    expect(formatearMoneda('abc')).toBe('—');
    expect(pipe.transform(null)).toBe('—');
    expect(pipe.transform(undefined)).toBe('—');
  });

  it('soporta otra moneda como USD sin pegar los caracteres', () => {
    expect(formatearMoneda(59, 'USD')).toBe('USD 59.00');
    expect(formatearMoneda(59, 'PEN')).toBe('S/ 59.00');
    expect(formatearMoneda(59, 'EUR')).toBe('EUR 59.00');
    expect(pipe.transform(59, 'USD')).toBe('USD 59.00');
  });

  it('nunca retorna formatos pegados como "PEN59.00"', () => {
    const res = formatearMoneda(59, 'PEN');
    expect(res).not.toContain('PEN59');
    expect(res).not.toContain('S/59');
    expect(res).toBe('S/ 59.00');
  });
});
