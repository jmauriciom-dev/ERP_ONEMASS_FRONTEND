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
}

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
