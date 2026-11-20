import { describe, expect, it } from 'vitest';
import { obtenerNombreAutorizador } from './autorizador.util';

describe('obtenerNombreAutorizador', () => {
  it('1. Muestra el nombre del autorizador cuando está disponible', () => {
    const aut = {
      usuarioAutorizadorId: 10,
      usuarioAutorizador: 'Carlos Mendoza',
    };
    expect(obtenerNombreAutorizador(aut)).toBe('Carlos Mendoza');
  });

  it('2. Usa el ID como respaldo ("Usuario #<id>") si falta el nombre', () => {
    const aut1 = {
      usuarioAutorizadorId: 42,
      usuarioAutorizador: null,
    };
    expect(obtenerNombreAutorizador(aut1)).toBe('Usuario #42');

    const aut2 = {
      usuarioAutorizadorId: 7,
      usuarioAutorizador: '',
    };
    expect(obtenerNombreAutorizador(aut2)).toBe('Usuario #7');

    const aut3 = {
      usuarioAutorizadorId: 5,
      usuarioAutorizador: '   ',
    };
    expect(obtenerNombreAutorizador(aut3)).toBe('Usuario #5');
  });

  it('3. Muestra "Autorizador no disponible" cuando faltan tanto el nombre como el ID', () => {
    expect(obtenerNombreAutorizador(null)).toBe('Autorizador no disponible');
    expect(obtenerNombreAutorizador(undefined)).toBe('Autorizador no disponible');
    expect(obtenerNombreAutorizador({})).toBe('Autorizador no disponible');
    expect(
      obtenerNombreAutorizador({
        usuarioAutorizador: null,
        usuarioAutorizadorId: null,
      })
    ).toBe('Autorizador no disponible');
    expect(
      obtenerNombreAutorizador({
        usuarioAutorizador: undefined,
        usuarioAutorizadorId: undefined,
      })
    ).toBe('Autorizador no disponible');
  });

  it('4. Nunca renderiza "undefined", "null", "Usuario #undefined" ni cadena vacía', () => {
    const casos = [
      { usuarioAutorizador: undefined, usuarioAutorizadorId: undefined },
      { usuarioAutorizador: null, usuarioAutorizadorId: undefined },
      { usuarioAutorizador: '', usuarioAutorizadorId: null },
      { usuarioAutorizadorId: 'undefined' as any },
      { usuarioAutorizadorId: 'null' as any },
      { usuarioAutorizador: 'undefined', usuarioAutorizadorId: undefined },
    ];

    for (const c of casos) {
      const res = obtenerNombreAutorizador(c);
      expect(res).not.toBe('Usuario #undefined');
      expect(res).not.toBe('Usuario #null');
      expect(res).not.toBe('undefined');
      expect(res).not.toBe('null');
      expect(res).not.toBe('');
      expect(res).toBe('Autorizador no disponible');
    }
  });
});
