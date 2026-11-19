export interface SucursalAutorizadaDto {
  sucursalId: number;
  codigo: string;
  nombre: string;
  tipoSucursal: string;
  esPrincipal: boolean;
  puedeConsultar: boolean;
  puedeOperar: boolean;
}

export interface AlcanceSucursalUsuarioDto {
  usuarioId: number;
  alcanceGlobalConsulta: boolean;
  alcanceGlobalOperacion: boolean;
  puedeCambiarSucursal: boolean;
  sucursalPrincipalId: number | null;
  sucursales: SucursalAutorizadaDto[];
}

export interface SucursalActivaGuardada {
  usuarioId: number;
  sucursalId: number;
}
