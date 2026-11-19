/**
 * Modelos para Maestros Bancarios (Entidades Bancarias y Cuentas Bancarias) según contrato API de Finanzas.
 */

export interface EntidadBancariaDto {
  entidadBancariaId: number;
  codigo: string;
  nombre: string;
  ruc?: string;
  paisCodigo?: string;
  habilitado: boolean;
  rowVersion: string;
}

export interface EntidadBancariaCrearDto {
  codigo: string;
  nombre: string;
  ruc?: string;
  paisCodigo?: string;
}

export interface EntidadBancariaEditarDto {
  codigo: string;
  nombre: string;
  ruc?: string;
  paisCodigo?: string;
  rowVersion: string;
}

export interface EntidadBancariaEstadoDto {
  habilitado: boolean;
  rowVersion: string;
}

export interface CuentaBancariaDto {
  cuentaBancariaId: number;
  entidadBancariaId: number;
  entidadBancariaNombre?: string;
  numeroCuentaEnmascarado: string;
  cciEnmascarado?: string;
  tipoCuentaCodigo: string;
  monedaCodigo: string;
  sucursalId?: number | null;
  habilitado: boolean;
  rowVersion: string;
}

export interface CuentaBancariaCrearDto {
  entidadBancariaId: number;
  numeroCuenta: string;
  tipoCuentaCodigo: string;
  monedaCodigo: string;
  cci?: string;
  sucursalId?: number | null;
}

export interface CuentaBancariaEditarDto {
  entidadBancariaId: number;
  numeroCuenta: string;
  tipoCuentaCodigo: string;
  monedaCodigo: string;
  cci?: string;
  sucursalId?: number | null;
  rowVersion: string;
}

export interface CuentaBancariaEstadoDto {
  habilitado: boolean;
  rowVersion: string;
}
