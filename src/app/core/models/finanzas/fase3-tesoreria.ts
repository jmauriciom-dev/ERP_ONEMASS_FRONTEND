import { LineaAsientoContableDto } from './asiento-contable';

// =========================================================
// ESTADOS Y TIPOS LITERALES FASE 3 (EstadosFase3TesoreriaCajaIngresosEgresos.cs)
// =========================================================

export type EstadoIngresoTesoreria =
  | 'Borrador'
  | 'Registrado'
  | 'Confirmado'
  | 'Contabilizado'
  | 'Anulado';

export type EstadoSolicitudEgreso =
  | 'Borrador'
  | 'EnAprobacion'
  | 'Aprobada'
  | 'Observada'
  | 'Rechazada'
  | 'Programada'
  | 'Ejecutada'
  | 'Rendida'
  | 'Anulada';

export type DecisionAprobacionEgreso =
  | 'Pendiente'
  | 'Aprobada'
  | 'Observada'
  | 'Rechazada';

export type DecisionSolicitudAccion = 'APROBAR' | 'OBSERVAR' | 'RECHAZAR';

export type EstadoEgresoTesoreria =
  | 'Registrado'
  | 'Ejecutado'
  | 'Contabilizado'
  | 'Anulado';

export type EstadoCaja = 'Activa' | 'Inactiva' | 'Bloqueada';

export type EstadoCajaSesion = 'Abierta' | 'EnCierre' | 'Cerrada' | 'Observada';

export type TipoMovimientoCaja =
  | 'Apertura'
  | 'Ingreso'
  | 'Egreso'
  | 'Transferencia'
  | 'Reposicion'
  | 'Rendicion'
  | 'AjusteAutorizado'
  | 'Cierre';

export type EstadoArqueoCaja = 'Registrado' | 'Conforme' | 'Observado' | 'Aprobado';

export type EstadoFondoFijo =
  | 'Creado'
  | 'Aprobado'
  | 'Entregado'
  | 'Activo'
  | 'Cerrado'
  | 'Bloqueado';

export type EstadoEntregaFondoFijo =
  | 'Registrada'
  | 'Entregada'
  | 'Rendida'
  | 'Anulada';

export type EstadoRendicionFondoFijo =
  | 'Registrada'
  | 'Aprobada'
  | 'Observada'
  | 'Rechazada'
  | 'Contabilizada'
  | 'Repuesta';

export type EstadoReposicionFondoFijo =
  | 'Registrada'
  | 'Ejecutada'
  | 'Contabilizada'
  | 'Anulada';

export type TipoMovimientoBancario =
  | 'Deposito'
  | 'Retiro'
  | 'TransferenciaEntrada'
  | 'TransferenciaSalida'
  | 'Comision'
  | 'Interes'
  | 'Cargo'
  | 'Abono'
  | 'Pago'
  | 'Cobranza';

export type EstadoMovimientoBancario =
  | 'Registrado'
  | 'Confirmado'
  | 'Contabilizado'
  | 'Anulado';

export type EstadoTransferenciaBancaria =
  | 'Registrada'
  | 'Autorizada'
  | 'Ejecutada'
  | 'Rechazada'
  | 'Anulada';

export type EstadoComisionBancaria =
  | 'Registrada'
  | 'Confirmada'
  | 'Contabilizada'
  | 'Anulada';

export type TipoOperacionFase3 =
  | 'INGRESO_TESORERIA'
  | 'EGRESO_TESORERIA'
  | 'CIERRE_CAJA_DIFERENCIA'
  | 'RENDICION_FONDO_FIJO'
  | 'REPOSICION_FONDO_FIJO'
  | 'TRANSFERENCIA_BANCARIA'
  | 'DEPOSITO_CAJA_BANCO'
  | 'RETIRO_BANCO_CAJA'
  | 'COMISION_BANCARIA';

// =========================================================
// CENTROS DE COSTO (CentroCostoListaDto.cs)
// =========================================================

export interface CentroCostoListaDto {
  centroCostoId: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  centroCostoPadreId?: number | null;
}

// =========================================================
// CATEGORÍAS DE INGRESO Y EGRESO
// =========================================================

export interface CrearCategoriaIngresoDto {
  codigo: string;
  nombre: string;
  cuentaContableId: number;
  esAnticipo: boolean;
}

