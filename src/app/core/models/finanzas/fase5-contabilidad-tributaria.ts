import { AsientoContableConsultaDto } from './asiento-contable';

/** Modelos estrictamente tipados para Fases 5A–5E según secciones 22–26 del contrato Backend. */

export interface ArchivoDescargadoFase5Dto {
  blob: Blob;
  nombreArchivo: string;
  sha256Header?: string | null;
}

// =====================================================================
// FASE 5A: ACTIVOS FIJOS CONTABLES Y DEPRECIACIÓN (SECCIÓN 22)
// =====================================================================

export type MetodoDepreciacionActivo = 'LINEA_RECTA';
export type PoliticaInicioDepreciacion =
  | 'MES_CAPITALIZACION'
  | 'MES_SIGUIENTE'
  | 'PRORRATA_DIARIA';

export interface ParametrizacionActivoFijoDto {
  parametrizacionActivoFijoId: number;
  claseActivoId: number;
  claseActivoCodigo?: string | null;
  claseActivoNombre?: string | null;
  cuentaActivoId: number;
  cuentaActivoCodigo?: string | null;
  cuentaActivoNombre?: string | null;
  cuentaDepreciacionAcumuladaId: number;
  cuentaDepreciacionAcumuladaCodigo?: string | null;
  cuentaDepreciacionAcumuladaNombre?: string | null;
  cuentaGastoDepreciacionId: number;
  cuentaGastoDepreciacionCodigo?: string | null;
  cuentaGastoDepreciacionNombre?: string | null;
  cuentaOrigenCapitalizacionPorDefectoId?: number | null;
  cuentaOrigenCapitalizacionPorDefectoCodigo?: string | null;
  cuentaOrigenCapitalizacionPorDefectoNombre?: string | null;
  centroCostoId?: number | null;
  centroCostoCodigo?: string | null;
  centroCostoNombre?: string | null;
  vidaUtilMeses: number;
  metodoDepreciacion: MetodoDepreciacionActivo;
  politicaInicioDepreciacion: PoliticaInicioDepreciacion;
  valorResidualPorDefecto: number;
  porcentajeValorResidual: number;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
  rowVersion: string;
}

export interface GuardarParametrizacionActivoFijoDto {
  claseActivoId: number;
  cuentaActivoId: number;
  cuentaDepreciacionAcumuladaId: number;
  cuentaGastoDepreciacionId: number;
  cuentaOrigenCapitalizacionPorDefectoId?: number | null;
  centroCostoId?: number | null;
  vidaUtilMeses: number;
  metodoDepreciacion: MetodoDepreciacionActivo;
  politicaInicioDepreciacion: PoliticaInicioDepreciacion;
  valorResidualPorDefecto: number;
  porcentajeValorResidual: number;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
}

export interface ActualizarParametrizacionActivoFijoDto
  extends GuardarParametrizacionActivoFijoDto {
  rowVersion: string;
}

export interface ActivoPendienteCapitalizacionDto {
  activoFijoId: number;
  codigoPatrimonial: string;
  nombre: string;
  descripcion?: string | null;
  claseActivoId: number;
  claseActivoNombre?: string | null;
  claseActivo?: string | null;
  sucursalId?: number | null;
  sucursalNombre?: string | null;
  centroCostoId?: number | null;
  centroCostoNombre?: string | null;
  areaUbicacion?: string | null;
  custodio?: string | null;
  responsable?: string | null;
  documentoOrigen?: string | null;
  fechaAdquisicion: string;
  valorAdquisicion: number;
  valorResidual: number;
  baseDepreciable?: number;
  vidaUtilMeses?: number | null;
  estado: string;
  asientoCapitalizacionId?: number | null;
  numeroAsientoCapitalizacion?: string | null;
  parametrizacionAplicable?: ParametrizacionActivoFijoDto | null;
  rowVersion: string;
}

export interface CapitalizarActivoContableDto {
  rowVersion: string;
  fechaCapitalizacion: string;
  fechaInicioDepreciacion: string;
  cuentaOrigenId: number;
  centroCostoId?: number | null;
  costosAdicionalesCapitalizables: number;
  valorResidual: number;
  vidaUtilMeses: number;
  metodoDepreciacion: MetodoDepreciacionActivo;
  politicaInicioDepreciacion: PoliticaInicioDepreciacion;
  documentoOrigen?: string | null;
  observacion?: string | null;
}

