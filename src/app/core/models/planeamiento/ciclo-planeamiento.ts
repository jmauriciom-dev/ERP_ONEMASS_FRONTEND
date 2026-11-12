// Lo que el backend DEVUELVE (CicloPlaneamientoListaDto)
export interface CicloPlaneamiento {
  id: number;
  codigo: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string | null;
  estadoId: number;
  estado: string;
  responsableUsuarioId: number;
  responsableNombre: string;
  habilitado: boolean;
}

// Lo que el frontend ENVÍA (CicloPlaneamientoGuardarDto)
export interface CicloPlaneamientoGuardar {
  codigo: string;
  descripcion: string | null;
  fechaInicio: string;
  fechaFin: string | null;
  responsableUsuarioId: number;
}
