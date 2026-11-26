import { isDevMode } from '@angular/core';
import {
  MATRIZ_ACCESO_FASE4C,
  ROL_GENERAL_PRUEBAS,
} from '../../core/config/acceso.config';
import {
  AsientoContableConsultaDto,
  EstadoPeriodoContable,
  PeriodoContableDto,
  PrevalidacionCierrePeriodoDto,
} from '../../core/models/finanzas';
import { puedeContabilizarCierreEjercicio } from './asientos-manuales.util';

export const NOMBRES_MESES_PERU: readonly { mes: number; codigo: string; nombre: string }[] = [
  { mes: 1, codigo: '01', nombre: 'Enero' },
  { mes: 2, codigo: '02', nombre: 'Febrero' },
  { mes: 3, codigo: '03', nombre: 'Marzo' },
  { mes: 4, codigo: '04', nombre: 'Abril' },
  { mes: 5, codigo: '05', nombre: 'Mayo' },
  { mes: 6, codigo: '06', nombre: 'Junio' },
  { mes: 7, codigo: '07', nombre: 'Julio' },
  { mes: 8, codigo: '08', nombre: 'Agosto' },
  { mes: 9, codigo: '09', nombre: 'Setiembre' },
  { mes: 10, codigo: '10', nombre: 'Octubre' },
  { mes: 11, codigo: '11', nombre: 'Noviembre' },
  { mes: 12, codigo: '12', nombre: 'Diciembre' },
];

export const ESTADOS_PERIODO_FILTRO: readonly EstadoPeriodoContable[] = ['Abierto', 'Cerrado'];

export const LONGITUD_MIN_MOTIVO_REAPERTURA = 10;
export const LONGITUD_MAX_MOTIVO_REAPERTURA = 500;

export interface FiltrosPeriodosContables {
  ejercicio?: number | null;
  mes?: number | null;
  estado?: string | null;
}

export interface ResultadoValidacionMotivoReapertura {
  valido: boolean;
  motivoNormalizado: string;
  longitud: number;
  error?: string;
}

export interface ResumenPrecondicionesCierreAnual {
  anio: number;
  totalPeriodos: number;
  periodosAbiertos: PeriodoContableDto[];
  todosCerrados: boolean;
  mensajeEstado: string;
}

/** Formatea el período como "MM/YYYY · Mes". */
export function formatearPeriodoContable(anio: number, mes: number): string {
  const mesCod = String(mes).padStart(2, '0');
  const encontrado = NOMBRES_MESES_PERU.find((m) => m.mes === mes);
  return encontrado ? `${mesCod}/${anio} · ${encontrado.nombre}` : `${mesCod}/${anio}`;
}

/** Formatea fecha/hora ISO en formato peruano dd/MM/yyyy HH:mm (o dd/MM/yyyy si solo viene fecha). */
export function formatearFechaHoraPeru(fechaIso: string | null | undefined): string {
  if (!fechaIso) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(fechaIso.trim())) {
    const [a, m, d] = fechaIso.trim().split('-');
    return `${d}/${m}/${a}`;
  }
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return fechaIso;
  }
  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const anio = fecha.getFullYear();
  const hh = String(fecha.getHours()).padStart(2, '0');
  const mm = String(fecha.getMinutes()).padStart(2, '0');
  return `${dia}/${mes}/${anio} ${hh}:${mm}`;
}

/** Calcula la fecha yyyy-MM-dd del último día calendario del período indicado. */
export function obtenerUltimoDiaMesIso(anio: number, mes: number): string {
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
}

/** Valida si una fecha yyyy-MM-dd pertenece al año y mes del período contable. */
export function fechaPerteneceAPeriodo(
  fechaIso: string | null | undefined,
  anio: number,
  mes: number,
): boolean {
  if (!fechaIso?.trim()) return false;
  const partes = fechaIso.trim().split('T')[0].split('-');
  if (partes.length !== 3) return false;
  return Number(partes[0]) === anio && Number(partes[1]) === mes;
}

/** Normaliza espacios múltiples y valida motivo de reapertura (10 a 500 caracteres). */
export function validarMotivoReapertura(
  motivo: string | null | undefined,
): ResultadoValidacionMotivoReapertura {
  const motivoNormalizado = (motivo ?? '').trim().replace(/\s+/g, ' ');
  const longitud = motivoNormalizado.length;

  if (longitud < LONGITUD_MIN_MOTIVO_REAPERTURA) {
    return {
      valido: false,
      motivoNormalizado,
      longitud,
      error: `El motivo de reapertura es obligatorio y debe tener al menos ${LONGITUD_MIN_MOTIVO_REAPERTURA} caracteres (actual: ${longitud}).`,
    };
  }

  if (longitud > LONGITUD_MAX_MOTIVO_REAPERTURA) {
    return {
      valido: false,
      motivoNormalizado,
      longitud,
      error: `El motivo de reapertura no puede exceder los ${LONGITUD_MAX_MOTIVO_REAPERTURA} caracteres.`,
    };
  }

  return { valido: true, motivoNormalizado, longitud };
}

