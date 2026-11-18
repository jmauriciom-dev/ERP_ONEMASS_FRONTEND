// Contratos del maestro de Sucursales.
// Fuente: ERP_ONEMASS_BACKEND/Models/DTOs/Maestros/SucursalDtos.cs
// (System.Text.Json serializa en camelCase).

export type TipoSucursal = 'TIENDA' | 'CEDI' | 'ADMINISTRATIVA';

export const TIPOS_SUCURSAL: readonly TipoSucursal[] = ['TIENDA', 'CEDI', 'ADMINISTRATIVA'];

/** GET /api/sucursales → SucursalListaDto[] */
export interface SucursalListaDto {
  id: number;
  codigo: string;
  nombre: string;
  tipoSucursal: TipoSucursal;
  codigoEstablecimientoSunat: string | null;
  direccion: string;
  ubigeo: string;
  telefono: string | null;
  centroCostoId: number | null;
  centroCostoCodigo: string | null;
  centroCostoNombre: string | null;
  cantidadAlmacenes: number;
  activo: boolean;
  habilitado: boolean;
  /** Base64 */
  rowVersion: string;
}

/** GET /api/sucursales/{id}/almacenes → SucursalAlmacenDto[] */
export interface SucursalAlmacenDto {
  almacenId: number;
  codigo: string;
  nombre: string;
  tipoAlmacen: string;
  direccion: string;
  ubigeo: string;
  capacidadTotalM3: number;
  activo: boolean;
  habilitado: boolean;
  /** Base64 */
  rowVersion: string;
}

/** GET /api/sucursales/{id}, respuesta de POST y PUT */
export interface SucursalDetalleDto {
  id: number;
  codigo: string;
  nombre: string;
  tipoSucursal: TipoSucursal;
  codigoEstablecimientoSunat: string | null;
  direccion: string;
  ubigeo: string;
  telefono: string | null;
  centroCostoId: number | null;
  centroCostoCodigo: string | null;
  centroCostoNombre: string | null;
  activo: boolean;
  habilitado: boolean;
  /** Fecha ISO */
  fechaCreacion: string;
  creadoPorUsuarioId: number | null;
  /** Fecha ISO */
  fechaModificacion: string | null;
  modificadoPorUsuarioId: number | null;
  /** Base64 */
  rowVersion: string;
  almacenes: SucursalAlmacenDto[];
}

/** POST /api/sucursales */
export interface CrearSucursalDto {
  codigo: string;
  nombre: string;
  tipoSucursal: TipoSucursal;
  codigoEstablecimientoSunat: string | null;
  direccion: string;
  ubigeo: string;
  telefono: string | null;
  centroCostoId: number | null;
  activo: boolean;
}

/** PUT /api/sucursales/{id} — RowVersion obligatorio en el body */
export interface ActualizarSucursalDto {
  codigo: string | null;
  nombre: string;
  tipoSucursal: TipoSucursal;
  codigoEstablecimientoSunat: string | null;
  direccion: string;
  ubigeo: string;
  telefono: string | null;
  centroCostoId: number | null;
  activo: boolean;
  /** Base64 */
  rowVersion: string;
}

/** GET /api/catalogos/sucursales → SucursalCatalogoDto[] (solo activas y habilitadas) */
export interface SucursalCatalogoDto {
  id: number;
  codigo: string;
  nombre: string;
  tipoSucursal: TipoSucursal;
  activo: boolean;
}

/** Query params opcionales de GET /api/sucursales */
export interface FiltrosSucursal {
  tipoSucursal?: TipoSucursal | null;
  soloActivas?: boolean;
  incluirDeshabilitadas?: boolean;
}
