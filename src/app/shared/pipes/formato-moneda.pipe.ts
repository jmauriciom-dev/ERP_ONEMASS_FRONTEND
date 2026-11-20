import { Pipe, PipeTransform } from '@angular/core';

/**
 * Utilidad pura para formatear montos monetarios en la interfaz.
 * Nunca modifica los valores enviados al Backend.
 */
export function formatearMoneda(
  valor: number | string | null | undefined,
  monedaCodigo: string = 'PEN'
): string {
  if (valor === null || valor === undefined || valor === '') {
    return '—';
  }

  const num = typeof valor === 'string' ? parseFloat(valor) : valor;
  if (isNaN(num)) {
    return '—';
  }

  const esNegativo = num < 0;
  const abs = Math.abs(num);

  // Formateo con dos decimales fijos
  const partes = abs.toFixed(2).split('.');
  const enteros = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const decimales = partes[1];
  const numeroFormateado = `${enteros}.${decimales}`;

  const simbolo = monedaCodigo === 'PEN' ? 'S/' : (monedaCodigo || 'S/');
  const signo = esNegativo ? '-' : '';

  return `${signo}${simbolo} ${numeroFormateado}`;
}

@Pipe({
  name: 'formatoMoneda',
  standalone: true,
})
export class FormatoMonedaPipe implements PipeTransform {
  transform(
    valor: number | string | null | undefined,
    monedaCodigo: string = 'PEN'
  ): string {
    return formatearMoneda(valor, monedaCodigo);
  }
}
