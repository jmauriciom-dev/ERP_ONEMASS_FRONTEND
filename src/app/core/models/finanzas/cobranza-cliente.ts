/**
 * Modelos para Cobranzas a Clientes, Confirmación y Aplicación Parcial/Total (Fase 2).
 * Prohibición contractual: nunca incluir cuentaContableId ni IDs de usuario en requests.
 */

export type EstadoCobranzaCliente =
  | 'Registrada'
  | 'Confirmada'
  | 'Aplicada'
  | 'Rechazada'
  | 'Revertida';

export type MedioPagoBancarioCobranza =
  | 'TRANSFERENCIA'
  | 'DEPOSITO'
  | 'CHEQUE'
  | 'TARJETA';

export interface CrearCobranzaClienteDto {
  clienteId: number;
  sucursalId: number;
  sucursalContableId: number;
  monedaCodigo: string;
  importeRecibido: number;
  medioPagoCodigo: string;
  cuentaBancariaId: number;
  referencia: string;
  observacion?: string | null;
}

export interface ConfirmarCobranzaDto {
  rowVersion: string;
  observacion?: string | null;
}

export interface AplicacionCobranzaItemRequestDto {
  cuentaPorCobrarId: number;
  cuotaCuentaPorCobrarId: number;
  importeAplicado: number;
  rowVersionCuentaPorCobrar: string;
}

export interface AplicarCobranzaDto {
  rowVersionCobranza: string;
  aplicaciones: AplicacionCobranzaItemRequestDto[];
}

export interface AplicacionCobranzaDto {
  aplicacionCobranzaId?: number;
  cobranzaClienteId: number;
  cuentaPorCobrarId: number;
  cuentaPorCobrarCodigo?: string | null;
  cuotaCuentaPorCobrarId: number;
  numeroCuota?: number | null;
  importeAplicado: number;
  saldoAnteriorCuenta?: number | null;
  saldoPosteriorCuenta?: number | null;
  estadoCuentaPosterior?: string | null;
  fechaAplicacion?: string | null;
}

export interface CobranzaClienteListaDto {
  cobranzaClienteId: number;
  codigo?: string | null;
  clienteId: number;
  clienteRazonSocial?: string | null;
  sucursalId: number;
  sucursalNombre?: string | null;
  sucursalContableId?: number | null;
  fechaCobranza?: string;
  fechaRegistro?: string;
  monedaCodigo: string;
  importeRecibido: number;
  importeAplicado?: number;
  saldoDisponible?: number;
  medioPagoCodigo: string;
  cuentaBancariaId: number;
  cuentaBancariaDescripcion?: string | null;
  referencia: string | null;
  observacion?: string | null;
  estado: EstadoCobranzaCliente | string;
  asientoCobranzaId?: number | null;
  rowVersion: string;
}

export interface CobranzaClienteDetalleDto extends CobranzaClienteListaDto {
  fechaConfirmacion?: string | null;
  fechaAplicacion?: string | null;
  observacionConfirmacion?: string | null;
  aplicaciones?: AplicacionCobranzaDto[];
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
}

export interface ConfirmarCobranzaResponseDto extends CobranzaClienteDetalleDto {
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
}

export interface AplicarCobranzaResponseDto {
  cobranzaClienteId: number;
  estado: string;
  importeRecibido?: number;
  importeAplicado?: number;
  rowVersion: string;
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
  aplicaciones?: AplicacionCobranzaDto[];
}