export interface CategoriaIngresoDto {
  categoriaIngresoId: number;
  codigo: string;
  nombre: string;
  cuentaContableId: number;
  codigoCuenta?: string | null;
  esAnticipo: boolean;
  habilitado: boolean;
}

export interface CrearCategoriaEgresoDto {
  codigo: string;
  nombre: string;
  cuentaContableId: number;
  requiereCentroCosto: boolean;
  esAnticipo: boolean;
}

export interface CategoriaEgresoDto {
  categoriaEgresoId: number;
  codigo: string;
  nombre: string;
  cuentaContableId: number;
  codigoCuenta?: string | null;
  requiereCentroCosto: boolean;
  esAnticipo: boolean;
  habilitado: boolean;
}

// =========================================================
// INGRESOS DE TESORERÍA
// =========================================================

export interface IngresoTesoreriaDetalleCrearDto {
  descripcion: string;
  importe: number;
  centroCostoId?: number | null;
}

export interface RegistrarIngresoTesoreriaDto {
  categoriaIngresoId: number;
  terceroTipo: string;
  terceroId?: number | null;
  terceroNombre?: string | null;
  sucursalId: number;
  centroCostoId?: number | null;
  fechaIngreso?: string | null;
  monedaCodigo: string;
  tipoCambio?: number | null;
  importe: number;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  referencia: string;
  documentoTipo: string;
  documentoNumero: string;
  concepto: string;
  detalles?: IngresoTesoreriaDetalleCrearDto[] | null;
}

export interface ConfirmarIngresoTesoreriaDto {
  rowVersion: string;
}

export interface IngresoTesoreriaDetalleDto {
  ingresoTesoreriaDetalleId: number;
  numeroLinea: number;
  descripcion: string;
  importe: number;
  centroCostoId?: number | null;
}

export interface IngresoTesoreriaDto {
  ingresoTesoreriaId: number;
  codigo: string;
  categoriaIngresoId: number;
  categoriaNombre: string;
  terceroTipo: string;
  terceroId?: number | null;
  terceroNombre?: string | null;
  sucursalId: number;
  centroCostoId?: number | null;
  fechaIngreso: string;
  monedaCodigo: string;
  tipoCambio: number;
  importe: number;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  cajaSesionId?: number | null;
  referencia: string;
  documentoTipo: string;
  documentoNumero: string;
  concepto: string;
  estado: EstadoIngresoTesoreria | string;
  confirmadoPorUsuarioId?: number | null;
  movimientoCajaId?: number | null;
  movimientoBancarioId?: number | null;
  asientoContableId?: number | null;
  creadoPorUsuarioId?: number | null;
  fechaCreacion: string;
  rowVersion: string;
  detalles: IngresoTesoreriaDetalleDto[];
}

// =========================================================
// SOLICITUDES, APROBACIONES Y EGRESOS DE TESORERÍA
// =========================================================

export interface SolicitudEgresoDetalleCrearDto {
  concepto: string;
  importe: number;
  centroCostoId?: number | null;
}

export interface CrearSolicitudEgresoDto {
  sucursalId: number;
  centroCostoId?: number | null;
  categoriaEgresoId: number;
  beneficiarioTipo: string;
  beneficiarioId?: number | null;
  beneficiarioNombre: string;
  fechaSolicitud?: string | null;
  monedaCodigo: string;
  tipoCambio?: number | null;
  importeSolicitado: number;
  concepto: string;
  documentoSustento: string;
  detalles?: SolicitudEgresoDetalleCrearDto[] | null;
}

export interface EnviarSolicitudEgresoDto {
  rowVersion: string;
}

export interface DecidirSolicitudEgresoDto {
  rowVersion: string;
  decision: DecisionSolicitudAccion;
  comentario?: string | null;
}

export interface AprobacionEgresoDto {
  aprobacionEgresoId: number;
  nivel: number;
  usuarioAprobadorId: number;
  decision: string;
  comentario?: string | null;
  fechaDecision: string;
}