export interface CapitalizarActivoRespuestaDto {
  tipoResultado: 'CREADO' | 'EXISTENTE' | string;
  mensaje: string;
  activoFijoId: number;
  codigoPatrimonial?: string | null;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  estadoActivo?: string | null;
  valorAdquisicion?: number | null;
  valorResidual?: number | null;
  baseDepreciable?: number | null;
  cuotaMensualEstimada?: number | null;
  asiento?: AsientoContableConsultaDto | null;
  rowVersion?: string | null;
}

export interface RegistrarMejoraActivoDto {
  rowVersion: string;
  fechaMejora: string;
  montoMejora: number;
  cuentaOrigenId: number;
  vidaUtilAdicionalMeses?: number | null;
  documentoOrigen?: string | null;
  descripcion: string;
  observacion?: string | null;
}

export interface MejoraActivoRespuestaDto {
  mensaje: string;
  activoFijoId: number;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  valorAdquisicionAnterior?: number | null;
  valorAdquisicionActual?: number | null;
  totalMejorasCapitalizadas?: number | null;
  nuevaBaseDepreciable?: number | null;
  asiento?: AsientoContableConsultaDto | null;
  rowVersion?: string | null;
}

export interface TransferirCentroCostoActivoDto {
  rowVersion: string;
  centroCostoDestinoId: number;
  fechaTransferencia: string;
  motivo: string;
  observacion?: string | null;
}

export interface TransferenciaCentroCostoActivoRespuestaDto {
  mensaje: string;
  activoFijoId: number;
  centroCostoAnteriorId?: number | null;
  centroCostoAnteriorNombre?: string | null;
  centroCostoDestinoId: number;
  centroCostoDestinoNombre?: string | null;
  rowVersion?: string | null;
}

export interface SuspenderReanudarDepreciacionDto {
  rowVersion: string;
  fechaEfectiva: string;
  motivo: string;
}

export interface EstadoSuspensionDepreciacionRespuestaDto {
  mensaje: string;
  activoFijoId: number;
  depreciacionSuspendida: boolean;
  estado: string;
  rowVersion?: string | null;
}

export interface SimularDepreciacionRequestDto {
  anio: number;
  mes: number;
  claseActivoId?: number | null;
  sucursalId?: number | null;
}

export interface SimulacionDepreciacionItemDto {
  activoFijoId: number;
  codigoPatrimonial: string;
  nombre: string;
  claseActivoNombre?: string | null;
  valorAdquisicion: number;
  valorResidual: number;
  baseDepreciable: number;
  depreciacionAcumuladaPrevia: number;
  cuotaCalculada: number;
  depreciacionAcumuladaProyectada: number;
  valorNetoProyectado: number;
  cuotaNumero: number;
  cuotasRestantes: number;
  cuentaGastoCodigo?: string | null;
  cuentaDepreciacionCodigo?: string | null;
  centroCostoNombre?: string | null;
}

export interface ActivoOmitidoDepreciacionDto {
  activoFijoId: number;
  codigoPatrimonial?: string | null;
  nombre?: string | null;
  codigoMotivo:
    | 'DADO_DE_BAJA'
    | 'PENDIENTE_CAPITALIZAR'
    | 'TOTALMENTE_DEPRECIADO'
    | 'DEPRECIACION_SUSPENDIDA'
    | 'YA_DEPRECIADO_PERIODO'
    | 'SIN_PARAMETRIZACION_VIGENTE'
    | 'ANTES_DE_INICIO_DEPRECIACION'
    | string;
  motivo: string;
}

export interface SimulacionDepreciacionRespuestaDto {
  anio: number;
  mes: number;
  activosEvaluados?: number;
  activosElegibles?: number;
  activosOmitidos?: number;
  totalElegibles?: number;
  totalOmitidos?: number;
  totalCuotaSimulada?: number;
  items: SimulacionDepreciacionItemDto[];
  omitidos: ActivoOmitidoDepreciacionDto[];
}