/** Filtra períodos por ejercicio, mes y estado sin mutar la colección original. */
export function filtrarPeriodosContables(
  periodos: readonly PeriodoContableDto[],
  filtros: FiltrosPeriodosContables,
): PeriodoContableDto[] {
  return periodos.filter((p) => {
    if (filtros.ejercicio && p.anio !== Number(filtros.ejercicio)) {
      return false;
    }
    if (filtros.mes && p.mes !== Number(filtros.mes)) {
      return false;
    }
    if (filtros.estado && p.estado !== filtros.estado) {
      return false;
    }
    return true;
  });
}

/** Evalúa visualmente las precondiciones de períodos cerrados para un ejercicio anual. */
export function evaluarPrecondicionesCierreAnual(
  anio: number,
  periodos: readonly PeriodoContableDto[],
): ResumenPrecondicionesCierreAnual {
  const delAnio = periodos.filter((p) => p.habilitado !== false && p.anio === anio);
  const periodosAbiertos = delAnio.filter((p) => p.estado === 'Abierto');

  if (delAnio.length === 0) {
    return {
      anio,
      totalPeriodos: 0,
      periodosAbiertos: [],
      todosCerrados: false,
      mensajeEstado: `No existen períodos contables registrados para el ejercicio ${anio}.`,
    };
  }

  if (periodosAbiertos.length > 0) {
    const etiquetas = periodosAbiertos
      .map((p) => `${p.anio}-${String(p.mes).padStart(2, '0')}`)
      .join(', ');
    return {
      anio,
      totalPeriodos: delAnio.length,
      periodosAbiertos,
      todosCerrados: false,
      mensajeEstado: `Existen períodos abiertos en ${anio} (${etiquetas}). Deben estar cerrados antes de generar el asiento de cierre anual.`,
    };
  }

  return {
    anio,
    totalPeriodos: delAnio.length,
    periodosAbiertos: [],
    todosCerrados: true,
    mensajeEstado: `Todos los períodos registrados de ${anio} (${delAnio.length}) están cerrados.`,
  };
}

function usuarioTieneAlgunRol(
  rolesUsuario: readonly string[],
  permitidosBase: readonly string[],
  modoDesarrollo: boolean,
): boolean {
  const conjunto = new Set<string>(permitidosBase);
  if (modoDesarrollo) conjunto.add(ROL_GENERAL_PRUEBAS);
  return rolesUsuario.some((r) => conjunto.has(r));
}

export function puedeCrearPeriodoContable(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  return usuarioTieneAlgunRol(roles, MATRIZ_ACCESO_FASE4C.PERIODOS_CREACION, modoDesarrollo);
}

export function tieneRolCierrePeriodo(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  return usuarioTieneAlgunRol(roles, MATRIZ_ACCESO_FASE4C.PERIODOS_CIERRE, modoDesarrollo);
}

export function puedeCerrarPeriodoContable(
  periodo: PeriodoContableDto | null | undefined,
  roles: readonly string[],
  prevalidacion: PrevalidacionCierrePeriodoDto | null | undefined,
  modoDesarrollo = isDevMode(),
): boolean {
  if (!periodo || periodo.estado !== 'Abierto' || periodo.habilitado === false) {
    return false;
  }
  if (!tieneRolCierrePeriodo(roles, modoDesarrollo)) {
    return false;
  }
  if (!prevalidacion || prevalidacion.periodoContableId !== periodo.periodoContableId) {
    return false;
  }
  return prevalidacion.puedeCerrar === true;
}

export function tieneRolReaperturaPeriodo(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  return usuarioTieneAlgunRol(roles, MATRIZ_ACCESO_FASE4C.PERIODOS_REAPERTURA, modoDesarrollo);
}

export function puedeReabrirPeriodoContable(
  periodo: PeriodoContableDto | null | undefined,
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  if (!periodo || periodo.estado !== 'Cerrado' || periodo.habilitado === false) {
    return false;
  }
  return tieneRolReaperturaPeriodo(roles, modoDesarrollo);
}

export function puedeEjecutarCierreAnual(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  return usuarioTieneAlgunRol(roles, MATRIZ_ACCESO_FASE4C.CIERRE_ANUAL, modoDesarrollo);
}

export function puedeContabilizarAsientoCierreAnual(
  asiento: Partial<AsientoContableConsultaDto> | null | undefined,
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  if (!asiento || asiento.estado !== 'Propuesto') {
    return false;
  }
  return puedeContabilizarCierreEjercicio(roles, modoDesarrollo);
}
