/**
 * Modelos estrictamente tipados para Fase 5G:
 * Ingreso Dual de Facturas de Proveedor (XML / Simulador) y Recepciones Pendientes de Facturación.
 * Fuente contractual: Sección 28 del contrato Backend Contabilidad y Finanzas.
 */

export type CanalIngresoFactura = 'XML' | 'SIMULADOR' | string;

export type EstadoFirmaDigital = 'NO_APLICA' | 'SIN_FIRMA' | 'PRESENTE_NO_VERIFICADA' | string;

export type EstadoSunatCdr =
  | 'NO_APLICA'
  | 'SIN_EVIDENCIA_CDR'
  | 'CDR_ACEPTADO_CON_EVIDENCIA_DOCUMENTAL'
  | 'CDR_OBSERVADO_O_RECHAZADO'
  | string;

export type EstadoSimulacionFactura = 'VIGENTE' | 'CONFIRMADA' | 'EXPIRADA' | string;

export type EstadoFacturacionRecepcion = 'PENDIENTE_FACTURA' | 'FACTURADA_PARCIAL' | string;

export type EstadoProcesoComprobanteProveedor =
  | 'PENDIENTE_VALIDACION'
  | 'OBSERVADO'
  | 'VALIDADO'
  | 'CXP_GENERADA'
  | 'CONTABILIZADO'
  | 'INACTIVO';

export interface RecepcionPendienteFacturacionLineaDto {
  recepcionDetalleId: number;
  ordenCompraDetalleId: number;
  numeroLinea: number;
  productoId: number;
  sku: string;
  productoNombre: string;
  cantidadAceptada: number;
  cantidadFacturada: number;
  saldoPendienteFacturar: number;
  precioUnitarioOc: number;
  porcentajeImpuesto: number;
}

export interface RecepcionPendienteFacturacionDto {
  recepcionId: number;
  numero: string;
  guia: string;
  sucursalId: number | null;
  sucursalNombre?: string | null;
  ordenCompraId: number;
  numeroOrdenCompra: string;
  proveedorId: number;
  proveedorRuc: string;
  proveedorRazonSocial: string;
  monedaCodigo: string;
  tipoCambioOc: number;
  fechaLlegada: string;
  fechaCierre?: string | null;
  estadoRecepcion: string;
  estadoFacturacion: EstadoFacturacionRecepcion;
  cantidadAceptadaTotal: number;
  cantidadFacturadaTotal: number;
  saldoPendienteTotal: number;
  valorPendienteEstimado: number;
  lineas: RecepcionPendienteFacturacionLineaDto[];
}

export interface FiltroRecepcionesPendientesDto {
  sucursalId?: number | null;
  proveedorId?: number | null;
  ordenCompraId?: number | null;
  monedaCodigo?: string | null;
}

export interface SimularXmlOpcionesDto {
  archivoCdr?: File | null;
  ordenCompraId?: number | null;
  recepcionIds?: number[];
  sucursalId?: number | null;
  tipoCambio?: number | null;
}

export interface SimularFacturaDualLineaDto {
  codigoProducto: string;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
  porcentajeImpuesto: number;
  importeImpuesto: number;
  importeTotal: number;
  recepcionDetalleId?: number | null;
}

export interface SimularFacturaDualDto {
  rucProveedor: string;
  proveedorId?: number | null;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  fechaVencimiento?: string | null;
  monedaCodigo: string;
  tipoCambio?: number | null;
  baseGravada?: number;
  baseExonerada?: number;
  baseInafecta?: number;
  subtotal: number;
  descuentoTotal: number;
  impuesto: number;
  importeTotal: number;
  ordenCompraId?: number | null;
  recepcionIds?: number[] | null;
  recepcionId?: number | null;
  sucursalId?: number | null;
  observacion?: string | null;
  lineas: SimularFacturaDualLineaDto[];
}

export interface DiferenciaSimulacionFacturaDto {
  codigo: string;
  severidad: 'ERROR' | 'OBSERVACION' | 'ADVERTENCIA' | string;
  campo: string;
  mensaje: string;
  valorEsperado?: string | null;
  valorDocumento?: string | null;
}

export interface SimulacionLineaValidadaDto {
  numeroLinea: number;
  codigoProducto: string;
  descripcion: string;
  productoId?: number | null;
  productoNombre?: string | null;
  ordenCompraDetalleId?: number | null;
  recepcionId?: number | null;
  recepcionDetalleId?: number | null;
  cantidadDocumento: number;
  saldoPendienteRecepcion?: number | null;
  cantidadOrdenadaOc?: number | null;
  precioDocumento: number;
  precioOrdenCompra?: number | null;
  subtotal: number;
  porcentajeImpuesto: number;
  importeImpuesto: number;
  importeTotal: number;
  coincideCantidadExacta: boolean;
  excedeSaldoRecepcion: boolean;
  coincidePrecio: boolean;
}

