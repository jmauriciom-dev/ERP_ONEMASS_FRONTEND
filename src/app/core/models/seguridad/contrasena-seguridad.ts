export interface RestablecerContrasenaAdminDto {
  nuevaContrasena: string;
  confirmarContrasena: string;
  debeCambiarContrasena: boolean;
  cerrarSesiones: boolean;
  motivo?: string;
  rowVersionUsuario?: string;
}

export interface RestablecerContrasenaAdminRespuestaDto {
  usuarioId: number;
  usuarioName: string;
  correo: string;
  debeCambiarPassword: boolean;
  requiereCambioContrasena: boolean;
  passwordActualizadaEnUtc: string;
  fechaModificacionUtc: string;
  modificadoPorUsuarioId: number;
  cerrarSesionesSolicitado: boolean;
  sesionesRevocadas: number;
  rowVersionUsuario: string;
  mensaje: string;
}

export interface CambiarContrasenaObligatorioDto {
  nuevaContrasena: string;
  confirmarContrasena: string;
}

export interface CambiarContrasenaObligatorioRespuestaDto {
  usuarioId: number;
  correo: string;
  debeCambiarPassword: boolean;
  requiereCambioContrasena: boolean;
  passwordActualizadaEnUtc: string;
  fechaModificacionUtc: string;
  otrasSesionesRevocadas: number;
  mensaje: string;
}

export interface ErrorCambioContrasenaObligatorioDto {
  codigo: 'CAMBIO_CONTRASENA_OBLIGATORIO';
  mensaje: string;
  requiereCambioContrasena: true;
}
