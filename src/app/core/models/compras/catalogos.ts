import { SucursalCatalogoDto } from '../maestros/sucursal';

export interface ProductoCatalogo {
  id: number;
  sku: string;
  nombre: string;
  tipoCatalogo: 'MATERIAL' | 'ACTIVO';
  unidad: string | null;
  pesoKg: number;
}

export interface AlmacenCatalogo {
  id: number;
  codigo: string;
  nombre: string;
  tipoAlmacen: string;
  direccion: string;
  // Fase 1 multisucursal: opcionales y nulos para almacenes sin sucursal.
  sucursalId?: number | null;
  sucursalCodigo?: string | null;
  sucursalNombre?: string | null;
  tipoSucursal?: string | null;
}

/** GET /api/catalogos/sucursales (solo sucursales activas y habilitadas, ordenadas por nombre). */
export type SucursalCatalogo = SucursalCatalogoDto;

export interface VehiculoCatalogo {
  id: number;
  placa: string;
  marca: string;
  modelo: string;
  tipoVehiculo: string;
  capacidadKg: number;
  esRefrigerado: boolean;
  estado: string;
}

export interface ConductorCatalogo {
  id: number;
  nombreCompleto: string;
  numeroLicencia: string;
  categoriaLicencia: string;
  fechaVencimientoLicencia: string;
  estado: string;
}

export interface RutaCatalogo {
  id: number;
  codigo: string;
  nombre: string;
  origen: string;
  destino: string;
  tiempoEstimadoMinutos: number | null;
  estado: string;
}