export interface DepreciarActivoRequestDto {
  anio: number;
  mes: number;
  rowVersion?: string | null;
}

export interface DepreciacionIndividualRespuestaDto {
  tipoResultado: 'CREADO' | 'EXISTENTE' | string;
  mensaje: string;
  depreciacionActivoId: number;
  activoFijoId: number;
  anio: number;
  mes: number;
  cuotaCalculada: number;
  depreciacionAcumulada: number;
  valorNetoActual: number;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  estado: string;
  asiento?: AsientoContableConsultaDto | null;
  rowVersion?: string | null;
}

export interface DepreciacionMasivaRequestDto {
  anio: number;
  mes: number;
  claseActivoId?: number | null;
}

export interface DepreciacionMasivaErrorDto {
  activoFijoId: number;
  codigoPatrimonial?: string | null;
  nombre?: string | null;
  mensaje: string;
}

export interface DepreciacionMasivaRespuestaDto {
  anio: number;
  mes: number;
  mensaje: string;
  totalEvaluados: number;
  creados: number;
  existentes: number;
  omitidos: number;
  errores: number;
  totalImporteGenerado: number;
  resultados: DepreciacionIndividualRespuestaDto[];
  detallesOmitidos: ActivoOmitidoDepreciacionDto[];
  detallesErrores: DepreciacionMasivaErrorDto[];
}

export interface ReversarDepreciacionRequestDto {
  rowVersion: string;
  motivo: string;
  fechaReversion?: string | null;
  periodoReversionId?: number | null;
}

export interface ReversionDepreciacionRespuestaDto {
  mensaje: string;
  depreciacionActivoId: number;
  activoFijoId: number;
  estado: string;
  depreciacionAcumuladaActual: number;
  valorLibrosActual: number;
  asientoReversionId?: number | null;
  numeroAsientoReversion?: string | null;
  rowVersion?: string | null;
}

export interface CuotaCronogramaDepreciacionDto {
  depreciacionActivoId?: number | null;
  periodo: string;
  anio: number;
  mes: number;
  numeroCuota: number;
  importe: number;
  depreciacionAcumulada: number;
  valorNeto: number;
  estado: string;
  proyectada?: boolean;
  contabilizado?: boolean;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  rowVersion?: string | null;
}

export interface CronogramaDepreciacionDto {
  activoFijoId: number;
  codigoPatrimonial: string;
  nombre: string;
  claseActivoNombre?: string | null;
  costoCapitalizado: number;
  valorResidual: number;
  baseDepreciable: number;
  depreciacionAcumulada: number;
  cuotaMensualActual: number;
  valorNetoLibros: number;
  vidaUtilMeses: number;
  cuotasEjecutadas: number;
  cuotasRestantes: number;
  estado: string;
  depreciacionSuspendida?: boolean;
  cuotas: CuotaCronogramaDepreciacionDto[];
}

export interface MovimientoActivoContableDto {
  movimientoActivoFijoId?: number;
  tipoMovimiento: string;
  fechaMovimiento: string;
  descripcion: string;
  importe?: number | null;
  centroCostoOrigenNombre?: string | null;
  centroCostoDestinoNombre?: string | null;
  documentoOrigen?: string | null;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  usuarioNombre?: string | null;
}

export interface DepreciacionHistorialItemDto {
  depreciacionActivoId: number;
  anio: number;
  mes: number;
  periodo: string;
  numeroCuota?: number | null;
  importe: number;
  depreciacionAcumulada?: number | null;
  valorNeto?: number | null;
  estado: string;
  contabilizado?: boolean;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  rowVersion: string;
}

export interface HistorialActivoContableDto {
  activoFijoId: number;
  codigoPatrimonial: string;
  nombre: string;
  claseActivoNombre?: string | null;
  estado: string;
  depreciacionSuspendida: boolean;
  costoCapitalizado: number;
  valorResidual: number;
  baseDepreciable: number;
  depreciacionAcumulada: number;
  valorNetoLibros: number;
  vidaUtilMeses: number;
  cuotaMensualActual?: number | null;
  cuotasRestantes?: number | null;
  centroCostoNombre?: string | null;
  parametrizacionVigente?: ParametrizacionActivoFijoDto | null;
  movimientos: MovimientoActivoContableDto[];
  depreciaciones: DepreciacionHistorialItemDto[];
  asientosRelacionados: AsientoContableConsultaDto[];
  rowVersion: string;
}