export interface SimulacionFacturaProveedorRespuestaDto {
  simulacionId: string;
  hashContenidoValidado: string;
  canalOrigen: CanalIngresoFactura;
  esDocumentoSimulado: boolean;
  estadoSimulacion: EstadoSimulacionFactura;
  expiraEnUtc: string;

  proveedorId?: number | null;
  rucEmisor: string;
  razonSocialProveedor?: string | null;
  proveedorValido: boolean;

  duplicadoPorHash: boolean;
  duplicadoPorSerieNumero: boolean;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  fechaVencimiento?: string | null;

  sucursalId?: number | null;
  sucursalNombre?: string | null;
  ordenCompraId?: number | null;
  numeroOrdenCompra?: string | null;
  recepcionIds: number[];
  numerosRecepcion: string[];
  recepcionesPropuestas: RecepcionPendienteFacturacionDto[];

  monedaCodigo: string;
  tipoCambio: number;
  baseGravada: number;
  baseExonerada: number;
  baseInafecta: number;
  subtotal: number;
  descuentoTotal: number;
  impuesto: number;
  importeTotal: number;
  importeTotalMonedaBase: number;

  igvValido: boolean;
  totalesCuadran: boolean;
  cantidadesValidas: boolean;
  preciosCoinciden: boolean;
  esFacturacionParcial: boolean;
  resultadoEsperadoTresVias: string;
  puedeConfirmar: boolean;

  nombreArchivoXml?: string | null;
  tamanoBytesXml?: number | null;
  hashSha256Xml?: string | null;
  contieneFirmaDigital: boolean;
  estadoFirmaDigital: EstadoFirmaDigital;
  firmaDigitalVerificadaCriptograficamente: boolean;

  nombreArchivoCdr?: string | null;
  tamanoBytesCdr?: number | null;
  hashSha256Cdr?: string | null;
  codigoRespuestaCdr?: string | null;
  descripcionRespuestaCdr?: string | null;
  estadoSunatCdr: EstadoSunatCdr;
  firmaCdrVerificadaCriptograficamente: boolean;

  lineas: SimulacionLineaValidadaDto[];
  diferencias: DiferenciaSimulacionFacturaDto[];
  observaciones: string[];
}

export interface ConfirmarSimulacionFacturaDto {
  hashContenidoValidado: string;
  idempotencyKey?: string;
  sucursalId?: number | null;
}

export interface ConfirmacionFacturaProveedorRespuestaDto {
  simulacionId: string;
  comprobanteProveedorId: number;
  documentoProveedorRecibidoId?: number | null;
  tipoComprobanteCodigo: string;
  serie: string;
  numero: string;
  serieNumero: string;
  canalOrigen: CanalIngresoFactura;
  esDocumentoSimulado: boolean;
  sucursalId?: number | null;
  ordenCompraId?: number | null;
  recepcionPrincipalId?: number | null;
  recepcionIds: number[];
  estado: string;
  estadoValidacionDocumentaria: string;
  estadoSunatCdr: EstadoSunatCdr;
  estadoFirmaDigital: EstadoFirmaDigital;
  siguienteAccion: string;
  rutaSiguienteAccion: string;
  esIdempotente: boolean;
  mensaje: string;
  resultadoConfirmacion?: 'CREADO' | 'EXISTENTE';
}

export interface AdjuntarCdrRespuestaDto {
  documentoProveedorRecibidoId: number;
  comprobanteProveedorId?: number | null;
  nombreArchivoCdr: string;
  tamanoBytesCdr: number;
  hashSha256Cdr: string;
  codigoRespuestaCdr?: string | null;
  descripcionRespuestaCdr?: string | null;
  estadoSunatCdr: EstadoSunatCdr;
  firmaCdrVerificadaCriptograficamente: boolean;
  fechaAdjuntoCdrUtc: string;
  mensaje: string;
}

export interface PrecargaRecepcionFacturaDto {
  sucursalId: number | null;
  sucursalNombre?: string | null;
  proveedorId?: number | null;
  proveedorRuc?: string;
  proveedorNombre?: string;
  monedaCodigo?: string;
  tipoCambio?: number;
  ordenCompraId: number | null;
  numeroOrdenCompra?: string;
  recepcionIds: number[];
  numeroRecepcion?: string;
  lineas?: RecepcionPendienteFacturacionLineaDto[];
}
