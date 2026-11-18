// Lo que el backend DEVUELVE (ModeloDemandaDto)
export interface ModeloDemanda {
  id: number;
  cicloPlaneamientoId: number;
  cicloCodigo: string;
  datasetLogisticoId: number;
  datasetVersion: number;
  algoritmoId: number;
  algoritmo: string;
  versionModelo: string;
  hiperparametrosJson: string;
  entrenamientoDesde: string;
  entrenamientoHasta: string;
  validacionDesde: string;
  validacionHasta: string;
  estadoEntrenamientoId: number;
  estadoEntrenamiento: string;
  mape: number | null;
  wape: number | null;
  sesgo: number | null;
  rutaArtefacto: string | null;
  fechaEntrenamiento: string | null;
  esModeloOptimo: boolean;
  estadoAprobacionId: number;
  estadoAprobacion: string;
  habilitado: boolean;
}

// Lo que el frontend ENVÍA (ModeloDemandaGuardarDto)
export interface ModeloDemandaGuardar {
  cicloPlaneamientoId: number;
  datasetLogisticoId: number;
  algoritmoId: number;
  versionModelo: string;
  hiperparametrosJson: string | null;
  entrenamientoDesde: string;
  entrenamientoHasta: string;
  validacionDesde: string;
  validacionHasta: string;
}

export interface AlgoritmoOpcion {
  id: number;
  nombre: string;
}

export interface PronosticoDemanda {
  id: number;
  fecha: string;
  almacen: string;
  productoSku: string;
  producto: string;
  demandaPronosticada: number;
  limiteInferior: number | null;
  limiteSuperior: number | null;
}
