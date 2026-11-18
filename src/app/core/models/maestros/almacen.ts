// Contratos del mantenimiento de Almacenes.
// Fuente: ERP_ONEMASS_BACKEND/Models/DTOs/Inventario/AlmacenDtos.cs
// El Backend NO expone RowVersion para Almacén.

/** GET /api/almacenes, GET /api/almacenes/{id}, respuesta de POST y PUT */
export interface AlmacenDto {
  id: number;
  codigo: string;
  nombre: string;
  tipoAlmacen: string;
  direccion: string;
  ubigeo: string;
  tiendaId: number | null;
  capacidadTotalM3: number;
  activo: boolean;
  totalZonas: number;
  totalUbicaciones: number;
  sucursalId: number | null;
  sucursalCodigo: string | null;
  sucursalNombre: string | null;
  tipoSucursal: string | null;
}

/** POST /api/almacenes y PUT /api/almacenes/{id} (DTO completo, no parcial) */
export interface AlmacenGuardarDto {
  codigo: string;
  nombre: string;
  tipoAlmacen: string;
  direccion: string;
  ubigeo: string;
  tiendaId: number | null;
  sucursalId: number | null;
  capacidadTotalM3: number;
  activo: boolean;
}

/** Query params opcionales de GET /api/almacenes */
export interface FiltrosAlmacen {
  soloActivos?: boolean;
  sucursalId?: number | null;
}