export interface SolicitudEgresoDto {
  solicitudEgresoId: number;
  codigo: string;
  solicitanteUsuarioId: number;
  sucursalId: number;
  centroCostoId?: number | null;
  categoriaEgresoId: number;
  categoriaNombre: string;
  beneficiarioTipo: string;
  beneficiarioId?: number | null;
  beneficiarioNombre: string;
  fechaSolicitud: string;
  monedaCodigo: string;
  tipoCambio: number;
  importeSolicitado: number;
  concepto: string;
  documentoSustento: string;
  estado: EstadoSolicitudEgreso | string;
  aprobadoPorUsuarioId?: number | null;
  fechaAprobacion?: string | null;
  comentarioAprobacion?: string | null;
  rowVersion: string;
  aprobaciones: AprobacionEgresoDto[];
}

export interface RegistrarEgresoTesoreriaDto {
  solicitudEgresoId: number;
  fechaEgreso?: string | null;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  referencia: string;
}

export interface EjecutarEgresoTesoreriaDto {
  rowVersion: string;
}

export interface EgresoTesoreriaDto {
  egresoTesoreriaId: number;
  codigo: string;
  solicitudEgresoId: number;
  sucursalId: number;
  centroCostoId?: number | null;
  categoriaEgresoId: number;
  fechaEgreso: string;
  monedaCodigo: string;
  tipoCambio: number;
  importe: number;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  cajaSesionId?: number | null;
  referencia: string;
  estado: EstadoEgresoTesoreria | string;
  creadoPorUsuarioId?: number | null;
  ejecutadoPorUsuarioId?: number | null;
  fechaEjecucion?: string | null;
  movimientoCajaId?: number | null;
  movimientoBancarioId?: number | null;
  asientoContableId?: number | null;
  rowVersion: string;
}

// =========================================================
// CAJA, SESIONES, MOVIMIENTOS Y ARQUEOS
// =========================================================

export interface CrearCajaDto {
  codigo: string;
  nombre: string;
  sucursalId: number;
  monedaCodigo: string;
  cuentaContableId: number;
  responsableUsuarioId?: number | null;
  toleranciaDiferencia: number;
}

export interface CajaDto {
  cajaId: number;
  codigo: string;
  nombre: string;
  sucursalId: number;
  monedaCodigo: string;
  cuentaContableId: number;
  responsableUsuarioId?: number | null;
  toleranciaDiferencia: number;
  estado: EstadoCaja | string;
  sesionAbiertaId?: number | null;
  saldoTeoricoActual?: number | null;
  rowVersion: string;
}

export interface AbrirCajaDto {
  saldoInicial: number;
  observacion?: string | null;
}

export interface RegistrarMovimientoCajaDto {
  tipoMovimiento: string; // INGRESO | EGRESO | REPOSICION | RENDICION | AJUSTE
  importe: number;
  esIngreso: boolean;
  referencia: string;
  concepto: string;
}

export interface ArqueoDenominacionDto {
  denominacion: number;
  cantidad: number;
}

export interface RegistrarArqueoCajaDto {
  efectivoContado: number;
  otrosMedios: number;
  observacion?: string | null;
  detalles?: ArqueoDenominacionDto[] | null;
}

export interface CerrarCajaDto {
  rowVersion: string;
  saldoContado: number;
  motivoDiferencia?: string | null;
  observacion?: string | null;
}

export interface MovimientoCajaDto {
  movimientoCajaId: number;
  codigo: string;
  cajaId: number;
  cajaSesionId: number;
  fechaHora: string;
  tipoMovimiento: TipoMovimientoCaja | string;
  monedaCodigo: string;
  importe: number;
  esIngreso: boolean;
  saldoAnterior: number;
  saldoPosterior: number;
  referencia: string;
  concepto: string;
  documentoOrigenTipo?: string | null;
  documentoOrigenId?: number | null;
  creadoPorUsuarioId?: number | null;
}

export interface ArqueoCajaDto {
  arqueoCajaId: number;
  cajaId: number;
  cajaSesionId: number;
  fechaHora: string;
  saldoTeorico: number;
  efectivoContado: number;
  otrosMedios: number;
  totalContado: number;
  diferencia: number;
  estado: EstadoArqueoCaja | string;
  usuarioArqueoId: number;
  observacion?: string | null;
  rowVersion: string;
}

