import { describe, expect, it } from 'vitest';
import {
  evaluarPoliticaContrasena,
  LONGITUD_MAX_CONTRASENA,
  LONGITUD_MIN_CONTRASENA,
  validarConfirmacionContrasena,
} from './politica-contrasena';

describe('Política de contraseñas del ERP', () => {
  it('exige entre 12 y 64 caracteres, mayúscula, minúscula, número, especial y sin espacios extremos', () => {
    expect(LONGITUD_MIN_CONTRASENA).toBe(12);
    expect(LONGITUD_MAX_CONTRASENA).toBe(64);

    expect(evaluarPoliticaContrasena('').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('Corta!1aA').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('A'.repeat(62) + 'a1!').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('sinmayusculas1!').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('SINMINUSCULAS1!').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('SinNumeros!!Ab').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('SinEspecial123').esValida).toBe(false);
    expect(evaluarPoliticaContrasena(' Temporal#2026').esValida).toBe(false);
    expect(evaluarPoliticaContrasena('Temporal#2026 ').esValida).toBe(false);

    const exactaMin = evaluarPoliticaContrasena('Abcd1234!xyz');
    expect(exactaMin.esValida).toBe(true);

    const exactaMax = evaluarPoliticaContrasena('Ab1!' + 'x'.repeat(60));
    expect(exactaMax.esValida).toBe(true);
  });

  it('rechaza contraseñas que contengan UsuarioName, correo completo o parte local del correo', () => {
    const contexto = {
      usuarioName: 'operador.lima',
      correo: 'cajero.sur@tiendasmass.pe',
    };

    expect(evaluarPoliticaContrasena('Temporal#operador.lima26', contexto).esValida).toBe(false);
    expect(
      evaluarPoliticaContrasena('X#CAJERO.SUR@TIENDASMASS.PE!9', contexto).esValida,
    ).toBe(false);
    expect(evaluarPoliticaContrasena('Clave#cajero.sur!2027', contexto).esValida).toBe(false);
    expect(evaluarPoliticaContrasena('SeguroFinal#2027', contexto).esValida).toBe(true);
  });

  it('verifica obligatoriedad y coincidencia exacta de confirmación', () => {
    expect(validarConfirmacionContrasena('SeguroFinal#2027', '')).toContain('obligatoria');
    expect(validarConfirmacionContrasena('SeguroFinal#2027', 'OtroValor#2027')).toContain(
      'no coinciden',
    );
    expect(validarConfirmacionContrasena('SeguroFinal#2027', 'SeguroFinal#2027')).toBeNull();
  });
});
