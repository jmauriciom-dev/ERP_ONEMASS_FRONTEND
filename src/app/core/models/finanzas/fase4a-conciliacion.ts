/**
 * Modelos para Contabilidad y Finanzas Fase 4A — Conciliación Bancaria.
 * Basado en ConciliacionBancariaDtos.cs y EstadosFase4AConciliacionBancaria.cs.
 */

export type EstadoConciliacionBancaria = 'Borrador' | 'EnProceso' | 'Cerrada';

export type EstadoLineaExtractoBancario = 'Pendiente' | 'Conciliada';

export interface FiltroConciliacionesBancarias {
  cuentaBancariaId?: number | null;
  anio?: number | null;
  mes?: number | null;
  estado?: EstadoConciliacionBancaria | '' | null;
}

export interface CrearConciliacionBancariaDto {
  cuentaBancariaId: number;
  anio: number;
  mes: number;
  saldoInicialBanco: number;
  saldoFinalExtracto: number;
  observacion?: string | null;
}

export interface LineaExtractoEntradaDto {
  fecha: string;
  referencia: string;
  descripcion: string;
  cargo: number;
  abono: number;
}

export interface RegistrarLineasExtractoDto {
  lineas: LineaExtractoEntradaDto[];
}

export interface ImportarExtractoCsvDto {
  contenidoCsv: string;
  tieneEncabezado: boolean;
}

export interface EmparejarAutomaticoDto {
  toleranciaDias: number;
}

export interface EmparejarManualLineaDto {
  movimientoBancarioId: number;
}

export interface CerrarConciliacionBancariaDto {
  rowVersion: string;
  observacion?: string | null;
}

export interface ConciliacionBancariaResumenDto {
  conciliacionBancariaId: number;
  codigo: string;
  cuentaBancariaId: number;
  entidadBancariaNombre: string;
  numeroCuentaEnmascarado: string;
  monedaCodigo: string;
  anio: number;
  mes: number;
  saldoInicialBanco: number;
  saldoFinalExtracto: number;
  saldoSegunLibros: number;
  diferencia: number;
  estado: EstadoConciliacionBancaria | string;
  totalLineas: number;
  lineasConciliadas: number;
  lineasPendientes: number;
  fechaCierreUtc?: string | null;
  rowVersion: string;
}

export interface ExtractoBancarioLineaDto {
  extractoBancarioLineaId: number;
  numeroLinea: number;
  fecha: string;
  referencia: string;
  referenciaNormalizada: string;
  descripcion: string;
  cargo: number;
  abono: number;
  estado: EstadoLineaExtractoBancario | string;
  movimientoBancarioId?: number | null;
  esEmparejamientoManual: boolean;
  fechaEmparejamientoUtc?: string | null;
  rowVersion: string;
}

export interface ConciliacionBancariaDetalleDto {
  conciliacionBancariaId: number;
  codigo: string;
  cuentaBancariaId: number;
  entidadBancariaNombre: string;
  numeroCuentaEnmascarado: string;
  monedaCodigo: string;
  anio: number;
  mes: number;
  saldoInicialBanco: number;
  saldoFinalExtracto: number;
  saldoSegunLibros: number;
  diferencia: number;
  totalAbonosExtracto: number;
  totalCargosExtracto: number;
  saldoExtractoCalculado: number;
  abonosLibrosEnTransito: number;
  cargosLibrosEnTransito: number;
  abonosBancoNoRegistrados: number;
  cargosBancoNoRegistrados: number;
  diferenciaConciliada: number;
  estado: EstadoConciliacionBancaria | string;
  observacion?: string | null;
  cerradoPorUsuarioId?: number | null;
  fechaCierreUtc?: string | null;
  rowVersion: string;
  lineas: ExtractoBancarioLineaDto[];
}

export interface ResultadoEmparejamientoAutomaticoDto {
  conciliacionBancariaId: number;
  toleranciaDias: number;
  lineasEvaluadas: number;
  lineasEmparejadas: number;
  lineasPendientesRestantes: number;
  conciliacion: ConciliacionBancariaDetalleDto;
}

export interface PartidaLibroPendienteDto {
  movimientoBancarioId: number;
  codigo: string;
  sucursalId: number;
  fechaOperacion: string;
  fechaValor?: string | null;
  tipoMovimiento: string;
  monedaCodigo: string;
  cargo: number;
  abono: number;
  referencia: string;
  referenciaNormalizada: string;
  descripcion: string;
  documentoOrigenTipo: string;
  documentoOrigenId: number;
}

export interface PartidasPendientesConciliacionDto {
  conciliacionBancariaId: number;
  codigo: string;
  cuentaBancariaId: number;
  numeroCuentaEnmascarado: string;
  monedaCodigo: string;
  anio: number;
  mes: number;
  estado: EstadoConciliacionBancaria | string;
  saldoFinalExtracto: number;
  saldoSegunLibros: number;
  diferencia: number;
  abonosLibrosEnTransito: number;
  cargosLibrosEnTransito: number;
  abonosBancoNoRegistrados: number;
  cargosBancoNoRegistrados: number;
  diferenciaConciliada: number;
  lineasExtractoPendientes: ExtractoBancarioLineaDto[];
  movimientosLibrosEnTransito: PartidaLibroPendienteDto[];
}
