import { describe, expect, it } from 'vitest';
import { obtenerClaseBadgeEstado } from './estado-estilo';

describe('obtenerClaseBadgeEstado', () => {
  it('asigna alto contraste a Ejecutada y EnEjecucion con texto oscuro', () => {
    const res = obtenerClaseBadgeEstado('Ejecutada');
    expect(res).toContain('bg-info');
    expect(res).toContain('text-dark');

    const res2 = obtenerClaseBadgeEstado('EnEjecucion');
    expect(res2).toContain('bg-info');
    expect(res2).toContain('text-dark');
  });

  it('asigna alto contraste a estados pendientes y de advertencia con texto oscuro', () => {
    const pendientes = ['Pendiente', 'PendienteAprobacion', 'EnAutorizacion', 'Observada', 'Propuesto'];
    for (const est of pendientes) {
      const res = obtenerClaseBadgeEstado(est);
      expect(res).toContain('bg-warning');
      expect(res).toContain('text-dark');
    }
  });

  it('asigna clases con alto contraste a estados exitosos con texto blanco', () => {
    const exitosos = ['Autorizada', 'Aprobada', 'Confirmada', 'Pagada', 'Contabilizado'];
    for (const est of exitosos) {
      const res = obtenerClaseBadgeEstado(est);
      expect(res).toContain('bg-success');
      expect(res).toContain('text-white');
    }
  });

  it('asigna clase roja con texto blanco a estados de rechazo, anulación o bloqueo', () => {
    expect(obtenerClaseBadgeEstado('Rechazada')).toContain('bg-danger');
    expect(obtenerClaseBadgeEstado('Rechazada')).toContain('text-white');
    expect(obtenerClaseBadgeEstado('Anulado')).toContain('bg-danger');
    expect(obtenerClaseBadgeEstado('Anulado')).toContain('text-white');
    expect(obtenerClaseBadgeEstado('Cualquiera', true)).toContain('bg-danger text-white');
  });

  it('maneja estados no reconocidos o vacíos con fallback seguro', () => {
    expect(obtenerClaseBadgeEstado(null)).toBe('bg-secondary text-white');
    expect(obtenerClaseBadgeEstado(undefined)).toBe('bg-secondary text-white');
    expect(obtenerClaseBadgeEstado('Desconocido')).toBe('bg-secondary text-white');
  });
});
