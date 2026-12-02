import { EstadoProcesoComprobanteProveedor } from './ingreso-factura-proveedor';

/**
 * Modelos para Comprobantes de Proveedor según contrato API de Finanzas (Fases 1 y 5G).
 */

export interface ComprobanteProveedorListaDto {
  comprobanteProveedorId: number;
  proveedorId: number;
  proveedorRuc: string;
  proveedorNombre: string;
  tipoComprobanteCodigo: string;
  tipoComprobanteNombre: string;
  serie: string;
  numero: string;
  fechaEmision: string;
  fechaRecepcion?: string;
  fechaRecepcionDocumento?: string;
  monedaCodigo: string;
  tipoCambio?: number;
  subtotal: number;
  impuesto: number;
  importeTotal: number;
  ordenCompraId: number | null;
  recepcionId: number | null;
  habilitado: boolean;
  canalOrigen?: 'XML' | 'SIMULADOR' | string;
  esDocumentoSimulado?: boolean;
  sucursalId?: number | null;
  sucursalNombre?: string | null;
  ordenCompraNumero?: string | null;
  recepcionNumero?: string | null;
  recepcionIds?: number[];
  estadoProceso?: EstadoProcesoComprobanteProveedor;
  estadoValidacion?: string;
  tieneCuentaPorPagar?: boolean;
  cuentaPorPagarId?: number | null;
  cuentaPorPagarCodigo?: string | null;
  asientoContableId?: number | null;
  numeroAsiento?: string | null;
}

export interface ComprobanteProveedorDetalleDto extends ComprobanteProveedorListaDto {
  sucursalId?: number | null;
  estado?: string;
  rowVersion?: string;
}
