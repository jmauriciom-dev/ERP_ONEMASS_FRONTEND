// PlanReabastecimientoDto
export interface PlanReabastecimiento {
  id: number;
  cicloPlaneamientoId: number;
  cicloCodigo: string;
  politicaStockId: number;
  politicaVersion: number;
  version: number;
  estadoId: number;
  estado: string;
  elaboradoPorUsuarioId: number;
  elaboradoPorNombre: string;
  autorizadoPorUsuarioId: number | null;
  autorizadoPorNombre: string | null;
  fechaAutorizacion: string | null;
  comentarioAutorizacion: string | null;
  fechaEnvioPO01: string | null;
  totalOrdenes: number;
  totalLineas: number;
  fechaCreacion: string;
}

// OrdenReposicionDto
export interface OrdenReposicion {
  id: number;
  planReabastecimientoId: number;
  tipoId: number;
  tipo: string;
  proveedorId: number | null;
  proveedor: string | null;
  almacenOrigenId: number | null;
  almacenOrigen: string | null;
  almacenDestinoId: number;
  almacenDestino: string;
  fechaEmisionProgramada: string;
  fechaEntregaEstimada: string;
  estadoId: number;
  estado: string;
  totalLineas: number;
  unidadesSugeridas: number;
  unidadesAprobadas: number;
  montoEstimado: number;
}

// OrdenReposicionDetalleDto
export interface OrdenReposicionDetalle {
  id: number;
  productoId: number;
  productoSku: string;
  producto: string;
  necesidadReposicionId: number | null;
  cantidadSugerida: number;
  cantidadAprobada: number | null;
  costoUnitarioEstimado: number | null;
  subtotal: number | null;
}

// LineaSinOrigenDto
export interface LineaSinOrigen {
  productoSku: string;
  producto: string;
  almacen: string;
  cantidadRequerida: number;
  motivo: string;
}

// PlanGeneradoDto
export interface PlanGenerado {
  plan: PlanReabastecimiento;
  sinOrigen: LineaSinOrigen[];
}

// Cuerpos que envía el frontend
export interface GenerarPlanReabastecimiento {
  cicloPlaneamientoId: number;
  fechaEmisionProgramada: string | null;
  diasTransferencia: number;
  usarTransferencias: boolean;
}

export interface DecisionPlanReabastecimiento {
  comentario: string | null;
}

export interface ProgramarOrdenReposicion {
  fechaEmisionProgramada: string;
  fechaEntregaEstimada: string;
}
