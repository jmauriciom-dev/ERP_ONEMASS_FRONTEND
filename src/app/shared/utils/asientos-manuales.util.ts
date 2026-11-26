import { isDevMode } from '@angular/core';
import {
  MATRIZ_ACCESO_FASE4B,
  ROL_GENERAL_PRUEBAS,
} from '../../core/config/acceso.config';
import {
  AsientoContableConsultaDto,
  CuentaContableDto,
  LineaAsientoContableDto,
  LineaAsientoManualDto,
  PeriodoContableDto,
  TipoOperacionAsientoManual,
} from '../../core/models/finanzas';

export const TIPOS_OPERACION_MANUAL: readonly {
  codigo: TipoOperacionAsientoManual;
  etiqueta: string;
}[] = [
  { codigo: 'ASIENTO_MANUAL', etiqueta: 'Asiento manual (MAN)' },
  { codigo: 'AJUSTE_CONTABLE', etiqueta: 'Ajuste contable (AJU)' },
];

export const ESTADOS_ASIENTO_FILTRO: readonly string[] = [
  'Borrador',
  'Propuesto',
  'Validado',
  'Contabilizado',
  'Observado',
  'Anulado',
  'Revertido',
];

export const TIPOS_OPERACION_FILTRO: readonly { codigo: string; etiqueta: string }[] = [
  { codigo: 'ASIENTO_MANUAL', etiqueta: 'Asiento manual' },
  { codigo: 'AJUSTE_CONTABLE', etiqueta: 'Ajuste contable' },
  { codigo: 'REVERSION_ASIENTO', etiqueta: 'Reversión de asiento' },
  { codigo: 'CIERRE_EJERCICIO', etiqueta: 'Cierre de ejercicio' },
  { codigo: 'COMPROBANTE_PROVEEDOR', etiqueta: 'Comprobante de proveedor' },
  { codigo: 'PAGO_PROVEEDOR', etiqueta: 'Pago a proveedor' },
  { codigo: 'VENTA', etiqueta: 'Venta / Comprobante venta' },
  { codigo: 'COBRANZA_CLIENTE', etiqueta: 'Cobranza de cliente' },
  { codigo: 'INGRESO_TESORERIA', etiqueta: 'Ingreso de tesorería' },
  { codigo: 'EGRESO_TESORERIA', etiqueta: 'Egreso de tesorería' },
  { codigo: 'TRANSFERENCIA_BANCARIA', etiqueta: 'Transferencia bancaria' },
  { codigo: 'COMISION_BANCARIA', etiqueta: 'Comisión bancaria' },
  { codigo: 'RENDICION_FONDO_FIJO', etiqueta: 'Rendición de fondo fijo' },
];

export const MONEDAS_ASIENTO: readonly string[] = ['PEN', 'USD', 'EUR'];

export interface LineaEditorAsiento {
  cuentaContableId: number | null;
  centroCostoId: number | null;
  sucursalId: number | null;
  debe: number;
  haber: number;
  referencia: string;
}

export interface ResultadoValidacionAsiento {
  valido: boolean;
  errores: string[];
  totalDebe: number;
  totalHaber: number;
  cuadrado: boolean;
}

