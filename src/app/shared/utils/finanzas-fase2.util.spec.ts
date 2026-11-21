import { describe, expect, it } from 'vitest';
import {
  estaVencidaCuentaPorCobrar,
  formatearReferenciaCobranza,
  obtenerReferenciaLineaAsiento,
} from './finanzas-fase2.util';

describe('Utilidades Compartidas Fase 2 (Referencia de Asiento, CxC Vencida y Cobranzas)', () => {
  it('1. obtenerReferenciaLineaAsiento: si referencia existe, muestra referencia recortada', () => {
    expect(
      obtenerReferenciaLineaAsiento({
        referencia: '  FACTURA F002-21112456  ',
        descripcion: 'Descripción alterna',
        glosa: 'Glosa alterna',
      }),
    ).toBe('FACTURA F002-21112456');
  });

  it('2. obtenerReferenciaLineaAsiento: si referencia no existe y descripcion sí, muestra descripcion', () => {
    expect(
      obtenerReferenciaLineaAsiento({
        referencia: null,
        descripcion: 'Reconocimiento de venta',
        glosa: 'Glosa alterna',
      }),
    ).toBe('Reconocimiento de venta');
  });

  it('3. obtenerReferenciaLineaAsiento: si referencia y descripcion faltan y glosa existe, muestra glosa', () => {
    expect(
      obtenerReferenciaLineaAsiento({
        referencia: '   ',
        descripcion: '',
        glosa: 'Asiento por cobranza',
      }),
    ).toBe('Asiento por cobranza');
  });

  it('4. obtenerReferenciaLineaAsiento: si todas faltan o están vacías, muestra "—"', () => {
    expect(
      obtenerReferenciaLineaAsiento({
        referencia: null,
        descripcion: undefined,
        glosa: '   ',
      }),
    ).toBe('—');
    expect(obtenerReferenciaLineaAsiento(null)).toBe('—');
  });

  it('5. obtenerReferenciaLineaAsiento: nunca retorna undefined ni null', () => {
    const res = obtenerReferenciaLineaAsiento({});
    expect(res).toBeDefined();
    expect(res).not.toBeNull();
    expect(res).toBe('—');
  });

  it('6. estaVencidaCuentaPorCobrar y formatearReferenciaCobranza cumplen reglas de negocio', () => {
    expect(
      estaVencidaCuentaPorCobrar({
        fechaVencimiento: '2025-01-01',
        saldoPendiente: 0,
        estado: 'Cobrada',
        habilitado: true,
      }),
    ).toBe(false);

    expect(
      estaVencidaCuentaPorCobrar({
        fechaVencimiento: '2025-01-01',
        saldoPendiente: 50,
        estado: 'Pendiente',
        habilitado: true,
      }),
    ).toBe(true);

    expect(formatearReferenciaCobranza(undefined)).toBe('Referencia no disponible');
    expect(formatearReferenciaCobranza(' op-001 ')).toBe('OP-001');
  });
});
