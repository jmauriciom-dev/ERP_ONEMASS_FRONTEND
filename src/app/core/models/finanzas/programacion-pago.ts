/**
 * Modelos para Programación de Pagos según contrato API de Finanzas.
 */

export interface ProgramacionPagoListaDto {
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
  rowVersion?: string;
}

export interface CuentaPorPagarProgramadaDto {
  cuentaPorPagarId: number;
  codigo: string;
  estado: string;
  monedaCodigo: string;
  saldoPendiente: number;
  bloqueada: boolean;
}

export interface ProgramacionPagoCuotaDto {
  cuotaCuentaPorPagarId: number;
  numeroCuota: number;
  fechaVencimiento: string;
  importeCuota: number;
  saldoCuota: number;
}

export interface ProgramacionPagoProveedorDto {
  proveedorId: number;
  ruc: string;
  nombre: string;
}

export interface ProgramacionPagoFacturaDto {
  comprobanteProveedorId: number;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
}

export interface ProgramacionPagoCuentaDto {
  programacionPagoDetalleId: number;
  cuentaPorPagar: CuentaPorPagarProgramadaDto;
  cuota: ProgramacionPagoCuotaDto;
  proveedor: ProgramacionPagoProveedorDto;
  factura: ProgramacionPagoFacturaDto;
  importeProgramado: number;
  prioridad: number;
  descuentoProntoPago: number;
}

export interface ProgramacionPagoDetalleRespuestaDto {
  programacionPagoId: number;
  codigo: string;
  fechaProgramacion: string;
  fechaPropuestaPago: string;
  monedaCodigo: string;
  importeTotal: number;
  estado: string;
  habilitado: boolean;
  rowVersion: string;
  detalles: ProgramacionPagoCuentaDto[];
}

export interface CrearProgramacionPagoDetalleDto {
  cuotaCuentaPorPagarId: number;
  importeProgramado: number;
  prioridad: number;
  descuentoProntoPago: number;
}

export interface CrearProgramacionPagoDto {
  fechaProgramacion: string;
  fechaPropuestaPago: string;
  monedaCodigo: string;
  detalles: CrearProgramacionPagoDetalleDto[];
}

export interface ProgramacionPagoCreadaDto {
  programacionPagoId: number;
  codigo: string;
  mensaje?: string;
  rowVersion?: string;
}

export interface EnviarAutorizacionProgramacionPagoDto {
  programacionPagoId: number;
  codigo?: string;
  mensaje?: string;
  estado?: string;
  rowVersion?: string;
}
