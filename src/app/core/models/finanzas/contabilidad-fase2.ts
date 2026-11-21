/**
 * Modelos para Operaciones Contables de Fase 2 (Motor Contable Central).
 * Cubre: VENTA_MERCADERIA, COSTO_VENTA, DESTINO_COMPRA_MERCADERIA, COBRANZA_CLIENTE.
 */

import { LineaAsientoContableDto } from './asiento-contable';

export type TipoOperacionFase2 =
  | 'VENTA_MERCADERIA'
  | 'COSTO_VENTA'
  | 'DESTINO_COMPRA_MERCADERIA'
  | 'COBRANZA_CLIENTE';

export interface AsientoOperacionFase2ResponseDto {
  asientoContableId: number;
  numeroAsiento: string;
  tipoOperacionCodigo: string;
  tipoDocumentoOrigen?: string | null;
  documentoOrigenId?: number | null;
  comprobanteVentaId?: number | null;
  ventaId?: number | null;
  comprobanteProveedorId?: number | null;
  cobranzaClienteId?: number | null;
  cuentaPorCobrarId?: number | null;
  sucursalId?: number | null;
  terceroId?: number | null;
  terceroTipo?: string | null;
  fechaContable: string;
  periodoContableId?: number | null;
  anio?: number | null;
  mes?: number | null;
  nombrePeriodo?: string | null;
  monedaCodigo?: string;
  tipoCambio?: number;
  glosa: string;
  totalDebe: number;
  totalHaber: number;
  estado: string;
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
  rowVersion?: string;
  rowVersionAsiento?: string;
  detalles?: LineaAsientoContableDto[];
  lineas?: LineaAsientoContableDto[];
}

export type GenerarReconocimientoVentaResponseDto = AsientoOperacionFase2ResponseDto;
export type GenerarCostoVentaResponseDto = AsientoOperacionFase2ResponseDto;
export type GenerarDestinoCompraResponseDto = AsientoOperacionFase2ResponseDto;
export type GenerarAsientoCobranzaResponseDto = AsientoOperacionFase2ResponseDto;
export type AsientoContableDetalleDto = AsientoOperacionFase2ResponseDto;
