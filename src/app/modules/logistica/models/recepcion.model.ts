// PO.02.01 - Recepción y validación documental

export interface RegistrarLlegadaDto {
  numeroOC: string;
  placa: string;
  transportista: string;
  rucTransportista: string;
  conductorNombre: string;
  conductorDocumento: string;
  fechaLlegada: string; // ISO string (ej. '2026-11-11T20:30:00')
}

export interface RecepcionItemDto {
  sku: string;
  producto: string;
  unidad: string;
  permiteDecimales: boolean;
  cantidadOrdenada: number;
  cantidadOC: number;
}

export interface RecepcionDto {
  id: number;
  numero: string;
  numeroOC: string;
  sucursalId: number | null;
  proveedor: string;
  rucProveedor: string;
  placa: string;
  transportista: string;
  conductorNombre: string;
  fechaLlegada: string;
  guia: string;
  estadoGuia: string;
  estado: string;
  estadoOC: string;
  items: RecepcionItemDto[];
}

export interface OrdenPendienteDto {
  ordenCompraId: number;
  sucursalId: number | null;
  numero: string;
  proveedorId: number;
  proveedor: string;
  rucProveedor: string;
  estado: string;
  fechaEmision: string;
  fechaEntregaEsperada?: string | null;
  lineasPendientes: number;
  saldoPendiente: number;
}

export interface VerificarGuiaDto {
  serie: string;
  numero: string;
  fechaEmision?: string | null; // formato aaaa-mm-dd
}

export interface FilaCotejoDto {
  sku: string;
  producto: string;
  cantidadOC: number;
  cantidadGuia: number;
  diferencia: number;
  estado: string;
}

export interface GuiaVerificadaDto {
  recepcionId: number;
  guia: string;
  estadoGuia: string;
  mensaje: string;
  documentosConformes: boolean;
  cotejo: FilaCotejoDto[];
}

// ============================================================================
// PO.02.02 - Conteo y verificación física
// ============================================================================

export interface RegistrarDescargaDto {
  muelle: string;
  bultos: number;
  inicioDescarga: string; // ISO string
  finDescarga: string;    // ISO string
}

export interface DescargaItemDto {
  sku: string;
  producto: string;
  unidad: string;
  permiteDecimales: boolean;
}

export interface DescargaRegistradaDto {
  recepcionId: number;
  muelle: string;
  bultos: number;
  inicioDescarga: string;
  finDescarga: string;
  duracionMinutos: number;
  mensaje: string;
  items: DescargaItemDto[];
}

export interface ItemConteoDto {
  sku: string;
  cantidadContada: number;
  observacion?: string | null;
}

export interface RegistrarConteoDto {
  items: ItemConteoDto[];
}

export interface FilaContrasteConteoDto {
  sku: string;
  producto: string;
  cantidadGuia: number;
  cantidadContada: number;
  diferencia: number;
  estado: string;
}

export interface ContrasteConteoDto {
  recepcionId: number;
  hayDiferencias: boolean;
  totalFaltante: number;
  totalSobrante: number;
  mensaje: string;
  filas: FilaContrasteConteoDto[];
}

export interface ConteoItemResultadoDto {
  sku: string;
  producto: string;
  cantidadContada?: number | null;
}

export interface ConteoRegistradoDto {
  recepcionId: number;
  completo: boolean;
  pendientes: number;
  mensaje: string;
  items: ConteoItemResultadoDto[];
  contraste?: ContrasteConteoDto | null;
}

// ============================================================================
// PO.02.03 - Inspección de calidad y vencimiento
// ============================================================================

export interface ItemInspeccionDto {
  sku: string;
  lote: string;
  fechaVencimiento: string; // formato aaaa-mm-dd
  fechaFabricacion?: string | null;
  cantidadLote?: number | null;
  cantidadDanada: number;
  empaqueIntegro: boolean;
  sinDanos: boolean;
  observacion?: string | null;
}

export interface RegistrarInspeccionDto {
  temperatura?: number | null;
  evidenciaFoto?: string | null;
  items: ItemInspeccionDto[];
}

export interface InspeccionItemResultadoDto {
  prioridadFefo: number;
  sku: string;
  producto: string;
  lote: string;
  cantidadLote: number;
  fechaVencimiento: string;
  diasRestantes: number;
  vidaUtilPct?: number | null;
}

export interface InspeccionRegistradaDto {
  recepcionId: number;
  completa: boolean;
  mensaje: string;
  items: InspeccionItemResultadoDto[];
}