export interface CajaSesionDto {
  cajaSesionId: number;
  cajaId: number;
  usuarioAperturaId: number;
  fechaHoraApertura: string;
  saldoInicial: number;
  fechaHoraCierre?: string | null;
  saldoTeorico: number;
  saldoContado?: number | null;
  diferencia?: number | null;
  motivoDiferencia?: string | null;
  usuarioCierreId?: number | null;
  estado: EstadoCajaSesion | string;
  observacion?: string | null;
  rowVersion: string;
  movimientos: MovimientoCajaDto[];
  arqueos: ArqueoCajaDto[];
}

// =========================================================
// FONDO FIJO / CAJA CHICA
// =========================================================

export interface CrearFondoFijoDto {
  codigo: string;
  nombre: string;
  sucursalId: number;
  responsableUsuarioId: number;
  monedaCodigo: string;
  importeAutorizado: number;
  cuentaContableId: number;
  fechaVigenciaDesde?: string | null;
  fechaVigenciaHasta?: string | null;
}

export interface FondoFijoDto {
  fondoFijoId: number;
  codigo: string;
  nombre: string;
  sucursalId: number;
  responsableUsuarioId: number;
  monedaCodigo: string;
  importeAutorizado: number;
  saldoDisponible: number;
  cuentaContableId: number;
  estado: EstadoFondoFijo | string;
  fechaVigenciaDesde: string;
  fechaVigenciaHasta?: string | null;
  rowVersion: string;
}

export interface EntregarFondoFijoDto {
  importeEntregado: number;
  fechaEntrega?: string | null;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  referencia: string;
}

export interface EntregaFondoFijoDto {
  entregaFondoFijoId: number;
  codigo: string;
  fondoFijoId: number;
  sucursalId: number;
  fechaEntrega: string;
  importeEntregado: number;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  referencia: string;
  estado: EstadoEntregaFondoFijo | string;
  entregadoPorUsuarioId: number;
  rowVersion: string;
}

export interface RendicionFondoDetalleCrearDto {
  fechaGasto: string;
  categoriaEgresoId: number;
  centroCostoId?: number | null;
  tipoDocumento: string;
  serieDocumento: string;
  numeroDocumento: string;
  rucProveedor: string;
  nombreProveedor: string;
  concepto: string;
  importe: number;
}

export interface RegistrarRendicionFondoDto {
  fondoFijoId: number;
  entregaFondoFijoId: number;
  fechaRendicion?: string | null;
  importeDevuelto: number;
  observacion?: string | null;
  detalles: RendicionFondoDetalleCrearDto[];
}

export interface DecidirRendicionFondoDto {
  rowVersion: string;
  decision: DecisionSolicitudAccion;
  observacion?: string | null;
}

export interface ReponerFondoFijoDto {
  rowVersionRendicion: string;
  importeRepuesto: number;
  fechaReposicion?: string | null;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  referencia: string;
}

export interface RendicionFondoDetalleDto {
  rendicionFondoFijoDetalleId: number;
  numeroLinea: number;
  fechaGasto: string;
  categoriaEgresoId: number;
  tipoDocumento: string;
  serieDocumento: string;
  numeroDocumento: string;
  rucProveedor: string;
  nombreProveedor: string;
  concepto: string;
  importe: number;
}

export interface RendicionFondoFijoDto {
  rendicionFondoFijoId: number;
  codigo: string;
  fondoFijoId: number;
  entregaFondoFijoId: number;
  sucursalId: number;
  responsableUsuarioId: number;
  fechaRendicion: string;
  importeEntregado: number;
  importeGastado: number;
  importeDevuelto: number;
  importeRendido: number;
  estado: EstadoRendicionFondoFijo | string;
  aprobadoPorUsuarioId?: number | null;
  asientoContableId?: number | null;
  rowVersion: string;
  detalles: RendicionFondoDetalleDto[];
}

export interface ReposicionFondoFijoDto {
  reposicionFondoFijoId: number;
  codigo: string;
  fondoFijoId: number;
  rendicionFondoFijoId: number;
  fechaReposicion: string;
  importeRepuesto: number;
  medioPagoCodigo: string;
  cuentaBancariaId?: number | null;
  cajaId?: number | null;
  referencia: string;
  estado: EstadoReposicionFondoFijo | string;
  ejecutadoPorUsuarioId: number;
  movimientoBancarioId?: number | null;
  movimientoCajaId?: number | null;
  asientoContableId?: number | null;
  rowVersion: string;
}

// =========================================================
// BANCOS, TRANSFERENCIAS, DEPÓSITOS, RETIROS Y COMISIONES
// =========================================================

