import { isDevMode } from '@angular/core';
import { ROL_GENERAL_PRUEBAS } from '../../core/config/acceso.config';
import {
  CodigoLibroElectronico,
  EstadoGeneracionLibroElectronico,
  PoliticaInicioDepreciacion,
  SistemaLibroElectronico,
} from '../../core/models/finanzas';
import { extraerNombreArchivoContentDisposition } from './estados-financieros.util';

export function usuarioTienePermisoFase5(
  rolesUsuario: readonly string[] | null | undefined,
  rolesPermitidos: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  if (!rolesUsuario || rolesUsuario.length === 0) return false;
  const activos = rolesUsuario.filter((r) => modoDesarrollo || r !== ROL_GENERAL_PRUEBAS);
  return activos.some((rol) => {
    if (rol === 'ADMIN_ERP' && !rolesPermitidos.includes('ADMIN_ERP')) {
      return false;
    }
    if (modoDesarrollo && rol === ROL_GENERAL_PRUEBAS) {
      return true;
    }
    return rolesPermitidos.includes(rol);
  });
}

export interface CatalogoOpcionDto<T extends string = string> {
  codigo: T;
  etiqueta: string;
  descripcion?: string;
}

export interface InsigniaVisualEstado {
  etiqueta: string;
  icono: string;
  claseBadge: string;
}

export const CLASES_ACTIVO_FIJO_CATALOGO: readonly {
  id: number;
  codigo: string;
  nombre: string;
  tasaAnual: number;
  vidaUtilMeses: number;
}[] = [
  {
    id: 1,
    codigo: 'REFRIG',
    nombre: 'Equipos de Refrigeración y Cámaras Frío',
    tasaAnual: 10,
    vidaUtilMeses: 120,
  },
  {
    id: 2,
    codigo: 'COMPUTO',
    nombre: 'Equipos de Cómputo y Terminales POS',
    tasaAnual: 25,
    vidaUtilMeses: 48,
  },
  {
    id: 3,
    codigo: 'MOBILIARIO',
    nombre: 'Racks Metálicos, Góndolas y Mobiliario',
    tasaAnual: 10,
    vidaUtilMeses: 120,
  },
];

export const POLITICAS_INICIO_DEPRECIACION: readonly CatalogoOpcionDto<PoliticaInicioDepreciacion>[] = [
  {
    codigo: 'MES_CAPITALIZACION',
    etiqueta: 'Mes de capitalización (mes completo)',
  },
  {
    codigo: 'MES_SIGUIENTE',
    etiqueta: 'Mes siguiente a la fecha de inicio',
  },
  {
    codigo: 'PRORRATA_DIARIA',
    etiqueta: 'Prorrata diaria del primer mes',
  },
];

/** Catálogo N° 09 SUNAT (Anexo N° 8 - R.S. N° 097-2012/SUNAT) - Nota de Crédito. */
export const CATALOGO_09_MOTIVOS_NC: readonly CatalogoOpcionDto[] = [
  { codigo: '01', etiqueta: '01 - Anulación de la operación' },
  { codigo: '02', etiqueta: '02 - Anulación por error en el RUC' },
  { codigo: '03', etiqueta: '03 - Corrección por error en la descripción' },
  { codigo: '04', etiqueta: '04 - Descuento global' },
  { codigo: '05', etiqueta: '05 - Descuento por ítem' },
  { codigo: '06', etiqueta: '06 - Devolución total' },
  { codigo: '07', etiqueta: '07 - Devolución por ítem' },
  { codigo: '08', etiqueta: '08 - Bonificación' },
  { codigo: '09', etiqueta: '09 - Disminución en el valor' },
  { codigo: '10', etiqueta: '10 - Otros conceptos' },
];

/** Catálogo N° 10 SUNAT - Nota de Débito. */
export const CATALOGO_10_MOTIVOS_ND: readonly CatalogoOpcionDto[] = [
  { codigo: '01', etiqueta: '01 - Intereses por mora' },
  { codigo: '02', etiqueta: '02 - Aumento en el valor' },
  { codigo: '03', etiqueta: '03 - Penalidades / otros conceptos' },
];

export const LIBROS_ELECTRONICOS_CATALOGO: readonly {
  codigo: CodigoLibroElectronico;
  sistema: SistemaLibroElectronico;
  nombre: string;
  versionSugerida: string;
}[] = [
  {
    codigo: '050100',
    sistema: 'PLE',
    nombre: 'Libro Diario 5.1',
    versionSugerida: '5.1',
  },
  {
    codigo: '060100',
    sistema: 'PLE',
    nombre: 'Libro Mayor 6.1',
    versionSugerida: '6.1',
  },
  {
    codigo: '080100',
    sistema: 'PLE',
    nombre: 'Registro de Compras 8.1',
    versionSugerida: '8.1',
  },
  {
    codigo: '140100',
    sistema: 'PLE',
    nombre: 'Registro de Ventas 14.1',
    versionSugerida: '14.1',
  },
  {
    codigo: '080400',
    sistema: 'SIRE',
    nombre: 'RCE SIRE (Registro de Compras Electrónico)',
    versionSugerida: 'SIRE-RCE',
  },
  {
    codigo: '140400',
    sistema: 'SIRE',
    nombre: 'RVIE SIRE (Registro de Ventas e Ingresos Electrónico)',
    versionSugerida: 'SIRE-RVIE',
  },
];

