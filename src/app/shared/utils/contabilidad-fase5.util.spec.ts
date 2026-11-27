import { describe, expect, it } from 'vitest';
import {
  CATALOGO_09_MOTIVOS_NC,
  CATALOGO_10_MOTIVOS_ND,
  LIBROS_ELECTRONICOS_CATALOGO,
  badgeEstadoFase5,
  badgeEstadoLibroElectronico,
  extraerNombreArchivoFase5,
  transicionesPermitidasLibroElectronico,
  validarAplicacionImporteSaldo,
  validarNotaCreditoDebitoPrevia,
} from './contabilidad-fase5.util';

describe('Utilidades Fase 5 (Activos, Notas, IGV, Detracciones, PLE/SIRE)', () => {
  it('incluye catálogos SUNAT 09/10 y los 6 códigos PLE/SIRE obligatorios', () => {
    expect(CATALOGO_09_MOTIVOS_NC.length).toBe(10);
    expect(CATALOGO_10_MOTIVOS_ND.length).toBe(3);
    expect(LIBROS_ELECTRONICOS_CATALOGO.map((l) => l.codigo)).toEqual([
      '050100',
      '060100',
      '080100',
      '140100',
      '080400',
      '140400',
    ]);
  });

  it('valida nota total/parcial, importe > 0, NC <= saldo y tipo de cambio distinto de PEN', () => {
    expect(
      validarNotaCreditoDebitoPrevia({
        tipoNota: 'NOTA_CREDITO',
        comprobanteOrigenId: 1,
        serie: 'FC01',
        numero: '00001',
        codigoMotivoSunat: '04',
        motivoSustento: 'Descuento acordado',
        monedaCodigo: 'PEN',
        tipoCambio: null,
        importeTotal: 150,
        saldoDisponibleOrigen: 100,
      }),
    ).toContain('no puede superar el saldo');

    expect(
      validarNotaCreditoDebitoPrevia({
        tipoNota: 'NOTA_DEBITO',
        comprobanteOrigenId: 1,
        serie: 'FD01',
        numero: '00002',
        codigoMotivoSunat: '01',
        motivoSustento: 'Intereses por mora',
        monedaCodigo: 'USD',
        tipoCambio: 0,
        importeTotal: 50,
      }),
    ).toContain('tipo de cambio');

    expect(
      validarNotaCreditoDebitoPrevia({
        tipoNota: 'NOTA_CREDITO',
        comprobanteOrigenId: 1,
        serie: 'FC01',
        numero: '00003',
        codigoMotivoSunat: '04',
        motivoSustento: 'Descuento parcial válido',
        monedaCodigo: 'PEN',
        tipoCambio: null,
        importeTotal: 80,
        saldoDisponibleOrigen: 100,
      }),
    ).toBeNull();
  });

  it('impide aplicar un importe de detracción superior al saldo pendiente', () => {
    expect(validarAplicacionImporteSaldo(120, 100)).toContain('supera el saldo');
    expect(validarAplicacionImporteSaldo(0, 100)).toContain('mayor que cero');
    expect(validarAplicacionImporteSaldo(60, 100)).toBeNull();
  });

  it('bloquea declarar ACEPTADO_POR_SUNAT en Frontend y diferencia estados PLE/SIRE', () => {
    const transPleBloq = transicionesPermitidasLibroElectronico('PLE', false);
    expect(transPleBloq.some((t) => (t.codigo as string) === 'ACEPTADO_POR_SUNAT')).toBe(false);
    expect(transPleBloq.some((t) => t.codigo === 'LISTO_PARA_PRESENTACION')).toBe(false);

    const transSireOk = transicionesPermitidasLibroElectronico('SIRE', true);
    expect(transSireOk.some((t) => t.codigo === 'PROPUESTA_SIRE')).toBe(true);
    expect(transSireOk.some((t) => t.codigo === 'LISTO_PARA_PRESENTACION')).toBe(true);

    expect(badgeEstadoLibroElectronico('ACEPTADO_POR_SUNAT', false).etiqueta).toContain('Sin evidencia');
    expect(badgeEstadoLibroElectronico('ACEPTADO_POR_SUNAT', true).etiqueta).toContain('evidencia verificada');
    expect(badgeEstadoFase5('CONTABILIZADA').icono).toBeTruthy();
  });

  it('extrae correctamente el nombre desde Content-Disposition', () => {
    expect(
      extraerNombreArchivoFase5(
        'attachment; filename=LE2060000000120261100080100001111.TXT',
        'fallback.txt',
      ),
    ).toBe('LE2060000000120261100080100001111.TXT');
  });
});