export interface MovimientoBancarioDto {
  movimientoBancarioId: number;
  codigo: string;
  cuentaBancariaId: number;
  sucursalId: number;
  fechaOperacion: string;
  fechaValor?: string | null;
  tipoMovimiento: TipoMovimientoBancario | string;
  monedaCodigo: string;
  tipoCambio: number;
  importe: number;
  cargo: number;
  abono: number;
  referencia: string;
  descripcion: string;
  documentoOrigenTipo: string;
  documentoOrigenId: number;
  estado: EstadoMovimientoBancario | string;
  asientoContableId?: number | null;
  conciliado: boolean;
  creadoPorUsuarioId?: number | null;
  rowVersion: string;
}

export interface CrearTransferenciaBancariaDto {
  cuentaOrigenId: number;
  cuentaDestinoId: number;
  sucursalOrigenId: number;
  sucursalDestinoId: number;
  fecha?: string | null;
  tipoCambio?: number | null;
  importeOrigen: number;
  importeDestino?: number | null;
  referencia: string;
  concepto: string;
}

export interface AutorizarTransferenciaBancariaDto {
  rowVersion: string;
}

export interface EjecutarTransferenciaBancariaDto {
  rowVersion: string;
}

export interface TransferenciaBancariaDto {
  transferenciaBancariaId: number;
  codigo: string;
  cuentaOrigenId: number;
  cuentaDestinoId: number;
  sucursalOrigenId: number;
  sucursalDestinoId: number;
  fecha: string;
  monedaOrigenCodigo: string;
  monedaDestinoCodigo: string;
  tipoCambio: number;
  importeOrigen: number;
  importeDestino: number;
  referencia: string;
  concepto: string;
  estado: EstadoTransferenciaBancaria | string;
  creadoPorUsuarioId?: number | null;
  autorizadoPorUsuarioId?: number | null;
  ejecutadoPorUsuarioId?: number | null;
  movimientoSalidaId?: number | null;
  movimientoEntradaId?: number | null;
  asientoContableId?: number | null;
  rowVersion: string;
}

export interface OperacionCajaBancoDto {
  cajaId: number;
  cuentaBancariaId: number;
  fecha?: string | null;
  importe: number;
  referencia: string;
  concepto: string;
}

export interface OperacionCajaBancoRespuestaDto {
  operacion: string;
  cajaId: number;
  cajaSesionId: number;
  cuentaBancariaId: number;
  movimientoCajaId: number;
  movimientoBancarioId: number;
  importe: number;
  saldoCajaPosterior: number;
  referencia: string;
  asientoContableId: number;
  numeroAsiento: string;
  estadoAsiento: string;
}

export interface RegistrarComisionBancariaDto {
  cuentaBancariaId: number;
  sucursalId: number;
  centroCostoId?: number | null;
  categoriaEgresoId?: number | null;
  fecha?: string | null;
  tipoCambio?: number | null;
  importe: number;
  referencia: string;
  concepto: string;
}

export interface ComisionBancariaDto {
  comisionBancariaId: number;
  codigo: string;
  cuentaBancariaId: number;
  sucursalId: number;
  centroCostoId?: number | null;
  categoriaEgresoId?: number | null;
  fecha: string;
  monedaCodigo: string;
  tipoCambio: number;
  importe: number;
  referencia: string;
  concepto: string;
  estado: EstadoComisionBancaria | string;
  movimientoBancarioId?: number | null;
  asientoContableId?: number | null;
  creadoPorUsuarioId?: number | null;
  rowVersion: string;
}

// =========================================================
// ASIENTOS CONTABLES FASE 3
// =========================================================

export interface AsientoTesoreriaRespuestaDto {
  asientoContableId: number;
  numeroAsiento: string;
  documentoTipo: string;
  documentoId: number;
  sucursalId: number;
  fechaContable: string;
  tipoOperacionCodigo: TipoOperacionFase3 | string;
  monedaCodigo: string;
  tipoCambio: number;
  glosa: string;
  totalDebe: number;
  totalHaber: number;
  estado: string;
  tipoResultado: 'CREADO' | 'EXISTENTE' | string;
  mensaje: string;
  rowVersionAsiento: string;
  detalles: LineaAsientoContableDto[];
}
