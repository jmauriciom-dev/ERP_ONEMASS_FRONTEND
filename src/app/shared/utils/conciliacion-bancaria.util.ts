import {
  ExtractoBancarioLineaDto,
  LineaExtractoEntradaDto,
  PartidaLibroPendienteDto,
} from '../../core/models/finanzas/fase4a-conciliacion';

export const TAMANO_MAX_CSV_CONCILIACION_BYTES = 5 * 1024 * 1024;

export const MESES_CONCILIACION: readonly { valor: number; nombre: string }[] = [
  { valor: 1, nombre: 'Enero' },
  { valor: 2, nombre: 'Febrero' },
  { valor: 3, nombre: 'Marzo' },
  { valor: 4, nombre: 'Abril' },
  { valor: 5, nombre: 'Mayo' },
  { valor: 6, nombre: 'Junio' },
  { valor: 7, nombre: 'Julio' },
  { valor: 8, nombre: 'Agosto' },
  { valor: 9, nombre: 'Setiembre' },
  { valor: 10, nombre: 'Octubre' },
  { valor: 11, nombre: 'Noviembre' },
  { valor: 12, nombre: 'Diciembre' },
];

export interface ResultadoValidacionArchivoCsv {
  valido: boolean;
  error?: string;
}

export interface ResultadoValidacionCsvExtracto {
  valido: boolean;
  delimitador: ',' | ';';
  totalFilas: number;
  previewFilas: LineaExtractoEntradaDto[];
  errores: string[];
}

export function nombreMesConciliacion(mes: number): string {
  return MESES_CONCILIACION.find((m) => m.valor === Number(mes))?.nombre ?? `Mes ${mes}`;
}

export function formatearPeriodoConciliacion(anio: number, mes: number): string {
  const mesStr = String(mes).padStart(2, '0');
  return `${nombreMesConciliacion(mes)} ${anio} (${anio}-${mesStr})`;
}

/**
 * Enmascara un número bancario garantizando únicamente la visualización ****XXXX.
 * Preserva números ya enmascarados tipo ****0-44 o ****1234 y nunca expone dígitos iniciales.
 */
export function enmascararCuentaConciliacion(numero: string | null | undefined): string {
  const limpio = (numero ?? '').trim();
  if (!limpio) return '****0000';
  if (/^\*{4}.{1,6}$/.test(limpio)) {
    return limpio;
  }
  const alfanum = limpio.replace(/\*/g, '').trim();
  if (!alfanum) return '****0000';
  const ultimos4 = alfanum.length <= 4 ? alfanum.padStart(4, '0') : alfanum.slice(-4);
  return `****${ultimos4}`;
}

export function etiquetaCuentaConciliacion(
  entidadBancariaNombre: string | null | undefined,
  numeroCuentaEnmascarado: string | null | undefined,
  monedaCodigo: string | null | undefined,
): string {
  const banco = entidadBancariaNombre?.trim() || 'Banco';
  const cuenta = enmascararCuentaConciliacion(numeroCuentaEnmascarado);
  const moneda = monedaCodigo?.trim() || 'PEN';
  return `${banco} · ${cuenta} (${moneda})`;
}

/**
 * Normaliza la referencia igual que el Backend: solo caracteres alfanuméricos en mayúscula (máx. 100).
 */
