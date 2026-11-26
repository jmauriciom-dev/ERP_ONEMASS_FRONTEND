import { CategoriaEgresoDto, CuentaBancariaDto } from '../../core/models/finanzas';
import { descargarBlobCsv } from './finanzas-fase2.util';

export const DENOMINACIONES_PEN: readonly number[] = [
  200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1,
];

export const MEDIOS_PAGO_TESORERIA: readonly { codigo: string; etiqueta: string; esEfectivo: boolean }[] = [
  { codigo: 'TRANSFERENCIA', etiqueta: 'Transferencia bancaria', esEfectivo: false },
  { codigo: 'DEPOSITO', etiqueta: 'Depósito bancario', esEfectivo: false },
  { codigo: 'CHEQUE', etiqueta: 'Cheque', esEfectivo: false },
  { codigo: 'TARJETA', etiqueta: 'Tarjeta', esEfectivo: false },
  { codigo: 'EFECTIVO', etiqueta: 'Efectivo (Caja)', esEfectivo: true },
];

export function enmascararCuentaBancaria(numero: string | null | undefined): string {
  if (!numero || !numero.trim()) {
    return '****----';
  }
  const alfanum = numero.replace(/[^a-zA-Z0-9]/g, '');
  const base = alfanum.length >= 4 ? alfanum : numero.trim();
  const ultimosCuatro = base.slice(-4);
  return `****${ultimosCuatro}`;
}

export function etiquetaCuentaBancaria(cuenta: Partial<CuentaBancariaDto> | null | undefined): string {
  if (!cuenta) return 'Cuenta no disponible';
  const banco = cuenta.entidadBancariaNombre?.trim() || 'Banco';
  const enmascarada = enmascararCuentaBancaria(cuenta.numeroCuentaEnmascarado);
  const moneda = cuenta.monedaCodigo?.trim() || 'PEN';
  return `${banco} · ${enmascarada} (${moneda})`;
}

export function normalizarReferencia(valor: string | null | undefined): string {
  if (!valor) return '';
  return valor.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function requiereCentroCostoCategoria(cat: CategoriaEgresoDto | null | undefined): boolean {
  if (!cat) return false;
  return Boolean(cat.requiereCentroCosto || cat.codigoCuenta?.trim().startsWith('636'));
}

export function calcularSubtotalDenominacion(denominacion: number, cantidad: number): number {
  const denom = Number.isFinite(denominacion) ? denominacion : 0;
  const cant = Number.isFinite(cantidad) && cantidad > 0 ? Math.floor(cantidad) : 0;
  return Math.round(denom * cant * 100) / 100;
}

export function calcularTotalDenominaciones(
  lineas: readonly { denominacion: number; cantidad: number }[],
): number {
  const total = lineas.reduce(
    (acc, item) => acc + calcularSubtotalDenominacion(item.denominacion, item.cantidad),
    0,
  );
  return Math.round(total * 100) / 100;
}

export function fechaHoyIso(): string {
  const ahora = new Date();
  const y = ahora.getFullYear();
  const m = String(ahora.getMonth() + 1).padStart(2, '0');
  const d = String(ahora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function escaparCeldaCsv(valor: unknown): string {
  const texto = valor === null || valor === undefined ? '' : String(valor);
  const neutralizado = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return `"${neutralizado.replace(/"/g, '""')}"`;
}

export function exportarTablaCsv(
  columnas: readonly string[],
  filas: readonly (readonly unknown[])[],
  nombreArchivo: string,
): void {
  const encabezado = columnas.map(escaparCeldaCsv).join(',');
  const cuerpo = filas.map((fila) => fila.map(escaparCeldaCsv).join(','));
  const contenido = `\uFEFF${[encabezado, ...cuerpo].join('\r\n')}`;
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  descargarBlobCsv(blob, nombreArchivo);
}