// =====================================================================
// FASE 5B: NOTAS DE CRÉDITO Y DÉBITO (SECCIÓN 23)
// =====================================================================

export type AmbitoNotaCreditoDebito = 'VENTA' | 'COMPRA';
export type TipoNotaCreditoDebito = 'NOTA_CREDITO' | 'NOTA_DEBITO';
export type EstadoNotaCreditoDebito =
  | 'BORRADOR'
  | 'EMITIDA'
  | 'APLICADA'
  | 'CONTABILIZADA'
  | 'REVERTIDA';

export interface LineaNotaCreditoDebitoDto {
  lineaNotaId?: number;
  cuentaContableId: number;
  codigoCuenta?: string | null;
  nombreCuenta?: string | null;
  descripcion: string;
  cantidad: number;
  valorUnitario: number;
  afectoIgv: boolean;
  baseImponible?: number;
  igv?: number;
  totalLinea?: number;
  centroCostoId?: number | null;
}

export interface AplicacionNotaCreditoDebitoDto {
  aplicacionNotaId?: number;
  notaCreditoDebitoId: number;
  cuentaPorCobrarId?: number | null;
  cuentaPorPagarId?: number | null;
  codigoCuentaOrigen?: string | null;
  montoAplicado: number;
  fechaAplicacion: string;
  observacion?: string | null;
  estado?: string | null;
  usuarioNombre?: string | null;
}

export interface NotaCreditoDebitoDto {
  notaCreditoDebitoId: number;
  codigo: string;
  ambito: AmbitoNotaCreditoDebito;
  tipoNota: TipoNotaCreditoDebito;
  codigoSunatTipoDocumento: string;
  codigoMotivoSunat: string;
  descripcionMotivoSunat?: string | null;
  serie: string;
  numero: string;
  fechaEmision: string;
  fechaContable: string;
  sucursalId?: number | null;
  sucursalNombre?: string | null;
  clienteId?: number | null;
  clienteNombre?: string | null;
  proveedorId?: number | null;
  proveedorNombre?: string | null;
  terceroNombre?: string | null;
  comprobanteOrigenId: number;
  comprobanteVentaOrigenId?: number | null;
  comprobanteProveedorOrigenId?: number | null;
  documentoOrigenTexto?: string | null;
  cuentaPorCobrarId?: number | null;
  cuentaPorPagarId?: number | null;
  codigoCuentaOrigen?: string | null;
  saldoDisponibleCuentaOrigen?: number | null;
  rowVersionCuentaOrigen?: string | null;
  motivoSustento: string;
  monedaCodigo: string;
  tipoCambio?: number | null;
  porcentajeIgv: number;
  baseImponible: number;
  igv: number;
  importeTotal: number;
  importeAplicado: number;
  saldoDisponible: number;
  estado: EstadoNotaCreditoDebito | string;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  asientoOriginalId?: number | null;
  numeroAsientoOriginal?: string | null;
  asientoReversionId?: number | null;
  numeroAsientoReversion?: string | null;
  lineas?: LineaNotaCreditoDebitoDto[];
  aplicaciones?: AplicacionNotaCreditoDebitoDto[];
  rowVersion: string;
}

export interface NotaCreditoDebitoFiltroDto {
  ambito?: AmbitoNotaCreditoDebito | string | null;
  tipoNota?: TipoNotaCreditoDebito | string | null;
  estado?: EstadoNotaCreditoDebito | string | null;
  sucursalId?: number | null;
  clienteId?: number | null;
  proveedorId?: number | null;
  comprobanteVentaOrigenId?: number | null;
  comprobanteProveedorOrigenId?: number | null;
  fechaDesde?: string | null;
  fechaHasta?: string | null;
  serieNumero?: string | null;
  monedaCodigo?: string | null;
  pagina?: number;
  tamanoPagina?: number;
}

export interface NotaCreditoDebitoPaginadoDto {
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
  totalPaginas: number;
  items: NotaCreditoDebitoDto[];
}

