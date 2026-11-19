export interface UsuarioSucursalAsignacionDto {
  id: number;
  usuarioId: number;
  sucursalId: number;
  sucursalCodigo: string;
  sucursalNombre: string;
  tipoSucursal: string;
  esPrincipal: boolean;
  puedeConsultar: boolean;
  puedeOperar: boolean;
  fechaInicio: string;
  fechaFin: string | null;
  habilitado: boolean;
  rowVersion: string;
}

export interface UsuarioSucursalesAdminDto {
  usuarioId: number;
  correo: string;
  nombre: string;
  apellidos: string;
  estado: string;
  habilitado: boolean;
  roles: string[];
  rowVersionUsuario: string;
  asignaciones: UsuarioSucursalAsignacionDto[];
}

export interface ActualizarUsuarioSucursalItemDto {
  sucursalId: number;
  esPrincipal: boolean;
  puedeConsultar: boolean;
  puedeOperar: boolean;
  fechaInicio: string;
  fechaFin: string | null;
  habilitado: boolean;
}

export interface ActualizarUsuarioSucursalesDto {
  rowVersionUsuario: string;
  asignaciones: ActualizarUsuarioSucursalItemDto[];
}
