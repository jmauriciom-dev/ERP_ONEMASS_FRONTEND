// FeatureDemandaDto (solo lectura)
export interface FeatureDemanda {
  id: number;
  fecha: string;
  almacen: string;
  productoSku: string;
  producto: string;
  unidadesVendidas: number;
  rezago1: number | null;
  rezago7: number | null;
  rezago14: number | null;
  rezago28: number | null;
  mediaMovil7: number | null;
  mediaMovil28: number | null;
  diaSemana: number;
  mes: number;
  esFeriado: boolean;
  esFinDeSemana: boolean;
  esQuincena: boolean;
  enPromocion: boolean;
  descuentoPct: number;
  precioUnitario: number;
  stockInicial: number;
}

// FeatureDemandaResumenDto: indicadores de calidad de las variables
export interface FeatureDemandaResumen {
  totalFilas: number;
  productosDistintos: number;
  almacenesDistintos: number;
  fechaDesde: string | null;
  fechaHasta: string | null;
  filasSinRezago28: number;
  filasEnPromocion: number;
  filasFeriado: number;
}