export interface GuardarNotaCreditoDebitoDto {
  ambito: AmbitoNotaCreditoDebito;
  tipoNota: TipoNotaCreditoDebito;
  codigoMotivoSunat: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  fechaContable: string;
  comprobanteOrigenId: number;
  motivoSustento: string;
  monedaCodigo: string;
  tipoCambio?: number | null;
  porcentajeIgv: number;
  aplicacionTotal?: boolean;
  lineas: LineaNotaCreditoDebitoDto[];
}

export interface ActualizarNotaCreditoDebitoDto extends GuardarNotaCreditoDebitoDto {
  rowVersion: string;
}

export interface AplicarNotaCreditoDebitoRequestDto {
  montoAplicar: number;
  fechaAplicacion?: string | null;
  observacion?: string | null;
  rowVersionNota: string;
  rowVersionCuentaOrigen: string;
}

export interface ContabilizarNotaRespuestaDto {
  tipoResultado: 'CREADO' | 'EXISTENTE' | string;
  mensaje: string;
  notaCreditoDebitoId: number;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  estadoNota?: string | null;
  asiento?: AsientoContableConsultaDto | null;
  rowVersion?: string | null;
}

export interface ReversarNotaRequestDto {
  motivo: string;
  fechaReversion?: string | null;
  periodoReversionId?: number | null;
  rowVersion: string;
}

// =====================================================================
// FASE 5C: LIQUIDACIÓN MENSUAL DE IGV (SECCIÓN 24)
// =====================================================================

export interface ParametrizacionIgvDto {
  parametrizacionIgvId: number;
  tasaIgv: number;
  cuentaDebitoFiscalId: number;
  cuentaDebitoFiscalCodigo?: string | null;
  cuentaDebitoFiscalNombre?: string | null;
  cuentaCreditoFiscalId: number;
  cuentaCreditoFiscalCodigo?: string | null;
  cuentaCreditoFiscalNombre?: string | null;
  cuentaIgvPorPagarId: number;
  cuentaIgvPorPagarCodigo?: string | null;
  cuentaIgvPorPagarNombre?: string | null;
  cuentaSaldoFavorId: number;
  cuentaSaldoFavorCodigo?: string | null;
  cuentaSaldoFavorNombre?: string | null;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
  rowVersion: string;
}

export interface GuardarParametrizacionIgvDto {
  tasaIgv: number;
  cuentaDebitoFiscalId: number;
  cuentaCreditoFiscalId: number;
  cuentaIgvPorPagarId: number;
  cuentaSaldoFavorId: number;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
}

export interface ActualizarParametrizacionIgvDto extends GuardarParametrizacionIgvDto {
  rowVersion: string;
}

export interface DocumentoIgvDetalleDto {
  tipoDocumento: string;
  documentoId: number;
  serieNumero: string;
  fechaEmision: string;
  terceroNombre?: string | null;
  terceroRuc?: string | null;
  ambito: 'VENTA' | 'COMPRA' | string;
  signoTributario: number;
  monedaCodigo: string;
  tipoCambio?: number | null;
  baseImponible: number;
  igv: number;
  total: number;
  estadoContable?: string | null;
  observacion?: string | null;
  motivoObservacion?: string | null;
}

export interface PrevalidacionLiquidacionIgvDto {
  anio: number;
  mes: number;
  sucursalId?: number | null;
  periodoAbierto: boolean;
  tieneParametrizacionVigente: boolean;
  comprobantesSinContabilizar: number;
  documentosSinConfiguracion: number;
  tipoCambioFaltante: number;
  diferenciasBaseOIgv: number;
  notasSinReferencia: number;
  periodoCerrado: boolean;
  diferenciaContraCuentas: number;
  totalIncluidos?: number;
  totalObservados?: number;
  totalDebitoFiscalSimulado?: number;
  totalCreditoFiscalSimulado?: number;
  igvContableNeto?: number;
  cantidadDocumentosIncluidos?: number;
  cantidadDocumentosObservados?: number;
  documentosObservados?: DocumentoIgvDetalleDto[];
  bloqueos: string[];
  advertencias: string[];
  puedeGenerar: boolean;
  puedeCerrar: boolean;
}

