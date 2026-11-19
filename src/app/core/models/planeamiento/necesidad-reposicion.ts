// NecesidadReposicionDto (solo lectura)
export interface NecesidadReposicion {
  id: number;
  productoId: number;
  productoSku: string;
  producto: string;
  almacenId: number;
  almacen: string;
  claseId: number;
  clase: string;
  horizonteDias: number;
  demandaHorizonte: number;
  stockDisponible: number;
  stockEnTransito: number;
  stockMinimo: number;
  stockProyectado: number;
  necesidadNeta: number;
  requiereReposicion: boolean;
}

// NecesidadReposicionResumenDto
export interface NecesidadReposicionResumen {
  totalFilas: number;
  requierenReposicion: number;
  necesidadNetaTotal: number;
  horizonteDias: number;
  politicaStockId: number;
  politicaVersion: number;
  fechaCalculo: string | null;
}

export interface AlmacenNecesidad {
  id: number;
  nombre: string;
}

// Cuerpo que envía el frontend (CalcularNecesidadesDto)
export interface CalcularNecesidades {
  cicloPlaneamientoId: number;
  horizonteDias: number;
  incluirOrdenesCompra: boolean;
}