export interface LoteClasificadoDto {
  sku: string;
  producto: string;
  lote: string;
  cantidadLote: number;
  fechaVencimiento: string;
  diasRestantes: number;
  vidaUtilPct?: number | null;
  resultado: string;
  motivo: string;
  fefo: string;
}

export interface ClasificacionLotesDto {
  recepcionId: number;
  todosAprobados: boolean;
  lotesBloqueados: number;
  mensaje: string;
  lotes: LoteClasificadoDto[];
}

// ============================================================================
// PO.02.04 - Comprobante de pago
// ============================================================================

export interface ItemFacturadoDto {
  sku: string;
  cantidad: number;
  precioUnitario?: number | null;
}

export interface RegistrarComprobanteDto {
  serieNumero: string;
  rucProveedor: string;
  fechaEmision: string; // formato aaaa-mm-dd
  tipoComprobanteCodigo?: string | null;
  importe: number;
  subtotal?: number | null;
  items: ItemFacturadoDto[];
}

export interface ComprobanteItemResultadoDto {
  sku: string;
  producto: string;
  cantidadFacturada: number;
}

export interface ComprobanteRegistradoDto {
  recepcionId: number;
  comprobanteProveedorId: number;
  serieNumero: string;
  rucProveedor: string;
  fechaEmision: string;
  importe: number;
  mensaje: string;
  items: ComprobanteItemResultadoDto[];
}

export interface FilaValidacionComprobanteDto {
  sku: string;
  producto: string;
  cantidadFacturada: number;
  cantidadGuia: number;
  cantidadContada: number;
  cantidadOC: number;
  cotejo: string;
  controlOC: string;
  exceso: number;
}

export interface ComprobanteValidadoDto {
  recepcionId: number;
  secuencia: number;
  resultado: string;
  mensaje: string;
  rucCoincide: boolean;
  fechaValida: boolean;
  serieNumeroUnico: boolean;
  importeFacturado: number;
  importeEsperado: number;
  diferencia: number;
  excedeOC: boolean;
  totalExceso: number;
  refacturacionSolicitada: boolean;
  filas: FilaValidacionComprobanteDto[];
}

// ============================================================================
// PO.02.05 - Registro, discrepancias y cierre (Orden de Ingreso)
// ============================================================================

export interface RegistrarDiscrepanciasDto {
  evidenciaCierre?: string | null;
  observaciones?: string | null;
}

export interface DiscrepanciaDto {
  id: number;
  etapa: string;
  sku: string;
  producto: string;
  tipo: string;
  origen: string;
  cantidad: number;
  detalle: string;
  estado: string;
  accion: string;
}

export interface ItemIngresoDto {
  sku: string;
  producto: string;
  lote: string;
  cantidadOC: number;
  cantidadContada?: number | null;
  cantidadAceptada: number;
  estado: string;
  motivo: string;
}

export interface DiscrepanciasRegistradasDto {
  recepcionId: number;
  hayDiscrepancias: boolean;
  requiereEvidencia: boolean;
  evidenciaRegistrada: boolean;
  mensaje: string;
  discrepancias: DiscrepanciaDto[];
  itemsIngreso: ItemIngresoDto[];
}

export interface EmitirOrdenIngresoDto {
  almacenId: number;
  autorizadoPor: string;
}

export interface NotificacionCierreDto {
  destino: string;
  mensaje: string;
}

export interface OrdenIngresoEmitidaDto {
  recepcionId: number;
  ordenIngresoId: number;
  numero: string;
  fecha: string;
  hora: string;
  almacenId: number;
  almacenDestino: string;
  autorizadoPor: string;
  estadoRecepcion: string;
  estadoOC: string;
  totalAceptado: number;
  totalOrdenado: number;
  mensaje: string;
  items: ItemIngresoDto[];
  discrepancias: DiscrepanciaDto[];
  notificaciones: NotificacionCierreDto[];
}

export interface BitacoraItemDto {
  codigo: string;
  actividad: string;
  subproceso: string;
  modalidad: string;
  fechaRegistro: string;
  usuario?: string | null;
  resultado: string;
  detalle?: string | null;
  duracionSegundos?: number | null;
}

export interface AlmacenOpcionDto {
  id: number;
  codigo: string;
  nombre: string;
  tipoAlmacen: string;
  sucursalId: number | null;
}
export interface MovimientoSemanalDto {
  dia: string;
  entradas: number;
  salidas: number;
}

export interface DashboardKpisDto {
  productosRegistrados: number;
  stockDisponibleTotal: number;
  recepcionesPendientes: number;
  alertasStockCritico: number;
  movimientosSemanales: MovimientoSemanalDto[];
}