export interface SimulacionLiquidacionIgvRequestDto {
  anio: number;
  mes: number;
  sucursalId?: number | null;
}

export interface LiquidacionMensualIgvDto {
  liquidacionMensualIgvId: number;
  anio: number;
  mes: number;
  sucursalId?: number | null;
  sucursalNombre?: string | null;
  igvDebitoFiscal: number;
  igvCreditoFiscal: number;
  ajustesNotas: number;
  saldoFavorAnterior: number;
  creditoUtilizado: number;
  igvPorPagar: number;
  saldoFavorResultante: number;
  diferenciaContable: number;
  estado: 'GENERADA' | 'CERRADA' | 'CONTABILIZADA' | 'REVERTIDA' | string;
  fechaGeneracion?: string | null;
  fechaCierre?: string | null;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  cantidadDocumentosIncluidos?: number;
  cantidadDocumentosObservados?: number;
  rowVersion: string;
}

export type SimulacionLiquidacionIgvDto = Omit<
  LiquidacionMensualIgvDto,
  'liquidacionMensualIgvId' | 'rowVersion'
> & {
  liquidacionMensualIgvId?: number | null;
  rowVersion?: string | null;
  documentosIncluidos?: DocumentoIgvDetalleDto[];
  documentosObservados?: DocumentoIgvDetalleDto[];
};

export interface GenerarLiquidacionIgvRequestDto {
  anio: number;
  mes: number;
  sucursalId?: number | null;
  observacion?: string | null;
}

export interface LiquidacionIgvFiltroDto {
  anio?: number | null;
  sucursalId?: number | null;
  estado?: string | null;
}

export interface ReabrirLiquidacionIgvRequestDto {
  motivo: string;
  rowVersion: string;
}

export interface ReversarLiquidacionIgvRequestDto {
  motivo: string;
  fechaReversion?: string | null;
  periodoReversionId?: number | null;
  rowVersion: string;
}

// =====================================================================
// FASE 5D: DETRACCIONES SPOT (SECCIÓN 25)
// =====================================================================

export interface ParametrizacionDetraccionDto {
  parametrizacionDetraccionId: number;
  codigoBienServicio: string;
  descripcion: string;
  porcentaje: number;
  importeMinimoSoles: number;
  baseCalculo: 'TOTAL_COMPROBANTE' | 'VALOR_VENTA' | string;
  redondearAEntero: boolean;
  cuentaPorCobrarId: number;
  cuentaPorCobrarCodigo?: string | null;
  cuentaPorCobrarNombre?: string | null;
  cuentaPorPagarId: number;
  cuentaPorPagarCodigo?: string | null;
  cuentaPorPagarNombre?: string | null;
  cuentaBancariaDetraccionesId: number;
  cuentaBancariaNumero?: string | null;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
  rowVersion: string;
}

export interface GuardarParametrizacionDetraccionDto {
  codigoBienServicio: string;
  descripcion: string;
  porcentaje: number;
  importeMinimoSoles: number;
  baseCalculo: string;
  redondearAEntero: boolean;
  cuentaPorCobrarId: number;
  cuentaPorPagarId: number;
  cuentaBancariaDetraccionesId: number;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
}

export interface ActualizarParametrizacionDetraccionDto
  extends GuardarParametrizacionDetraccionDto {
  rowVersion: string;
}

export interface OperacionSujetaDetraccionDto {
  ambito: 'COMPRA' | 'VENTA';
  comprobanteId: number;
  serieNumero: string;
  fechaEmision: string;
  terceroId?: number | null;
  terceroNombre: string;
  terceroRuc?: string | null;
  monedaCodigo: string;
  tipoCambio?: number | null;
  importeTotal: number;
  importeSoles: number;
  codigoBienServicioSugerido?: string | null;
  porcentajeSugerido?: number | null;
  importeDetraccionEstimado?: number | null;
  tieneDetraccion: boolean;
  detraccionId?: number | null;
}

export interface SimulacionDetraccionRequestDto {
  ambito: 'COMPRA' | 'VENTA';
  comprobanteId: number;
  codigoBienServicio: string;
}

