import { describe, expect, it } from 'vitest';
import { ValidacionDocumentariaDto, LineaValidacionDto } from '../../core/models/finanzas/validacion-documentaria';
import {
  construirDiferenciasValidacion,
  construirMensajeCierre,
  obtenerDiagnosticoLinea,
  obtenerExplicacionComprobanteValido,
  obtenerExplicacionDocumentosCoincidentes,
  obtenerResumenDiferencias,
} from './diagnostico-validacion.util';

describe('Diagnóstico y Diferencias de Validación de Tres Vías', () => {
  // Caso de prueba representativo del Caso Real #10
  const crearCaso10 = (): ValidacionDocumentariaDto => ({
    validacionDocumentariaId: 10,
    comprobanteProveedorId: 10,
    resultadoCodigo: 'OBSERVADO',
    fechaValidacion: '2026-11-19T10:00:00Z',
    expedienteCompleto: true,
    proveedorValido: true,
    comprobanteValido: false,
    comprobanteDuplicado: false,
    documentosCoincidentes: false,
    observacionGeneral: 'La suma de los subtotales de las líneas no coincide con el subtotal del comprobante.',
    factura: {
      serie: 'E123',
      numero: '4444',
      proveedorId: 4,
      monedaCodigo: 'PEN',
      subtotal: 3813.56,
      impuesto: 686.44,
      importeTotal: 4500.0,
    },
    ordenCompra: {
      id: 9,
      numero: 'OC-2026-0005',
      proveedorId: 4,
      monedaCodigo: 'PEN',
    },
    recepcion: {
      id: 9,
      numero: 'REC-2026-000005',
      proveedorId: 4,
      ordenCompraId: 9,
    },
    lineas: [
      {
        numeroLinea: 1,
        productoId: 17,
        codigoProductoProveedor: 'ACT-002',
        descripcion: 'Congeladora horizontal comercial',
        cantidadOrdenada: 2.0,
        cantidadRecibida: 2.0,
        cantidadFacturada: 2.0,
        precioOrden: 1750.0,
        precioFactura: 1750.0,
        subtotalFactura: 3500.0,
        impuestoFactura: 630.0,
        totalFactura: 4130.0,
        productoCoincide: true,
        cantidadCoincide: true,
        precioCoincide: true,
      },
    ],
  });

  it('1. Producto y cantidades coincidentes muestran estado Coincide', () => {
    const caso = crearCaso10();
    const diag = obtenerDiagnosticoLinea(caso.lineas[0]);
    expect(diag.estadoTexto).toBe('Coincide');
    expect(diag.claseBadge).toContain('bg-success');
    expect(diag.icono).toContain('bi-check-circle-fill');
  });

  it('2. Precio OC y precio factura coincidentes muestran Coincide', () => {
    const caso = crearCaso10();
    const diag = obtenerDiagnosticoLinea(caso.lineas[0]);
    expect(diag.diferenciaPrecio).toBe(0);
    expect(diag.estadoTexto).toBe('Coincide');
  });

  it('3. Calcula subtotal desde líneas cuando el contrato lo permite', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const subtotal = difs.find((d) => d.codigo === 'SUBTOTAL');
    expect(subtotal?.valorCalculado).toBe(3500.0);
  });

  it('4. Muestra subtotal calculado y declarado correctamente', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const subtotal = difs.find((d) => d.codigo === 'SUBTOTAL');
    expect(subtotal?.valorCalculado).toBe(3500.0);
    expect(subtotal?.valorDeclarado).toBe(3813.56);
  });

  it('5. Muestra diferencia de subtotal exacta (313.56)', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const subtotal = difs.find((d) => d.codigo === 'SUBTOTAL');
    expect(subtotal?.diferencia).toBe(313.56);
    expect(subtotal?.coincide).toBe(false);
  });

  it('6. Muestra diferencia de impuesto exacta (56.44)', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const impuesto = difs.find((d) => d.codigo === 'IMPUESTO');
    expect(impuesto?.valorCalculado).toBe(630.0);
    expect(impuesto?.valorDeclarado).toBe(686.44);
    expect(impuesto?.diferencia).toBe(56.44);
    expect(impuesto?.coincide).toBe(false);
  });

  it('7. Muestra diferencia total exacta (370.00)', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const total = difs.find((d) => d.codigo === 'TOTAL');
    expect(total?.valorCalculado).toBe(4130.0);
    expect(total?.valorDeclarado).toBe(4500.0);
    expect(total?.diferencia).toBe(370.0);
    expect(total?.coincide).toBe(false);
  });

  it('8. Caso #10 muestra diferencia total de S/ 370.00 con los datos disponibles', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const total = difs.find((d) => d.codigo === 'TOTAL');
    expect(total).toBeDefined();
    expect(total?.diferencia).toBe(370.0);
    expect(total?.detalle).toContain('S/ 370.00 más');
  });

  it('9. Diferencia menor o igual a tolerancia (0.01) se presenta como coincidente', () => {
    const caso = crearCaso10();
    caso.factura.subtotal = 3500.005; // Diff = 0.005 <= 0.01
    const difs = construirDiferenciasValidacion(caso, 0.01);
    const subtotal = difs.find((d) => d.codigo === 'SUBTOTAL');
    expect(subtotal?.coincide).toBe(true);
    expect(subtotal?.detalle).toContain('Coincide dentro de la tolerancia');
  });

  it('10. Diferencia mayor a tolerancia se presenta como no coincidente', () => {
    const caso = crearCaso10();
    caso.factura.subtotal = 3500.05; // Diff = 0.05 > 0.01
    const difs = construirDiferenciasValidacion(caso, 0.01);
    const subtotal = difs.find((d) => d.codigo === 'SUBTOTAL');
    expect(subtotal?.coincide).toBe(false);
    expect(subtotal?.detalle).toContain('más que el subtotal calculado');
  });

  it('11. Diagnostica correctamente Línea Faltante', () => {
    const lineaFaltante: LineaValidacionDto = {
      numeroLinea: 2,
      productoId: 99,
      codigoProductoProveedor: 'P99',
      descripcion: 'Prod no facturado',
      cantidadOrdenada: 5,
      cantidadRecibida: 5,
      cantidadFacturada: 0,
      precioOrden: 10,
      precioFactura: 10,
      subtotalFactura: 0,
      impuestoFactura: 0,
      totalFactura: 0,
      productoCoincide: true,
      cantidadCoincide: false,
      precioCoincide: true,
    };
    const diag = obtenerDiagnosticoLinea(lineaFaltante);
    expect(diag.estadoTexto).toBe('Línea faltante');
    expect(diag.icono).toContain('bi-dash-circle-fill');
  });

  it('12. Diagnostica correctamente Producto No Solicitado', () => {
    const lineaNoSolicitada: LineaValidacionDto = {
      numeroLinea: 3,
      productoId: 100,
      codigoProductoProveedor: 'EXTRA',
      descripcion: 'Producto no solicitado',
      cantidadOrdenada: null,
      cantidadRecibida: null,
      cantidadFacturada: 1,
      precioOrden: null,
      precioFactura: 50,
      subtotalFactura: 50,
      impuestoFactura: 9,
      totalFactura: 59,
      productoCoincide: false,
      cantidadCoincide: false,
      precioCoincide: false,
    };
    const diag = obtenerDiagnosticoLinea(lineaNoSolicitada);
    expect(diag.estadoTexto).toBe('Producto no solicitado');
    expect(diag.icono).toContain('bi-x-circle-fill');
  });

  it('13. Diagnostica Diferencia de Cantidad y Diferencia de Precio', () => {
    const lineaDifCant: LineaValidacionDto = {
      numeroLinea: 1,
      productoId: 1,
      codigoProductoProveedor: 'P1',
      descripcion: 'P1',
      cantidadOrdenada: 10,
      cantidadRecibida: 8,
      cantidadFacturada: 10,
      precioOrden: 5,
      precioFactura: 5,
      subtotalFactura: 50,
      impuestoFactura: 9,
      totalFactura: 59,
      productoCoincide: true,
      cantidadCoincide: false,
      precioCoincide: true,
    };
    const diagCant = obtenerDiagnosticoLinea(lineaDifCant);
    expect(diagCant.estadoTexto).toBe('Diferencia de cantidad');
    expect(diagCant.diferenciaCantidad).toBe(2);

    const lineaDifPrecio: LineaValidacionDto = {
      ...lineaDifCant,
      cantidadRecibida: 10,
      cantidadCoincide: true,
      precioOrden: 4,
      precioFactura: 5,
      precioCoincide: false,
    };
    const diagPrecio = obtenerDiagnosticoLinea(lineaDifPrecio);
    expect(diagPrecio.estadoTexto).toBe('Diferencia de precio');
    expect(diagPrecio.diferenciaPrecio).toBe(1);
  });

  it('14. No renderiza undefined ni NaN en ninguna propiedad', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    for (const d of difs) {
      expect(d.detalle).not.toContain('undefined');
      expect(d.detalle).not.toContain('NaN');
      expect(isNaN(d.diferencia!)).toBe(false);
    }
  });

  it('15. No inventa tasa tributaria cuando no está disponible en las líneas', () => {
    const caso = crearCaso10();
    (caso.lineas[0] as any).impuestoFactura = null; // No viene impuesto en la línea
    const difs = construirDiferenciasValidacion(caso);
    const impuesto = difs.find((d) => d.codigo === 'IMPUESTO');
    expect(impuesto?.valorCalculado).toBeNull();
    expect(impuesto?.detalle).toContain('No disponible');
  });

  it('16. Explicaciones de comprobanteValido y documentosCoincidentes son precisas', () => {
    const caso = crearCaso10();
    const expComp = obtenerExplicacionComprobanteValido(caso);
    expect(expComp).toBe('Los totales declarados no coinciden con la suma de las líneas.');

    const expDoc = obtenerExplicacionDocumentosCoincidentes(caso);
    expect(expDoc).toBe('Orden, recepción y cantidades coinciden, pero existen diferencias monetarias en la factura.');
  });

  it('17. Mensaje de cierre se genera desde los datos y coincide con el formato esperado', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const msg = construirMensajeCierre(caso, difs);
    expect(msg).toBe(
      'Validación observada. Las cantidades y precios unitarios coinciden entre la orden, la recepción y la factura. Sin embargo, la suma de las líneas resulta en S/ 4,130.00 y la cabecera declara S/ 4,500.00. Diferencia total: S/ 370.00.'
    );
  });

  it('18. Mensaje de cierre en estado Conforme es positivo', () => {
    const caso = crearCaso10();
    caso.resultadoCodigo = 'CONFORME';
    const msg = construirMensajeCierre(caso, []);
    expect(msg).toContain('Validación conforme');
  });

  it('19. Resumen de diferencias describe el exceso declarado de la cabecera', () => {
    const caso = crearCaso10();
    const difs = construirDiferenciasValidacion(caso);
    const resumen = obtenerResumenDiferencias(diferenciasParaCaso(difs), 'PEN');
    expect(resumen).toContain('La factura declara S/ 370.00 más que el total calculado');
    expect(resumen).toContain('Diferencia superior a la tolerancia de S/ 0.01');
  });

  it('20. Función pura no modifica el DTO original', () => {
    const caso = crearCaso10();
    const copia = JSON.parse(JSON.stringify(caso));
    construirDiferenciasValidacion(caso);
    expect(caso).toEqual(copia);
  });
});

function diferenciasParaCaso(difs: any[]) {
  return difs;
}
