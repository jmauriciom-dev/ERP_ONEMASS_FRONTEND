import { HttpErrorResponse } from '@angular/common/http';
import { isDevMode } from '@angular/core';
import {
  MATRIZ_ACCESO_FASE4D,
  ROL_GENERAL_PRUEBAS,
} from '../../core/config/acceso.config';
import { FlujoEfectivoItemDto } from '../../core/models/finanzas';

export interface ClasificacionResultadoContable {
  tipo: 'UTILIDAD' | 'PERDIDA' | 'NEUTRO';
  etiqueta: string;
  icono: string;
  claseBadge: string;
  claseTexto: string;
}

/** Extrae el nombre de archivo de Content-Disposition (RFC 5987 filename*= o filename=). */
export function extraerNombreArchivoContentDisposition(
  contentDisposition: string | null | undefined,
  nombrePorDefecto: string,
): string {
  if (!contentDisposition?.trim()) {
    return nombrePorDefecto;
  }

  const utf8Match = /filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;\r\n]+)/i.exec(contentDisposition);
  if (utf8Match?.[1]) {
    try {
      const decodificado = decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''));
      if (decodificado) return sanitizarNombreArchivo(decodificado, nombrePorDefecto);
    } catch {
      return sanitizarNombreArchivo(utf8Match[1], nombrePorDefecto);
    }
  }

  const simpleMatch = /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;\r\n]+)/i.exec(
    contentDisposition,
  );
  const crudo = simpleMatch?.[1] ?? simpleMatch?.[2];
  if (crudo?.trim()) {
    return sanitizarNombreArchivo(crudo, nombrePorDefecto);
  }

  return nombrePorDefecto;
}

function sanitizarNombreArchivo(nombre: string, fallback: string): string {
  const limpio = nombre.trim().replace(/[/\\:*?"<>|]/g, '');
  return limpio || fallback;
}

/** Diferencia utilidades y pérdidas con texto e ícono accesibles (no depende solo del color). */
export function clasificarResultadoContable(importe: number): ClasificacionResultadoContable {
  const val = Number.isFinite(importe) ? importe : 0;
  if (val > 0.004) {
    return {
      tipo: 'UTILIDAD',
      etiqueta: 'UTILIDAD (+)',
      icono: 'bi-arrow-up-right-circle-fill',
      claseBadge: 'bg-success text-white',
      claseTexto: 'text-success',
    };
  }
  if (val < -0.004) {
    return {
      tipo: 'PERDIDA',
      etiqueta: 'PÉRDIDA (-)',
      icono: 'bi-arrow-down-right-circle-fill',
      claseBadge: 'bg-danger text-white',
      claseTexto: 'text-danger',
    };
  }
  return {
    tipo: 'NEUTRO',
    etiqueta: 'EQUILIBRIO (0.00)',
    icono: 'bi-dash-circle',
    claseBadge: 'bg-secondary text-white',
    claseTexto: 'text-secondary',
  };
}

/** Verifica si el usuario posee algún rol permitido para consultar/exportar Estados Financieros. */
export function tieneRolEstadosFinancieros(
  roles: readonly string[],
  modoDesarrollo = isDevMode(),
): boolean {
  const permitidos = new Set<string>(MATRIZ_ACCESO_FASE4D.ESTADOS_FINANCIEROS_LECTURA);
  if (modoDesarrollo) permitidos.add(ROL_GENERAL_PRUEBAS);
  return roles.some((r) => permitidos.has(r));
}

/** Normaliza `periodo` (`YYYY-MM` o `MM`) evitando contradicción con `ejercicio`. */
export function normalizarPeriodoConEjercicio(
  ejercicio: number | null | undefined,
  periodo: string | null | undefined,
): string | null {
  const limpio = periodo?.trim();
  if (!limpio) return null;

  if (/^\d{4}-\d{2}$/.test(limpio)) {
    return limpio;
  }
  if (/^\d{1,2}$/.test(limpio) && ejercicio) {
    return `${ejercicio}-${limpio.padStart(2, '0')}`;
  }
  return limpio;
}

/** Evita duplicidad visual en tablas de movimientos del flujo de efectivo. */
export function deduplicarMovimientosFlujo(
  movimientos: readonly FlujoEfectivoItemDto[] | null | undefined,
): FlujoEfectivoItemDto[] {
  if (!movimientos || movimientos.length === 0) return [];
  const vistos = new Set<string>();
  const resultado: FlujoEfectivoItemDto[] = [];

  for (const mov of movimientos) {
    const clave = `${mov.asientoContableId}|${mov.fechaContable}|${mov.cuentaContrapartida}|${mov.entrada}|${mov.salida}|${mov.neto}`;
    if (!vistos.has(clave)) {
      vistos.add(clave);
      resultado.push(mov);
    }
  }
  return resultado;
}

/** Si una petición responseType:'blob' falla con error JSON en Blob, lo parsea para ErrorFinanzasService. */
export async function resolverErrorHttpBlob(err: unknown): Promise<unknown> {
  if (err instanceof HttpErrorResponse && err.error instanceof Blob) {
    try {
      const texto = await err.error.text();
      let cuerpoParseado: unknown = texto;
      try {
        cuerpoParseado = JSON.parse(texto);
      } catch {
        cuerpoParseado = { mensaje: texto };
      }
      return new HttpErrorResponse({
        error: cuerpoParseado,
        headers: err.headers,
        status: err.status,
        statusText: err.statusText,
        url: err.url ?? undefined,
      });
    } catch {
      return err;
    }
  }
  return err;
}