export interface SimulacionDetraccionRespuestaDto {
  sujeta: boolean;
  motivoNoSujeta?: string | null;
  baseCalculo: number;
  porcentaje: number;
  redondeado: boolean;
  importeCalculado: number;
  codigoBienServicio: string;
}

export interface CalcularDetraccionIndividualRequestDto {
  ambito: 'COMPRA' | 'VENTA';
  comprobanteId: number;
  codigoBienServicio: string;
  sucursalId?: number | null;
}

export interface DetraccionMasivaRequestDto {
  anio: number;
  mes: number;
  ambito?: 'COMPRA' | 'VENTA' | '' | null;
  sucursalId?: number | null;
}

export interface DetraccionMasivaRespuestaDto {
  anio: number;
  mes: number;
  evaluados: number;
  generados: number;
  existentesIdempotentes: number;
  omitidosNoSujetos: number;
  mensaje: string;
}

export interface RegistrarDepositoDetraccionRequestDto {
  numeroConstancia: string;
  numeroOperacion: string;
  fechaDeposito: string;
  entidadBancariaId?: number | null;
  cuentaBancariaDetraccionesId?: number | null;
  importeDepositado: number;
  observacion?: string | null;
  rowVersion: string;
}

export interface AplicarDetraccionRequestDto {
  importeAplicar: number;
  fechaAplicacion?: string | null;
  observacion?: string | null;
  rowVersionDetraccion: string;
  rowVersionCuentaOrigen: string;
}

export interface DetraccionAplicacionItemDto {
  aplicacionDetraccionId?: number;
  fechaAplicacion: string;
  importeAplicado: number;
  cuentaOrigenCodigo?: string | null;
  observacion?: string | null;
}

export interface DetraccionSpotDto {
  detraccionId: number;
  codigo?: string | null;
  ambito: 'COMPRA' | 'VENTA' | string;
  comprobanteId: number;
  serieNumero: string;
  fechaEmision?: string | null;
  sucursalId?: number | null;
  clienteId?: number | null;
  proveedorId?: number | null;
  terceroNombre: string;
  terceroRuc?: string | null;
  cuentaPorCobrarId?: number | null;
  cuentaPorPagarId?: number | null;
  codigoCuentaOrigen?: string | null;
  rowVersionCuentaOrigen?: string | null;
  codigoBienServicio: string;
  descripcionBienServicio?: string | null;
  baseImponibleCalculo: number;
  porcentaje: number;
  importeCalculado: number;
  importeDepositado: number;
  importeAplicado: number;
  saldoPendiente: number;
  numeroConstancia?: string | null;
  numeroOperacion?: string | null;
  fechaDeposito?: string | null;
  entidadBancariaNombre?: string | null;
  estado: 'CALCULADA' | 'DEPOSITADA' | 'APLICADA' | 'CONTABILIZADA' | 'REVERTIDA' | string;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
  aplicaciones?: DetraccionAplicacionItemDto[];
  rowVersion: string;
}

export interface DetraccionFiltroDto {
  ambito?: 'COMPRA' | 'VENTA' | string | null;
  estado?: string | null;
  anio?: number | null;
  mes?: number | null;
  clienteId?: number | null;
  proveedorId?: number | null;
  serieNumero?: string | null;
  codigoBienServicio?: string | null;
  fechaDepositoDesde?: string | null;
  fechaDepositoHasta?: string | null;
  sucursalId?: number | null;
}

// =====================================================================
// FASE 5E: LIBROS ELECTRÓNICOS PLE Y SIRE (SECCIÓN 26)
// =====================================================================

export type SistemaLibroElectronico = 'PLE' | 'SIRE';
export type CodigoLibroElectronico =
  | '050100'
  | '060100'
  | '080100'
  | '140100'
  | '080400'
  | '140400';

export type EstadoGeneracionLibroElectronico =
  | 'GENERADO_PARA_REVISION'
  | 'VALIDADO_INTERNAMENTE'
  | 'LISTO_PARA_PRESENTACION'
  | 'PROPUESTA_SIRE'
  | 'ACEPTADO_POR_SUNAT';

