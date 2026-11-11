export interface ProgramacionPagoLista {
  programacionPagoId: number;
  codigo: string;
  fechaProgramacion: string;
  fechaPropuestaPago: string;
  monedaCodigo: string;
  importeTotal: number;
  estado: string;
  cantidadDetalles: number;
  cantidadProveedores: number;
  habilitado: boolean;
}

export interface ProgramacionPagoDetalle {
  programacionPagoId: number;
  codigo: string;
  fechaProgramacion: string;
  fechaPropuestaPago: string;
  monedaCodigo: string;
  importeTotal: number;
  estado: string;
  habilitado: boolean;
  detalles: ProgramacionPagoCuenta[];
}

export interface AutorizacionPago {
  autorizacionPagoId: number;
  programacionPagoId: number;
  usuarioAutorizadorId: number;
  usuarioAutorizador: string;
  nivelAutorizacion: number;
  decision: string;
  fechaDecision: string | null;
  comentario: string | null;
  habilitado: boolean;
}

export interface ProgramacionPagoCuenta {
  programacionPagoDetalleId: number;
  cuentaPorPagar: CuentaPorPagarProgramada;
  cuota: ProgramacionPagoCuota;
  proveedor: ProgramacionPagoProveedor;
  factura: ProgramacionPagoFactura;
  importeProgramado: number;
  prioridad: number;
  descuentoProntoPago: number;
}

export interface CuentaPorPagarProgramada {
  cuentaPorPagarId: number;
  codigo: string;
  estado: string;
  monedaCodigo: string;
  saldoPendiente: number;
  bloqueada: boolean;
}

export interface ProgramacionPagoCuota {
  cuotaCuentaPorPagarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
}

export interface ProgramacionPagoProveedor {
  proveedorId: number;
  ruc: string;
  nombre: string;
}

export interface ProgramacionPagoFactura {
  comprobanteProveedorId: number;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
}

export interface CrearProgramacionPagoSolicitud {
  fechaProgramacion: string;
  fechaPropuestaPago: string;
  monedaCodigo: string;
  detalles: CrearProgramacionPagoDetalle[];
}

export interface CrearProgramacionPagoDetalle {
  cuotaCuentaPorPagarId: number;
  importeProgramado: number;
  prioridad: number;
  descuentoProntoPago: number;
}

export interface CrearProgramacionPagoRespuesta {
  programacionPagoId: number;
  codigo: string;
  mensaje: string;
}
