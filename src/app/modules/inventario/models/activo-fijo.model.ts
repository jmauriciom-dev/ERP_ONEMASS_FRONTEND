export interface ActivoFijo {
  id: number;
  codigoPatrimonial: string;
  nombre: string;
  marca: string;
  claseActivoId?: number;
  claseActivo: string;
  vidaUtilMeses: number;
  tasaAnual: number;
  documentoOrigen: string;
  areaUbicacion: string;
  custodio: string;
  fechaAdquisicion: string;
  valorAdquisicion: number;
  valorResidual: number;
  depreciacionAcumulada: number;
  valorNetoLibros: number;
  estado: 'PENDIENTE_CAPITALIZAR' | 'ACTIVO' | 'DEPRECIADO_TOTAL' | 'DADO_DE_BAJA' | string;
}

export interface AltaActivoFijoRequest {
  nombre: string;
  claseActivoId: number;
  marca: string;
  documentoOrigen: string;
  custodioResponsable: string;
  areaUbicacion: string;
  valorAdquisicion: number;
  valorResidual: number;
}