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
  rowVersion: string;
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
