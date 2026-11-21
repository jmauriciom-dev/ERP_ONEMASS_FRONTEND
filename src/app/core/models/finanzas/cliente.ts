/**
 * Modelos para Clientes según contrato API Fase 2 (Contabilidad y Finanzas).
 */

export type TipoDocumentoCliente = 'RUC' | 'DNI' | 'CE' | 'PASAPORTE';

export interface ClienteListaDto {
  clienteId: number;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial: string;
  monedaCodigo: string;
  condicionPagoId?: number | null;
  condicionPagoNombre?: string | null;
  limiteCredito?: number | null;
  correo?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  estado?: string;
  habilitado: boolean;
  rowVersion?: string;
}

export type ClienteDetalleDto = ClienteListaDto;

export interface CrearClienteDto {
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial: string;
  monedaCodigo: string;
  condicionPagoId: number;
  limiteCredito: number;
}

export interface CrearClienteResponseDto extends ClienteDetalleDto {
  tipoResultado?: 'CREADO' | 'EXISTENTE';
  mensaje?: string;
}
