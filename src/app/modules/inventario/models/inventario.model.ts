export interface MovimientoKardex {
  id: number;
  fecha: string;
  docRef: string;
  sku: string;
  descripcion: string;
  tipo: 'INGRESO' | 'SALIDA' | string;
  tipoMovimientoFormal?: string;
  precio?: number;
  zona?: string;
  lote?: string;
  vencimiento?: string;
  stockActual: number;
  estado?: string;
  // Columnas del Kardex Valorizado (NIC 2 - Costo Promedio Ponderado)
  saldoInicialCant: number;
  saldoInicialSoles: number;
  cantidadMovimiento: number;
  costoUnitario: number;
  costoTotalMovimiento: number;
  saldoFinalCant: number;
  saldoFinalSoles: number;
}

export interface RegistroUbicacionRequest {
  ordenCompra: string;
  sku: string;
  cantidad: number;
  costoUnitario: number;
  lote: string;
  vencimiento: string;
  zona: string;
}

export interface ItemMermaDiferencia {
  sku: string;
  descripcion: string;
  precio: number;
  conteoFisico: number;
  diferencia: number;
}

export interface RegularizarMermaRequest {
  tipoMerma: string;
  observaciones: string;
  itemsConDiferencia: ItemMermaDiferencia[];
}

export interface UbicarLineaDto {
  ordenIngresoDetalleId: number;
  ubicacionAnaquelId: number;
}

export interface UbicarOrdenIngresoDto {
  ordenIngresoId: number;
  observacion?: string;
  lineas: UbicarLineaDto[];
}