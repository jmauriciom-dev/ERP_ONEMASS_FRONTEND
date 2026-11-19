// PoliticaStockDto (solo lectura)
export interface PoliticaStock {
  id: number;
  cicloPlaneamientoId: number;
  cicloCodigo: string;
  modeloDemandaId: number;
  modeloVersion: string;
  version: number;
  estadoId: number;
  estado: string;
  elaboradaPorUsuarioId: number;
  elaboradaPorNombre: string;
  aprobadaPorUsuarioId: number | null;
  aprobadaPorNombre: string | null;
  fechaAprobacion: string | null;
  comentarioAprobacion: string | null;
  vigenteDesde: string | null;
  vigenteHasta: string | null;
  totalDetalles: number;
  fechaCreacion: string;
}

// PoliticaStockDetalleDto (solo lectura)
export interface PoliticaStockDetalle {
  id: number;
  productoSku: string;
  producto: string;
  almacen: string;
  claseId: number;
  clase: string;
  nivelServicioPct: number;
  valorZ: number;
  demandaMediaDiaria: number;
  desviacionDemandaDiaria: number;
  leadTimeDias: number;
  desviacionLeadTimeDias: number;
  stockSeguridad: number;
  stockMinimo: number;
  stockMaximo: number;
  puntoReorden: number;
}

// Cuerpos que envía el frontend
export interface GenerarPoliticaStock {
  cicloPlaneamientoId: number;
  nivelServicioA: number;
  nivelServicioB: number;
  nivelServicioC: number;
  diasHistoricoDemanda: number;
  diasCoberturaReposicion: number;
  leadTimeDefectoDias: number;
  desviacionLeadTimeDefectoDias: number;
}

export interface DecisionPoliticaStock {
  comentario: string | null;
}
