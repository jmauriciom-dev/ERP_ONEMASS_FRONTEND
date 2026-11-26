import { AsientoContableConsultaDto } from './asiento-contable';

/**
 * Modelos para Maestros Contables (Cuentas Contables, Periodos Contables, Parametrizaciones Contables)
 * según contrato API de Finanzas.
 */

export type NaturalezaCuentaContable = 'DEUDORA' | 'ACREEDORA';

export interface CuentaContableDto {
  cuentaContableId: number;
  codigo: string;
  nombre: string;
  naturalezaCodigo: NaturalezaCuentaContable;
  permiteMovimiento: boolean;
  habilitado: boolean;
  requiereTercero?: boolean;
  requiereCentroCosto?: boolean;
  requiereSucursal?: boolean;
  requiereDocumento?: boolean;
  monedaPermitida?: string | null;
  estado?: string;
  rowVersion: string;
}

export interface CuentaContableCrearDto {
  codigo: string;
  nombre: string;
  naturalezaCodigo: NaturalezaCuentaContable;
  permiteMovimiento: boolean;
}

export interface CuentaContableEditarDto {
  codigo: string;
  nombre: string;
  naturalezaCodigo: NaturalezaCuentaContable;
  permiteMovimiento: boolean;
  rowVersion: string;
}

export interface CuentaContableEstadoDto {
  habilitado: boolean;
  rowVersion: string;
}

export type EstadoPeriodoContable = 'Abierto' | 'Cerrado';

export interface PeriodoContableDto {
  periodoContableId: number;
  anio: number;
  mes: number;
  estado: EstadoPeriodoContable;
  fechaCierre?: string | null;
  fechaReapertura?: string | null;
  habilitado?: boolean;
  cerradoPorUsuarioId?: number | null;
  cerradoPor?: string | null;
  rowVersion: string;
}

export interface CerrarPeriodoContableDto {
  rowVersion: string;
  fechaCierre?: string | null;
}

export interface ReabrirPeriodoContableDto {
  motivo: string;
  rowVersion: string;
}

export interface PrevalidacionCierreItemDto {
  codigo: string;
  descripcion: string;
  cantidad: number;
  detalles: string[];
}

export interface BalanceResumenPrevalidacionDto {
  totalMovimientoDebe: number;
  totalMovimientoHaber: number;
  totalSaldoFinalDebe: number;
  totalSaldoFinalHaber: number;
  cuadraMovimientos: boolean;
  cuadraSaldos: boolean;
}

export interface PrevalidacionCierrePeriodoDto {
  periodoContableId: number;
  anio: number;
  mes: number;
  estadoActual: string;
  asientosPropuestosPendientes: number;
  sesionesCajaAbiertas: number;
  conciliacionesBancariasNoCerradas: number;
  balanceComprobacion: BalanceResumenPrevalidacionDto;
  cuadraMovimientos: boolean;
  cuadraSaldos: boolean;
  bloqueos: PrevalidacionCierreItemDto[];
  advertencias: string[];
  puedeCerrar: boolean;
}

export interface PeriodoContableHistorialDto {
  periodoContableHistorialId: number;
  accion: string;
  estadoAnterior: string;
  estadoNuevo: string;
  motivo?: string | null;
  fechaEvento: string;
  usuarioId: number;
}

export interface OperacionPeriodoContableRespuestaDto {
  tipoResultado: 'CERRADO' | 'EXISTENTE' | 'REABIERTO' | string;
  mensaje: string;
  periodo: PeriodoContableDto;
  prevalidacion?: PrevalidacionCierrePeriodoDto | null;
  ultimoEvento?: PeriodoContableHistorialDto | null;
}

export interface AsientoCierreEjercicioRespuestaDto {
  tipoResultado: 'CREADO' | 'EXISTENTE' | string;
  mensaje: string;
  anio: number;
  totalIngresos: number;
  totalGastos: number;
  resultadoEjercicio: number;
  cuentaResultadoCodigo: string;
  cuentaAcumuladaCodigo: string;
  asiento: AsientoContableConsultaDto;
}

export interface PeriodoContableCrearDto {
  anio: number;
  mes: number;
  estado: 'Abierto';
}

export interface PeriodoContableEstadoDto {
  estado: EstadoPeriodoContable;
  rowVersion: string;
}

export interface ParametrizacionContableDto {
  parametrizacionContableId: number;
  tipoOperacionCodigo: string;
  tipoMovimientoCodigo: string | null;
  cuentaDebeId: number;
  cuentaDebeCodigo?: string;
  cuentaDebeNombre?: string;
  cuentaHaberId: number;
  cuentaHaberCodigo?: string;
  cuentaHaberNombre?: string;
  centroCostoId: number | null;
  monedaCodigo: string;
  fechaInicio: string;
  fechaFin: string | null;
  habilitado: boolean;
  rowVersion: string;
}

export interface ParametrizacionContableCrearDto {
  tipoOperacionCodigo: string;
  tipoMovimientoCodigo?: string | null;
  cuentaDebeId: number;
  cuentaHaberId: number;
  centroCostoId?: number | null;
  monedaCodigo: string;
  fechaInicio: string;
  fechaFin?: string | null;
}

export interface ParametrizacionContableEditarDto {
  tipoOperacionCodigo: string;
  tipoMovimientoCodigo?: string | null;
  cuentaDebeId: number;
  cuentaHaberId: number;
  centroCostoId?: number | null;
  monedaCodigo: string;
  fechaInicio: string;
  fechaFin?: string | null;
  rowVersion: string;
}

export interface ParametrizacionContableEstadoDto {
  habilitado: boolean;
  rowVersion: string;
}