export function normalizarReferenciaExtracto(referencia: string | null | undefined): string {
  const limpia = (referencia ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return limpia.length <= 100 ? limpia : limpia.slice(0, 100);
}

export function validarLineaManualExtracto(
  linea: Partial<LineaExtractoEntradaDto>,
  numeroFila = 1,
): string | null {
  const fecha = (linea.fecha ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return `Fila ${numeroFila}: indica una fecha válida (AAAA-MM-DD).`;
  }
  const referencia = (linea.referencia ?? '').trim();
  if (!referencia || !normalizarReferenciaExtracto(referencia)) {
    return `Fila ${numeroFila}: la referencia es obligatoria y debe incluir caracteres alfanuméricos.`;
  }
  if (referencia.length > 100) {
    return `Fila ${numeroFila}: la referencia no debe superar los 100 caracteres.`;
  }
  const descripcion = (linea.descripcion ?? '').trim();
  if (!descripcion) {
    return `Fila ${numeroFila}: la descripción es obligatoria.`;
  }
  if (descripcion.length > 300) {
    return `Fila ${numeroFila}: la descripción no debe superar los 300 caracteres.`;
  }
  const cargo = Number(linea.cargo ?? 0);
  const abono = Number(linea.abono ?? 0);
  if (!Number.isFinite(cargo) || !Number.isFinite(abono) || cargo < 0 || abono < 0) {
    return `Fila ${numeroFila}: cargo y abono deben ser valores numéricos no negativos.`;
  }
  const cRed = Math.round(cargo * 100) / 100;
  const aRed = Math.round(abono * 100) / 100;
  if ((cRed > 0 && aRed > 0) || (cRed === 0 && aRed === 0)) {
    return `Fila ${numeroFila}: ingresa exactamente un importe positivo en Cargo o en Abono (no ambos).`;
  }
  return null;
}

export function validarArchivoCsvExtracto(archivo: {
  name: string;
  size: number;
}): ResultadoValidacionArchivoCsv {
  const nombre = (archivo?.name ?? '').trim().toLowerCase();
  if (!nombre.endsWith('.csv')) {
    return {
      valido: false,
      error: 'El archivo debe tener extensión .csv.',
    };
  }
  if (!archivo.size || archivo.size <= 0) {
    return {
      valido: false,
      error: 'El archivo CSV está vacío.',
    };
  }
  if (archivo.size > TAMANO_MAX_CSV_CONCILIACION_BYTES) {
    return {
      valido: false,
      error: 'El archivo CSV supera el tamaño máximo permitido de 5 MB.',
    };
  }
  return { valido: true };
}

function normalizarFechaCsv(raw: string): string | null {
  const valor = raw.trim();
  const iso = /^(\d{4})[-/](\d{2})[-/](\d{2})$/.exec(valor);
  if (iso) {
    const anio = Number(iso[1]);
    const mes = Number(iso[2]);
    const dia = Number(iso[3]);
    return esFechaCalendarioValida(anio, mes, dia)
      ? `${iso[1]}-${iso[2]}-${iso[3]}`
      : null;
  }
  const latam = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(valor);
  if (latam) {
    const dia = Number(latam[1]);
    const mes = Number(latam[2]);
    const anio = Number(latam[3]);
    return esFechaCalendarioValida(anio, mes, dia)
      ? `${latam[3]}-${latam[2]}-${latam[1]}`
      : null;
  }
  return null;
}

function esFechaCalendarioValida(anio: number, mes: number, dia: number): boolean {
  if (anio < 2000 || anio > 2100 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

function dividirFilaCsv(linea: string, delimitador: ',' | ';'): { cols: string[]; error?: string } {
  const cols: string[] = [];
  let actual = '';
  let enComillas = false;

  for (let i = 0; i < linea.length; i++) {
    const ch = linea[i];
    if (enComillas) {
      if (ch === '"') {
        if (i + 1 < linea.length && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else {
          enComillas = false;
        }
      } else {
        actual += ch;
      }
    } else if (ch === '"') {
      enComillas = true;
    } else if (ch === delimitador) {
      cols.push(actual);
      actual = '';
    } else {
      actual += ch;
    }
  }
  if (enComillas) {
    return { cols: [], error: 'Formato CSV inválido: comillas sin cerrar.' };
  }
  cols.push(actual);
  return { cols };
}

function normalizarColumnaHeader(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function validarEstructuraCsvExtracto(
  contenidoCsv: string,
  tieneEncabezado: boolean,
): ResultadoValidacionCsvExtracto {
  const limpio = (contenidoCsv ?? '').replace(/^\uFEFF/, '');
  const filasBrutas = limpio
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (filasBrutas.length === 0) {
    return {
      valido: false,
      delimitador: ',',
      totalFilas: 0,
      previewFilas: [],
      errores: ['El archivo CSV no contiene registros.'],
    };
  }

  const primera = filasBrutas[0];
  const puntoComa = (primera.match(/;/g) ?? []).length;
  const coma = (primera.match(/,/g) ?? []).length;
  const delimitador: ',' | ';' = puntoComa > coma ? ';' : ',';

  let inicioDatos = 0;
  const errores: string[] = [];

  if (tieneEncabezado) {
    const header = dividirFilaCsv(primera, delimitador);
    if (header.error) {
      return {
        valido: false,
        delimitador,
        totalFilas: 0,
        previewFilas: [],
        errores: [header.error],
      };
    }
    const cols = header.cols.map(normalizarColumnaHeader);
    const esperado = ['fecha', 'referencia', 'descripcion', 'cargo', 'abono'];
    const headerOk = cols.length === 5 && esperado.every((nom, idx) => cols[idx] === nom);
    if (!headerOk) {
      return {
        valido: false,
        delimitador,
        totalFilas: 0,
        previewFilas: [],
        errores: [
          'El encabezado CSV debe tener exactamente 5 columnas en orden: Fecha,Referencia,Descripcion,Cargo,Abono.',
        ],
      };
    }
    inicioDatos = 1;
  }

  if (inicioDatos >= filasBrutas.length) {
    return {
      valido: false,
      delimitador,
      totalFilas: 0,
      previewFilas: [],
      errores: ['El archivo CSV no contiene líneas de detalle después del encabezado.'],
    };
  }

  const previewFilas: LineaExtractoEntradaDto[] = [];

  for (let i = inicioDatos; i < filasBrutas.length; i++) {
    const numLinea = i + 1;
    const parsed = dividirFilaCsv(filasBrutas[i], delimitador);
    if (parsed.error) {
      errores.push(`Línea ${numLinea}: ${parsed.error}`);
      continue;
    }
    if (parsed.cols.length !== 5) {
      errores.push(
        `Línea ${numLinea}: se esperaban 5 columnas (Fecha,Referencia,Descripcion,Cargo,Abono) y se recibieron ${parsed.cols.length}.`,
      );
      continue;
    }

    const fechaIso = normalizarFechaCsv(parsed.cols[0]);
    if (!fechaIso) {
      errores.push(
        `Línea ${numLinea}: fecha inválida '${parsed.cols[0].trim()}'. Use yyyy-MM-dd o dd/MM/yyyy.`,
      );
      continue;
    }

    const cargoRaw = parsed.cols[3].trim() || '0';
    const abonoRaw = parsed.cols[4].trim() || '0';
    if (!/^-?\d+(\.\d+)?$/.test(cargoRaw)) {
      errores.push(`Línea ${numLinea}: Cargo inválido ('${parsed.cols[3].trim()}'). Use punto decimal.`);
      continue;
    }
    if (!/^-?\d+(\.\d+)?$/.test(abonoRaw)) {
      errores.push(`Línea ${numLinea}: Abono inválido ('${parsed.cols[4].trim()}'). Use punto decimal.`);
      continue;
    }

    const entrada: LineaExtractoEntradaDto = {
      fecha: fechaIso,
      referencia: parsed.cols[1].trim(),
      descripcion: parsed.cols[2].trim(),
      cargo: Math.round(Number(cargoRaw) * 100) / 100,
      abono: Math.round(Number(abonoRaw) * 100) / 100,
    };

    const errorFila = validarLineaManualExtracto(entrada, numLinea - inicioDatos);
    if (errorFila) {
      errores.push(`Línea ${numLinea}: ${errorFila.replace(/^Fila \d+:\s*/, '')}`);
      continue;
    }

    if (previewFilas.length < 10) {
      previewFilas.push(entrada);
    }
  }

  return {
    valido: errores.length === 0,
    delimitador,
    totalFilas: filasBrutas.length - inicioDatos,
    previewFilas,
    errores,
  };
}

export function esMovimientoCompatibleConLinea(
  linea: Pick<ExtractoBancarioLineaDto, 'cargo' | 'abono'> | null | undefined,
  mov: Pick<PartidaLibroPendienteDto, 'cargo' | 'abono'> | null | undefined,
): boolean {
  if (!linea || !mov) return false;
  return (
    Math.round(linea.cargo * 100) === Math.round(mov.cargo * 100) &&
    Math.round(linea.abono * 100) === Math.round(mov.abono * 100)
  );
}

export function plantillaCsvExtracto(): string {
  return [
    'Fecha;Referencia;Descripcion;Cargo;Abono',
    '2026-11-21;OP-BCP-001;Abono cliente por transferencia;0.00;350.00',
    '2026-11-22;COM-BCP-002;Comision mantenimiento mensual;15.00;0.00',
  ].join('\r\n');
}