/** Redondea montos monetarios a 2 decimales evitando imprecisión binaria. */
export function redondearDosDecimales(valor: number): number {
  const num = Number.isFinite(valor) ? valor : 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

/** Convierte ISO yyyy-MM-dd (o DateTime ISO) a dd/MM/yyyy sin desfase de zona horaria. */
export function formatearFechaPeru(fechaIso: string | null | undefined): string {
  if (!fechaIso) return '—';
  const soloFecha = fechaIso.split('T')[0];
  const partes = soloFecha.split('-');
  if (partes.length === 3 && partes[0].length === 4) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return fechaIso;
}

/** Normaliza fecha ISO a yyyy-MM-dd para inputs type="date". */
export function aFechaInputIso(fecha: string | null | undefined): string {
  if (!fecha) return '';
  return fecha.split('T')[0];
}

/** Obtiene los meses válidos '01'..'12' para selectors y filtros YYYY-MM. */
export const MESES_CONTABLES: readonly { valor: string; etiqueta: string }[] = [
  { valor: '01', etiqueta: '01 - Enero' },
  { valor: '02', etiqueta: '02 - Febrero' },
  { valor: '03', etiqueta: '03 - Marzo' },
  { valor: '04', etiqueta: '04 - Abril' },
  { valor: '05', etiqueta: '05 - Mayo' },
  { valor: '06', etiqueta: '06 - Junio' },
  { valor: '07', etiqueta: '07 - Julio' },
  { valor: '08', etiqueta: '08 - Agosto' },
  { valor: '09', etiqueta: '09 - Setiembre' },
  { valor: '10', etiqueta: '10 - Octubre' },
  { valor: '11', etiqueta: '11 - Noviembre' },
  { valor: '12', etiqueta: '12 - Diciembre' },
];

/** Extrae detalles del asiento soportando variantes de propiedad del contrato. */
export function obtenerLineasAsiento(
  asiento: Partial<AsientoContableConsultaDto> | null | undefined,
): LineaAsientoContableDto[] {
  if (!asiento) return [];
  return asiento.detalles ?? asiento.lineas ?? asiento.asientoContableDetalles ?? [];
}

/** Etiqueta legible para el tipo de operación del asiento. */
export function etiquetaTipoOperacion(codigo: string | null | undefined): string {
  if (!codigo) return '—';
  const encontrada = TIPOS_OPERACION_FILTRO.find((t) => t.codigo === codigo);
  return encontrada ? encontrada.etiqueta : codigo;
}

/** Determina si la cuenta contable es seleccionable para movimientos manuales. */
export function esCuentaMovimientoActiva(cuenta: CuentaContableDto): boolean {
  const habilitada = cuenta.habilitado !== false;
  const estadoOk = !cuenta.estado || cuenta.estado.toUpperCase() === 'ACTIVA';
  return Boolean(cuenta.permiteMovimiento && habilitada && estadoOk);
}

/** Determina si una cuenta contable exige centro de costo según el Backend. */
export function cuentaRequiereCentroCosto(cuenta: CuentaContableDto | null | undefined): boolean {
  if (!cuenta) return false;
  return Boolean(cuenta.requiereCentroCosto);
}

/** Busca el período contable correspondiente a una fecha ISO yyyy-MM-dd. */
export function obtenerPeriodoParaFecha(
  fechaIso: string | null | undefined,
  periodos: readonly PeriodoContableDto[],
): PeriodoContableDto | null {
  if (!fechaIso) return null;
  const soloFecha = aFechaInputIso(fechaIso);
  const partes = soloFecha.split('-');
  if (partes.length !== 3) return null;

  const anio = Number(partes[0]);
  const mes = Number(partes[1]);
  if (!Number.isFinite(anio) || !Number.isFinite(mes)) return null;

  return periodos.find((p) => p.anio === anio && p.mes === mes) ?? null;
}

/** Verifica si existe un período contable Abierto para la fecha indicada. */
export function esPeriodoAbiertoParaFecha(
  fechaIso: string | null | undefined,
  periodos: readonly PeriodoContableDto[],
): boolean {
  const periodo = obtenerPeriodoParaFecha(fechaIso, periodos);
  return Boolean(periodo && periodo.estado === 'Abierto');
}

/** Determina si el usuario tiene algún rol válido de escritura en asientos manuales. */
export function tieneRolEscrituraAsientos(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  const permitidos = new Set<string>(MATRIZ_ACCESO_FASE4B.ASIENTOS_ESCRITURA);
  if (modoDesarrollo) permitidos.add(ROL_GENERAL_PRUEBAS);
  return roles.some((r) => permitidos.has(r));
}

/** Determina si el usuario puede contabilizar CIERRE_EJERCICIO (exclusivo CONTADOR_GENERAL). */
export function puedeContabilizarCierreEjercicio(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  const permitidos = new Set<string>(MATRIZ_ACCESO_FASE4B.ASIENTOS_CIERRE_CONTABILIZAR);
  if (modoDesarrollo) permitidos.add(ROL_GENERAL_PRUEBAS);
  return roles.some((r) => permitidos.has(r));
}

/** Un asiento solo puede editarse cuando es manual o ajuste, está Propuesto y el usuario escribe. */
export function puedeEditarAsiento(
  asiento: Partial<AsientoContableConsultaDto> | null | undefined,
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  if (!asiento || !tieneRolEscrituraAsientos(roles, modoDesarrollo)) {
    return false;
  }
  const esTipoEditable =
    asiento.tipoOperacionCodigo === 'ASIENTO_MANUAL' ||
    asiento.tipoOperacionCodigo === 'AJUSTE_CONTABLE';
  return esTipoEditable && asiento.estado === 'Propuesto';
}

/** Determina si el asiento en estado Propuesto puede contabilizarse según el rol del usuario. */
export function puedeContabilizarAsiento(
  asiento: Partial<AsientoContableConsultaDto> | null | undefined,
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  if (!asiento || asiento.estado !== 'Propuesto') {
    return false;
  }
  if (!tieneRolEscrituraAsientos(roles, modoDesarrollo)) {
    return false;
  }
  if (asiento.tipoOperacionCodigo === 'CIERRE_EJERCICIO') {
    return puedeContabilizarCierreEjercicio(roles, modoDesarrollo);
  }
  return true;
}

/** Solo se reversa un asiento Contabilizado que aún no tenga asiento de reversión ni sea anulado. */
export function puedeReversarAsiento(
  asiento: Partial<AsientoContableConsultaDto> | null | undefined,
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  if (!asiento || !tieneRolEscrituraAsientos(roles, modoDesarrollo)) {
    return false;
  }
  const yaReversado = Boolean(asiento.asientoReversionId || asiento.numeroAsientoReversion);
  return asiento.estado === 'Contabilizado' && !yaReversado;
}

/** Calcula totales y valida todas las reglas previas antes de enviar un asiento manual o ajuste. */
export function validarFormularioAsientoManual(params: {
  tipoOperacionCodigo: string;
  fechaContable: string;
  monedaCodigo: string;
  tipoCambio: number | null;
  glosa: string;
  lineas: readonly LineaEditorAsiento[];
  cuentas: readonly CuentaContableDto[];
  periodos: readonly PeriodoContableDto[];
  sucursalId?: number | null;
  requiereSucursal?: boolean;
}): ResultadoValidacionAsiento {
  const errores: string[] = [];

  if (
    params.tipoOperacionCodigo !== 'ASIENTO_MANUAL' &&
    params.tipoOperacionCodigo !== 'AJUSTE_CONTABLE'
  ) {
    errores.push('Selecciona un tipo de operación válido (ASIENTO_MANUAL o AJUSTE_CONTABLE).');
  }

  if (!params.fechaContable?.trim()) {
    errores.push('Ingresa la fecha contable.');
  } else if (params.periodos.length > 0 && !esPeriodoAbiertoParaFecha(params.fechaContable, params.periodos)) {
    const periodo = obtenerPeriodoParaFecha(params.fechaContable, params.periodos);
    errores.push(
      periodo
        ? `El período ${String(periodo.mes).padStart(2, '0')}/${periodo.anio} está ${periodo.estado}; solo puedes registrar en períodos Abiertos.`
        : 'No existe un período contable Abierto para la fecha contable seleccionada.',
    );
  }

  const moneda = (params.monedaCodigo || '').trim().toUpperCase();
  if (!moneda) {
    errores.push('Selecciona una moneda.');
  } else if (moneda !== 'PEN') {
    const tc = Number(params.tipoCambio);
    if (!Number.isFinite(tc) || tc <= 0) {
      errores.push(`Ingresa un tipo de cambio mayor que cero para la moneda ${moneda}.`);
    }
  }

  if (params.requiereSucursal && (!params.sucursalId || params.sucursalId <= 0)) {
    errores.push('Selecciona la sucursal del asiento según tu alcance operativo.');
  }

  if (!params.glosa?.trim()) {
    errores.push('Ingresa la glosa del asiento.');
  }

  if (params.lineas.length < 2) {
    errores.push('El asiento debe tener al menos 2 líneas contables.');
  }

  let totalDebe = 0;
  let totalHaber = 0;

  params.lineas.forEach((linea, index) => {
    const numero = index + 1;
    const debe = redondearDosDecimales(Number(linea.debe) || 0);
    const haber = redondearDosDecimales(Number(linea.haber) || 0);
    totalDebe = redondearDosDecimales(totalDebe + debe);
    totalHaber = redondearDosDecimales(totalHaber + haber);

    if (!linea.cuentaContableId || linea.cuentaContableId <= 0) {
      errores.push(`Línea ${numero}: selecciona una cuenta contable.`);
    } else {
      const cuenta = params.cuentas.find((c) => c.cuentaContableId === linea.cuentaContableId);
      if (cuenta && !esCuentaMovimientoActiva(cuenta)) {
        errores.push(
          `Línea ${numero}: la cuenta ${cuenta.codigo} - ${cuenta.nombre} no permite movimiento o está inactiva.`,
        );
      }
      if (cuenta && cuentaRequiereCentroCosto(cuenta) && (!linea.centroCostoId || linea.centroCostoId <= 0)) {
        errores.push(
          `Línea ${numero}: la cuenta ${cuenta.codigo} - ${cuenta.nombre} requiere centro de costo obligatorio.`,
        );
      }
    }

    if (debe < 0 || haber < 0) {
      errores.push(`Línea ${numero}: Debe y Haber no pueden ser negativos.`);
    } else if ((debe > 0 && haber > 0) || (debe === 0 && haber === 0)) {
      errores.push(`Línea ${numero}: ingresa monto en Debe o en Haber, pero no en ambos ni en cero.`);
    }
  });

  const cuadrado = totalDebe > 0 && totalDebe === totalHaber;
  if (totalDebe <= 0 || totalHaber <= 0) {
    errores.push('Los totales de Debe y Haber deben ser mayores que cero.');
  } else if (totalDebe !== totalHaber) {
    errores.push(
      `El asiento no está cuadrado: Debe (${totalDebe.toFixed(2)}) debe ser igual a Haber (${totalHaber.toFixed(2)}).`,
    );
  }

  return {
    valido: errores.length === 0,
    errores,
    totalDebe,
    totalHaber,
    cuadrado,
  };
}

/** Convierte líneas editables al payload exacto esperado por POST/PUT /api/asientos-contables/manual. */
export function mapearLineasParaPayload(
  lineas: readonly LineaEditorAsiento[],
  sucursalCabeceraId: number | null,
): LineaAsientoManualDto[] {
  return lineas.map((l) => ({
    cuentaContableId: Number(l.cuentaContableId),
    centroCostoId: l.centroCostoId ? Number(l.centroCostoId) : null,
    sucursalId: l.sucursalId ?? sucursalCabeceraId ?? null,
    debe: redondearDosDecimales(Number(l.debe) || 0),
    haber: redondearDosDecimales(Number(l.haber) || 0),
    referencia: l.referencia?.trim() ? l.referencia.trim() : null,
  }));
}
