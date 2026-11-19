// ClasificacionAbcDto (solo lectura)
export interface ClasificacionAbc {
  id: number;
  productoId: number;
  productoSku: string;
  producto: string;
  categoria: string;
  valorBase: number;
  participacionPct: number;
  participacionAcumuladaPct: number;
  claseId: number;
  clase: string;
  rotacion: number;
  diasInventario: number;
  esBajaRotacion: boolean;
  vigente: boolean;
}

// ClasificacionAbcResumenDto
export interface ClasificacionAbcResumen {
  totalSku: number;
  claseA: number;
  claseB: number;
  claseC: number;
  bajaRotacion: number;
  valorTotal: number;
  criterioId: number;
  criterio: string;
  mesesAnalisis: number;
  umbralA: number;
  umbralB: number;
  fechaGeneracion: string | null;
  vigente: boolean;
}

export interface CriterioAbcOpcion {
  id: number;
  nombre: string;
}

// Cuerpo que envía el frontend (GenerarClasificacionAbcDto)
export interface GenerarClasificacionAbc {
  cicloPlaneamientoId: number;
  criterioId: number;
  mesesAnalisis: number;
  umbralA: number;
  umbralB: number;
  diasBajaRotacion: number;
}
