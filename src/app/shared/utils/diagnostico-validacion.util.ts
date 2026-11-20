import {
  ValidacionDocumentariaDto,
  LineaValidacionDto,
} from '../../core/models/finanzas/validacion-documentaria';
import {
  DiferenciaValidacionDto,
  DiagnosticoLineaDto,
  EstadoLineaValidacion,
} from '../../core/models/finanzas/diagnostico-validacion';
import { formatearMoneda } from '../pipes/formato-moneda.pipe';

function redondear2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function redondear4(val: number): number {
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

/**
 * Función pura que calcula las diferencias entre los valores derivados de las líneas
 * y los valores declarados en la cabecera de la factura.
 * Nunca modifica el DTO recibido.
 */
export function construirDiferenciasValidacion(
  validacion: ValidacionDocumentariaDto | null | undefined,
  tolerancia = 0.01
): DiferenciaValidacionDto[] {
  if (!validacion || !validacion.factura) {
    return [];
  }

  const factura = validacion.factura;
  const lineas = Array.isArray(validacion.lineas) ? validacion.lineas : [];
  const moneda = factura.monedaCodigo || 'PEN';

  // 1. Subtotal
  let subtotalCalculado: number | null = null;
  if (lineas.length > 0) {
    let sumaSubtotales = 0;
    let completo = true;

    for (const linea of lineas) {
      if (typeof linea.subtotalFactura === 'number' && !isNaN(linea.subtotalFactura)) {
        sumaSubtotales += linea.subtotalFactura;
      } else if (
        typeof linea.cantidadFacturada === 'number' &&
        typeof linea.precioFactura === 'number' &&
        !isNaN(linea.cantidadFacturada) &&
        !isNaN(linea.precioFactura)
      ) {
        sumaSubtotales += redondear2(linea.cantidadFacturada * linea.precioFactura);
      } else {
        completo = false;
        break;
      }
    }

    if (completo) {
      subtotalCalculado = redondear2(sumaSubtotales);
    }
  }

  const subtotalDeclarado =
    typeof factura.subtotal === 'number' && !isNaN(factura.subtotal)
      ? redondear2(factura.subtotal)
      : null;

  // 2. Impuesto
  // Regla contractual estricta: NO inventar tasa de 18% si las líneas no la definen.
  let impuestoCalculado: number | null = null;
  if (lineas.length > 0) {
    let sumaImpuestos = 0;
    let completo = true;

    for (const linea of lineas) {
      if (typeof linea.impuestoFactura === 'number' && !isNaN(linea.impuestoFactura)) {
        sumaImpuestos += linea.impuestoFactura;
      } else {
        completo = false;
        break;
      }
    }

    if (completo) {
      impuestoCalculado = redondear2(sumaImpuestos);
    }
  }

  const impuestoDeclarado =
    typeof factura.impuesto === 'number' && !isNaN(factura.impuesto)
      ? redondear2(factura.impuesto)
      : null;

  // 3. Total
  let totalCalculado: number | null = null;
  if (lineas.length > 0) {
    let sumaTotales = 0;
    let completo = true;

    for (const linea of lineas) {
      if (typeof linea.totalFactura === 'number' && !isNaN(linea.totalFactura)) {
        sumaTotales += linea.totalFactura;
      } else {
        completo = false;
        break;
      }
    }

    if (completo) {
      totalCalculado = redondear2(sumaTotales);
    } else if (subtotalCalculado !== null && impuestoCalculado !== null) {
      totalCalculado = redondear2(subtotalCalculado + impuestoCalculado);
    }
  }

  const totalDeclarado =
    typeof factura.importeTotal === 'number' && !isNaN(factura.importeTotal)
      ? redondear2(factura.importeTotal)
      : null;

  const conceptos: Array<{
    codigo: string;
    concepto: string;
    calculado: number | null;
    declarado: number | null;
  }> = [
    {
      codigo: 'SUBTOTAL',
      concepto: 'Subtotal',
      calculado: subtotalCalculado,
      declarado: subtotalDeclarado,
    },
    {
      codigo: 'IMPUESTO',
      concepto: 'Impuesto',
      calculado: impuestoCalculado,
      declarado: impuestoDeclarado,
    },
    {
      codigo: 'TOTAL',
      concepto: 'Total',
      calculado: totalCalculado,
      declarado: totalDeclarado,
    },
  ];

  const resultados: DiferenciaValidacionDto[] = [];

  for (const c of conceptos) {
    let diferencia: number | null = null;
    let diferenciaSignada: number | null = null;
    let coincide = false;
    let detalle = '';

    if (c.calculado !== null && c.declarado !== null) {
      diferenciaSignada = redondear2(c.declarado - c.calculado);
      diferencia = redondear2(Math.abs(diferenciaSignada));
      coincide = diferencia <= tolerancia;

      if (coincide) {
        detalle = `Coincide dentro de la tolerancia de ${formatearMoneda(tolerancia, moneda)}.`;
      } else {
        const comparacion = diferenciaSignada > 0 ? 'más' : 'menos';
        detalle = `La factura declara ${formatearMoneda(diferencia, moneda)} ${comparacion} que el ${c.concepto.toLowerCase()} calculado desde sus líneas.`;
      }
    } else if (c.calculado === null && c.declarado !== null) {
      detalle = `No disponible: no se pudo calcular el ${c.concepto.toLowerCase()} desde las líneas (información insuficiente en el comprobante).`;
    } else if (c.declarado === null && c.calculado !== null) {
      detalle = `No disponible: la cabecera de la factura no declara ${c.concepto.toLowerCase()}.`;
    } else {
      detalle = 'No disponible.';
    }

    resultados.push({
      codigo: c.codigo,
      concepto: c.concepto,
      valorCalculado: c.calculado,
      valorDeclarado: c.declarado,
      diferencia,
      diferenciaSignada,
      tolerancia,
      coincide,
      detalle,
    });
  }

  return resultados;
}

/**
 * Genera un diagnóstico visual estructurado para cada línea de la validación.
 */
export function obtenerDiagnosticoLinea(linea: LineaValidacionDto): DiagnosticoLineaDto {
  if (!linea) {
    return {
      estadoTexto: 'Información insuficiente',
      icono: 'bi-question-circle-fill',
      claseBadge: 'bg-secondary text-white',
      subtotalCalculado: null,
      subtotalDeclarado: null,
      diferenciaCantidad: null,
      diferenciaPrecio: null,
    };
  }

  const subtotalCalculado =
    typeof linea.cantidadFacturada === 'number' && typeof linea.precioFactura === 'number'
      ? redondear2(linea.cantidadFacturada * linea.precioFactura)
      : null;

  const subtotalDeclarado =
    typeof linea.subtotalFactura === 'number' && !isNaN(linea.subtotalFactura)
      ? redondear2(linea.subtotalFactura)
      : null;

  let diferenciaCantidad: number | null = null;
  if (linea.cantidadRecibida != null && typeof linea.cantidadFacturada === 'number') {
    diferenciaCantidad = redondear4(Math.abs(linea.cantidadFacturada - linea.cantidadRecibida));
  } else if (linea.cantidadOrdenada != null && typeof linea.cantidadFacturada === 'number') {
    diferenciaCantidad = redondear4(Math.abs(linea.cantidadFacturada - linea.cantidadOrdenada));
  }

  let diferenciaPrecio: number | null = null;
  if (linea.precioOrden != null && typeof linea.precioFactura === 'number') {
    diferenciaPrecio = redondear4(Math.abs(linea.precioFactura - linea.precioOrden));
  }

  // Evaluación jerárquica de estado
  let estadoTexto: EstadoLineaValidacion = 'Coincide';
  let icono = 'bi-check-circle-fill';
  let claseBadge = 'bg-success text-white';

  const cantFacturada = linea.cantidadFacturada ?? 0;

  if (cantFacturada <= 0) {
    estadoTexto = 'Línea faltante';
    icono = 'bi-dash-circle-fill';
    claseBadge = 'bg-danger text-white';
  } else if (linea.productoCoincide === false) {
    estadoTexto = 'Producto no solicitado';
    icono = 'bi-x-circle-fill';
    claseBadge = 'bg-danger text-white';
  } else if (linea.cantidadOrdenada == null && linea.cantidadRecibida == null) {
    estadoTexto = 'Información insuficiente';
    icono = 'bi-question-circle-fill';
    claseBadge = 'bg-secondary text-white';
  } else if (
    linea.cantidadCoincide === false ||
    (diferenciaCantidad !== null && diferenciaCantidad > 0.0001)
  ) {
    estadoTexto = 'Diferencia de cantidad';
    icono = 'bi-exclamation-triangle-fill';
    claseBadge = 'bg-warning text-dark border border-warning';
  } else if (
    linea.precioCoincide === false ||
    (diferenciaPrecio !== null && diferenciaPrecio > 0.0001)
  ) {
    estadoTexto = 'Diferencia de precio';
    icono = 'bi-tag-fill';
    claseBadge = 'bg-warning text-dark border border-warning';
  } else {
    estadoTexto = 'Coincide';
    icono = 'bi-check-circle-fill';
    claseBadge = 'bg-success text-white';
  }

  return {
    estadoTexto,
    icono,
    claseBadge,
    subtotalCalculado,
    subtotalDeclarado,
    diferenciaCantidad,
    diferenciaPrecio,
  };
}

/**
 * Genera el mensaje de cierre explicativo y estructurado derivado de los datos reales.
 */
export function construirMensajeCierre(
  validacion: ValidacionDocumentariaDto | null | undefined,
  diferencias: DiferenciaValidacionDto[]
): string {
  if (!validacion) return '';

  const moneda = validacion.factura?.monedaCodigo || 'PEN';

  if (validacion.resultadoCodigo === 'CONFORME') {
    return 'Validación conforme. Las cantidades, precios unitarios y totales coinciden entre la orden de compra, la recepción y la factura.';
  }

  if (validacion.resultadoCodigo === 'PENDIENTE') {
    return 'Validación pendiente. Ejecute la validación de tres vías para verificar las coincidencias documentarias y financieras.';
  }

  const lineas = validacion.lineas || [];
  const cantidadesCoinciden = lineas.length > 0 && lineas.every((l) => l.cantidadCoincide);
  const preciosCoinciden = lineas.length > 0 && lineas.every((l) => l.precioCoincide);
  const productosCoinciden = lineas.length > 0 && lineas.every((l) => l.productoCoincide);
  const todasLineasCoinciden = productosCoinciden && cantidadesCoinciden && preciosCoinciden;

  const difTotal = diferencias.find((d) => d.codigo === 'TOTAL');
  const hayDiferenciasMonetarias = diferencias.some((d) => !d.coincide);

  if (todasLineasCoinciden && difTotal && !difTotal.coincide) {
    const calcStr = formatearMoneda(difTotal.valorCalculado, moneda);
    const declStr = formatearMoneda(difTotal.valorDeclarado, moneda);
    const difStr = formatearMoneda(difTotal.diferencia, moneda);
    return `Validación observada. Las cantidades y precios unitarios coinciden entre la orden, la recepción y la factura. Sin embargo, la suma de las líneas resulta en ${calcStr} y la cabecera declara ${declStr}. Diferencia total: ${difStr}.`;
  }

  if (!todasLineasCoinciden) {
    const discrepancias: string[] = [];
    if (!cantidadesCoinciden) discrepancias.push('cantidades recibidas/facturadas');
    if (!preciosCoinciden) discrepancias.push('precios unitarios');
    if (!productosCoinciden) discrepancias.push('códigos de producto');

    let msg = `Validación observada. Existen discrepancias en ${discrepancias.join(', ')} entre los documentos.`;
    if (difTotal && !difTotal.coincide) {
      msg += ` Además, existe una diferencia en el importe total de ${formatearMoneda(difTotal.diferencia, moneda)}.`;
    }
    return msg;
  }

  if (hayDiferenciasMonetarias && difTotal) {
    return `Validación observada por diferencias en totales de factura. Diferencia total: ${formatearMoneda(difTotal.diferencia, moneda)}.`;
  }

  return validacion.observacionGeneral || 'Validación observada por discrepancias en la documentación.';
}

/**
 * Explicación breve para la tarjeta "Comprobante válido: No".
 */
export function obtenerExplicacionComprobanteValido(
  validacion: ValidacionDocumentariaDto | null | undefined
): string {
  if (!validacion || validacion.comprobanteValido) return '';
  return 'Los totales declarados no coinciden con la suma de las líneas.';
}

/**
 * Explicación breve para la tarjeta "Documentos coincidentes: Existen diferencias".
 */
export function obtenerExplicacionDocumentosCoincidentes(
  validacion: ValidacionDocumentariaDto | null | undefined
): string {
  if (!validacion || validacion.documentosCoincidentes) return '';
  const lineas = validacion.lineas || [];
  const todasLineasCoinciden =
    lineas.length > 0 &&
    lineas.every((l) => l.productoCoincide && l.cantidadCoincide && l.precioCoincide);

  if (todasLineasCoinciden) {
    return 'Orden, recepción y cantidades coinciden, pero existen diferencias monetarias en la factura.';
  }
  return 'Existen discrepancias entre la orden de compra, la recepción y la factura.';
}

/**
 * Resumen breve para el pie de la tarjeta de diferencias detectadas.
 */
export function obtenerResumenDiferencias(
  diferencias: DiferenciaValidacionDto[],
  moneda = 'PEN'
): string {
  const difTotal = diferencias.find((d) => d.codigo === 'TOTAL');
  if (difTotal && !difTotal.coincide && difTotal.diferencia !== null) {
    const masMenos = (difTotal.diferenciaSignada ?? 0) > 0 ? 'más' : 'menos';
    return `La factura declara ${formatearMoneda(difTotal.diferencia, moneda)} ${masMenos} que el total calculado desde sus líneas. Diferencia superior a la tolerancia de ${formatearMoneda(difTotal.tolerancia, moneda)}.`;
  }
  const noCoincidentes = diferencias.filter((d) => !d.coincide);
  if (noCoincidentes.length > 0) {
    return `Se detectaron diferencias monetarias en: ${noCoincidentes.map((d) => d.concepto).join(', ')}.`;
  }
  return `Los valores calculados coinciden con los declarados dentro de la tolerancia de ${formatearMoneda(0.01, moneda)}.`;
}