export interface ConfiguracionLibroElectronicoDto {
  configuracionLibroElectronicoId: number;
  empresaNombre?: string | null;
  rucEmpresa: string;
  sistema: SistemaLibroElectronico;
  codigoLibro: CodigoLibroElectronico;
  nombreLibro?: string | null;
  versionEstructura: string;
  codigoOportunidad: string;
  indicadorOperaciones: string;
  indicadorContenido: string;
  indicadorMoneda: string;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
  rowVersion: string;
}

export interface GuardarConfiguracionLibroElectronicoDto {
  empresaNombre?: string | null;
  rucEmpresa: string;
  sistema: SistemaLibroElectronico;
  codigoLibro: CodigoLibroElectronico;
  versionEstructura: string;
  codigoOportunidad: string;
  indicadorOperaciones: string;
  indicadorContenido: string;
  indicadorMoneda: string;
  fechaInicioVigencia: string;
  fechaFinVigencia?: string | null;
  activo: boolean;
}

export interface ActualizarConfiguracionLibroElectronicoDto
  extends GuardarConfiguracionLibroElectronicoDto {
  rowVersion: string;
}

export interface ObservacionLibroElectronicoDto {
  observacionId?: number;
  severidad: 'ERROR_BLOQUEANTE' | 'ADVERTENCIA' | string;
  fila?: number | null;
  campo?: string | null;
  valor?: string | null;
  reglaIncumplida: string;
  mensaje?: string | null;
}

export interface PrevalidacionLibroElectronicoDto {
  codigoLibro: string;
  anio: number;
  mes: number;
  errores: ObservacionLibroElectronicoDto[];
  listadoAdvertencias: ObservacionLibroElectronicoDto[];
  totalRegistrosEstimado: number;
  totalDebe?: number | null;
  totalHaber?: number | null;
  totalBaseImponible?: number | null;
  totalIgv?: number | null;
  totalImporte?: number | null;
  diferenciaConciliacion: number;
  conciliado: boolean;
  puedeGenerar: boolean;
  puedeDeclararListo: boolean;
}

export interface ConciliacionLibrosElectronicosDto {
  anio: number;
  mes: number;
  ventasTotal: number;
  cxcTotal: number;
  cuenta12Saldo: number;
  diferenciaVentas: number;
  comprasTotal: number;
  cxpTotal: number;
  cuenta42Saldo: number;
  diferenciaCompras: number;
  igvNetoLibros: number;
  igvLiquidacionMensual: number;
  diferenciaIgv: number;
  diarioDebe: number;
  diarioHaber: number;
  mayorBalanceDebe: number;
  mayorBalanceHaber: number;
  diferenciaDiarioMayor: number;
  conciliadoGeneral: boolean;
}

export interface GenerarLibroElectronicoRequestDto {
  codigoLibro: CodigoLibroElectronico;
  anio: number;
  mes: number;
  sistema?: SistemaLibroElectronico;
}

export interface CambiarEstadoLibroElectronicoRequestDto {
  estado: Exclude<EstadoGeneracionLibroElectronico, 'ACEPTADO_POR_SUNAT'>;
  observacion?: string | null;
  rowVersion: string;
}

export interface GeneracionLibroElectronicoDto {
  generacionLibroElectronicoId: number;
  sistema: SistemaLibroElectronico;
  codigoLibro: CodigoLibroElectronico;
  nombreLibro?: string | null;
  versionEstructura: string;
  numeroVersion: string;
  anio: number;
  mes: number;
  estado: EstadoGeneracionLibroElectronico | string;
  cantidadRegistros: number;
  totalDebe?: number | null;
  totalHaber?: number | null;
  totalBaseImponible?: number | null;
  totalIgv?: number | null;
  totalImporte?: number | null;
  fechaGeneracion: string;
  usuarioGeneracion?: string | null;
  hashSha256: string;
  nombreArchivo: string;
  cantidadErroresBloqueantes: number;
  cantidadAdvertencias: number;
  conciliado: boolean;
  tieneEvidenciaOficialSunat?: boolean;
  observaciones?: ObservacionLibroElectronicoDto[];
  rowVersion: string;
}

export interface LibroElectronicoFiltroDto {
  codigoLibro?: string | null;
  anio?: number | null;
  mes?: number | null;
}
