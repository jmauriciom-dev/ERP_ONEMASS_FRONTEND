import { SucursalAutorizadaDto } from './sucursal-contexto';

export type TipoAlcancePantalla = 'POR_SUCURSAL' | 'CORPORATIVA' | 'LOCAL_O_CONSOLIDADA';

export type MotivoCambioSucursal = 'inicial' | 'usuario' | 'modo' | 'limpieza';

export interface CambioSucursalEvento {
  anteriorId: number | null;
  nuevaId: number | null;
  sucursal: SucursalAutorizadaDto | null;
  consolidado: boolean;
  secuencia: number;
  motivo: MotivoCambioSucursal;
}

export interface ContextoConsultaSucursal {
  sucursalId: number | null;
  sucursalActivaId: number | null;
  sucursal: SucursalAutorizadaDto | null;
  consolidado: boolean;
  alcanceGlobalConsulta: boolean;
  alcanceGlobalOperacion: boolean;
  secuencia: number;
}

export interface ConfiguracionAlcancePantalla {
  prefijo: string;
  titulo: string;
  modulo: string;
  alcance: TipoAlcancePantalla;
  filtroBackendSoportado: boolean;
  notaAlcance?: string;
}

export interface ResultadoValidacionSucursalParam {
  valida: boolean;
  sucursalId: number | null;
  mensaje?: string;
}

export type ProtectorCambioSucursal = () => boolean | string;