export function extraerNombreArchivoFase5(
  contentDisposition: string | null | undefined,
  nombrePorDefecto: string,
): string {
  return extraerNombreArchivoContentDisposition(contentDisposition, nombrePorDefecto);
}

/** Dispara la descarga directa del Blob recibido desde el Backend sin reconstruirlo en JS. */
export function descargarArchivoBlob(blob: Blob, nombreArchivo: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombreArchivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function etiquetaClaseActivo(claseActivoId: number, nombreServidor?: string | null): string {
  if (nombreServidor?.trim()) return nombreServidor.trim();
  const encontrada = CLASES_ACTIVO_FIJO_CATALOGO.find((c) => c.id === claseActivoId);
  return encontrada ? encontrada.nombre : `Clase #${claseActivoId}`;
}

export function etiquetaMotivoLibroOmitidoDepreciacion(codigoMotivo: string): string {
  const mapa: Record<string, string> = {
    DADO_DE_BAJA: 'Dado de baja',
    PENDIENTE_CAPITALIZAR: 'Pendiente de capitalizar',
    TOTALMENTE_DEPRECIADO: 'Totalmente depreciado',
    DEPRECIACION_SUSPENDIDA: 'Depreciación suspendida',
    YA_DEPRECIADO_PERIODO: 'Ya depreciado en el período',
    SIN_PARAMETRIZACION_VIGENTE: 'Sin parametrización vigente',
    ANTES_DE_INICIO_DEPRECIACION: 'Antes del inicio de depreciación',
  };
  return mapa[codigoMotivo] ?? codigoMotivo;
}

export function badgeEstadoFase5(estado: string): InsigniaVisualEstado {
  const norm = (estado || '').toUpperCase().trim();
  switch (norm) {
    case 'BORRADOR':
      return {
        etiqueta: 'Borrador',
        icono: 'bi-pencil-square',
        claseBadge: 'bg-secondary text-white',
      };
    case 'EMITIDA':
    case 'CALCULADA':
    case 'GENERADA':
      return {
        etiqueta: norm === 'EMITIDA' ? 'Emitida' : norm === 'CALCULADA' ? 'Calculada' : 'Generada',
        icono: 'bi-file-earmark-check',
        claseBadge: 'bg-primary text-white',
      };
    case 'DEPOSITADA':
      return {
        etiqueta: 'Depositada',
        icono: 'bi-bank',
        claseBadge: 'bg-info text-dark',
      };
    case 'APLICADA':
      return {
        etiqueta: 'Aplicada',
        icono: 'bi-check2-circle',
        claseBadge: 'bg-info text-dark',
      };
    case 'CONTABILIZADA':
    case 'ACTIVO':
    case 'CERRADA':
      return {
        etiqueta:
          norm === 'CONTABILIZADA'
            ? 'Contabilizada'
            : norm === 'CERRADA'
              ? 'Cerrada'
              : 'Activo',
        icono: 'bi-shield-check',
        claseBadge: 'bg-success text-white',
      };
    case 'DEPRECIADO_TOTAL':
      return {
        etiqueta: 'Depreciado total',
        icono: 'bi-check-all',
        claseBadge: 'bg-dark text-white',
      };
    case 'PENDIENTE_CAPITALIZAR':
      return {
        etiqueta: 'Pendiente de capitalizar',
        icono: 'bi-hourglass-split',
        claseBadge: 'bg-warning text-dark',
      };
    case 'REVERTIDA':
    case 'ANULADA':
      return {
        etiqueta: norm === 'ANULADA' ? 'Anulada' : 'Revertida',
        icono: 'bi-arrow-counterclockwise',
        claseBadge: 'bg-danger text-white',
      };
    default:
      return {
        etiqueta: estado || 'Desconocido',
        icono: 'bi-info-circle',
        claseBadge: 'bg-light text-dark border',
      };
  }
}

export function badgeEstadoLibroElectronico(
  estado: EstadoGeneracionLibroElectronico | string,
  tieneEvidenciaOficialSunat = false,
): InsigniaVisualEstado {
  switch (estado) {
    case 'GENERADO_PARA_REVISION':
      return {
        etiqueta: 'Generado para revisión',
        icono: 'bi-file-earmark-text',
        claseBadge: 'bg-secondary text-white',
      };
    case 'VALIDADO_INTERNAMENTE':
      return {
        etiqueta: 'Validado internamente',
        icono: 'bi-clipboard2-check',
        claseBadge: 'bg-info text-dark',
      };
    case 'LISTO_PARA_PRESENTACION':
      return {
        etiqueta: 'Listo para presentación',
        icono: 'bi-box-arrow-up-right',
        claseBadge: 'bg-primary text-white',
      };
    case 'PROPUESTA_SIRE':
      return {
        etiqueta: 'Propuesta SIRE',
        icono: 'bi-journal-code',
        claseBadge: 'bg-warning text-dark',
      };
    case 'ACEPTADO_POR_SUNAT':
      return tieneEvidenciaOficialSunat
        ? {
            etiqueta: 'Aceptado por SUNAT (evidencia verificada)',
            icono: 'bi-patch-check-fill',
            claseBadge: 'bg-success text-white',
          }
        : {
            etiqueta: 'Sin evidencia oficial SUNAT',
            icono: 'bi-exclamation-triangle-fill',
            claseBadge: 'bg-danger text-white',
          };
    default:
      return {
        etiqueta: estado || 'Desconocido',
        icono: 'bi-question-circle',
        claseBadge: 'bg-light text-dark border',
      };
  }
}

export function validarNotaCreditoDebitoPrevia(params: {
  tipoNota: 'NOTA_CREDITO' | 'NOTA_DEBITO';
  comprobanteOrigenId: number | null;
  serie: string;
  numero: string;
  codigoMotivoSunat: string;
  motivoSustento: string;
  monedaCodigo: string;
  tipoCambio: number | null | undefined;
  importeTotal: number;
  saldoDisponibleOrigen?: number | null;
}): string | null {
  if (!params.comprobanteOrigenId || params.comprobanteOrigenId <= 0) {
    return 'Debes seleccionar un comprobante original válido mediante búsqueda real.';
  }
  if (!params.serie.trim() || !params.numero.trim()) {
    return 'La serie y el correlativo de la nota son obligatorios.';
  }
  if (!params.codigoMotivoSunat.trim()) {
    return 'Debes seleccionar el motivo oficial según catálogo SUNAT.';
  }
  if (params.motivoSustento.trim().length < 5) {
    return 'El sustento de la nota debe tener al menos 5 caracteres.';
  }
  if ((params.monedaCodigo || 'PEN').toUpperCase() !== 'PEN') {
    const tc = Number(params.tipoCambio ?? 0);
    if (!Number.isFinite(tc) || tc <= 0) {
      return 'El tipo de cambio es obligatorio y debe ser mayor a cero para moneda extranjera.';
    }
  }
  if (!Number.isFinite(params.importeTotal) || params.importeTotal <= 0) {
    return 'El importe total de la nota debe ser mayor que cero.';
  }
  if (
    params.tipoNota === 'NOTA_CREDITO' &&
    params.saldoDisponibleOrigen !== null &&
    params.saldoDisponibleOrigen !== undefined &&
    params.importeTotal > Number((params.saldoDisponibleOrigen + 0.005).toFixed(2))
  ) {
    return `La Nota de Crédito (S/ ${params.importeTotal.toFixed(2)}) no puede superar el saldo disponible del comprobante/cuenta (${params.saldoDisponibleOrigen.toFixed(2)}).`;
  }
  return null;
}

export function validarAplicacionImporteSaldo(
  importeAplicar: number,
  saldoDisponible: number,
): string | null {
  if (!Number.isFinite(importeAplicar) || importeAplicar <= 0) {
    return 'El importe a aplicar debe ser mayor que cero.';
  }
  if (importeAplicar > Number((saldoDisponible + 0.005).toFixed(2))) {
    return `El importe a aplicar (${importeAplicar.toFixed(2)}) supera el saldo disponible (${saldoDisponible.toFixed(2)}).`;
  }
  return null;
}

export function transicionesPermitidasLibroElectronico(
  sistema: SistemaLibroElectronico,
  puedeDeclararListo: boolean,
): CatalogoOpcionDto<Exclude<EstadoGeneracionLibroElectronico, 'ACEPTADO_POR_SUNAT'>>[] {
  const opciones: CatalogoOpcionDto<
    Exclude<EstadoGeneracionLibroElectronico, 'ACEPTADO_POR_SUNAT'>
  >[] = [
    { codigo: 'GENERADO_PARA_REVISION', etiqueta: 'Generado para revisión' },
    { codigo: 'VALIDADO_INTERNAMENTE', etiqueta: 'Validado internamente' },
  ];
  if (sistema === 'SIRE') {
    opciones.push({ codigo: 'PROPUESTA_SIRE', etiqueta: 'Propuesta SIRE' });
  }
  if (puedeDeclararListo) {
    opciones.push({ codigo: 'LISTO_PARA_PRESENTACION', etiqueta: 'Listo para presentación' });
  }
  return opciones;
}
