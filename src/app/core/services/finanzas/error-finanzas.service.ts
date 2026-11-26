import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
  BackendErrorDto,
  CategoriaErrorFinanzas,
  DetalleErrorFinanzas,
} from '../../models/finanzas/errores';

@Injectable({
  providedIn: 'root',
})
export class ErrorFinanzasService {
  obtenerMensajeUsuario(error: unknown): string {
    return this.procesarError(error).mensaje;
  }

  procesarError(error: unknown): DetalleErrorFinanzas {
    const timestamp = new Date().toISOString();

    if (!(error instanceof HttpErrorResponse)) {
      return {
        status: 0,
        categoria: 'DESCONOCIDO',
        titulo: 'Error inesperado',
        mensaje: 'Ocurrió un error inesperado en la aplicación.',
        esConflictoRowVersion: false,
        esErrorAlcanceTerritorial: false,
        esSeparacionFunciones: false,
        requiereRecargar: false,
        accionRecomendada: 'NINGUNA',
        timestamp,
      };
    }

    const status = error.status;
    const body = this.extraerCuerpoError(error.error);
    const traceId = typeof body?.traceId === 'string' && body.traceId.trim() ? body.traceId.trim() : undefined;
    const mensajeBruto = body?.detail || body?.mensaje || body?.message || '';
    const mensajeServidor = this.sanitizarMensaje(mensajeBruto);

    switch (status) {
      case 400: {
        const erroresTexto = this.formatearErroresValidacion(body?.errors);
        return {
          status,
          categoria: 'VALIDACION',
          titulo: this.sanitizarMensaje(body?.title) || 'Datos de entrada inválidos',
          mensaje:
            mensajeServidor ||
            erroresTexto ||
            'Revisa la información ingresada. Los datos enviados contienen errores de validación.',
          erroresValidacion: body?.errors,
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'VERIFICAR_DATOS',
          traceId,
          timestamp,
        };
      }

      case 401:
        return {
          status,
          categoria: 'SESION_EXPIRADA',
          titulo: 'Sesión no autorizada o expirada',
          mensaje: 'La sesión venció. Inicia sesión nuevamente.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'INICIAR_SESION',
          traceId,
          timestamp,
        };

      case 403: {
        const textoCompleto = `${mensajeServidor} ${body?.title || ''} ${body?.type || ''}`.toLowerCase();
        const esTerritorial =
          textoCompleto.includes('sucursal') ||
          textoCompleto.includes('alcance') ||
          textoCompleto.includes('territorial');
        const esSeparacion =
          textoCompleto.includes('creador no puede') ||
          textoCompleto.includes('autorizador no puede') ||
          textoCompleto.includes('ejecutor no puede') ||
          textoCompleto.includes('no puede aprobar') ||
          textoCompleto.includes('no puede ejecutar') ||
          textoCompleto.includes('no puede contabilizar') ||
          textoCompleto.includes('no puede autorizar') ||
          textoCompleto.includes('mismo usuario') ||
          textoCompleto.includes('separación') ||
          textoCompleto.includes('separacion') ||
          textoCompleto.includes('segregación') ||
          textoCompleto.includes('segregacion');

        let categoria: CategoriaErrorFinanzas = 'NO_AUTORIZADO_ROL';
        let titulo = 'Acceso denegado por rol';
        let mensaje = 'No tienes permiso para realizar esta operación.';

        if (esSeparacion) {
          categoria = 'SEPARACION_FUNCIONES';
          titulo = 'Separación de funciones';
          mensaje =
            mensajeServidor ||
            'Acceso denegado por principio de separación de funciones: no puede ejecutar ni autorizar etapas de procesos originados o resueltos previamente por usted.';
        } else if (esTerritorial) {
          categoria = 'NO_AUTORIZADO_SUCURSAL';
          titulo = 'Fuera de alcance territorial';
          mensaje =
            mensajeServidor ||
            'Acceso denegado: el registro u operación pertenece a una sucursal fuera de su alcance operativo asignado.';
        }

        return {
          status,
          categoria,
          titulo,
          mensaje,
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: esTerritorial,
          esSeparacionFunciones: esSeparacion,
          requiereRecargar: false,
          accionRecomendada: 'NINGUNA',
          traceId,
          timestamp,
        };
      }

      case 404:
        return {
          status,
          categoria: 'NO_ENCONTRADO',
          titulo: 'Registro no encontrado',
          mensaje:
            mensajeServidor ||
            'El registro solicitado no existe o se encuentra fuera de su alcance territorial.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'NINGUNA',
          traceId,
          timestamp,
        };

      case 409: {
        const textoCompleto = `${mensajeServidor} ${body?.title || ''} ${body?.type || ''}`.toLowerCase();
        const esRowVersion =
          textoCompleto.includes('rowversion') ||
          textoCompleto.includes('concurrencia') ||
          textoCompleto.includes('concurrentemente') ||
          textoCompleto.includes('versión') ||
          textoCompleto.includes('version') ||
          textoCompleto.includes('modificado por otro') ||
          textoCompleto.includes('modificada por otro') ||
          textoCompleto.includes('modificada concurrentemente') ||
          textoCompleto.includes('actualice antes de') ||
          textoCompleto.includes('recargue');

        const esReferencia =
          textoCompleto.includes('referencia') ||
          textoCompleto.includes('referencia bancaria');

        const esDuplicado =
          textoCompleto.includes('duplicad') ||
          textoCompleto.includes('ya existe') ||
          textoCompleto.includes('ya generada');

        if (esRowVersion) {
          return {
            status,
            categoria: 'CONFLICTO_ROW_VERSION',
            titulo: 'Conflicto de concurrencia',
            mensaje:
              'El registro ha sido modificado por otro usuario o proceso. Por favor recargue para obtener la versión más reciente antes de continuar.',
            esConflictoRowVersion: true,
            esErrorAlcanceTerritorial: false,
            esSeparacionFunciones: false,
            requiereRecargar: true,
            accionRecomendada: 'RECARGAR',
            traceId,
            timestamp,
          };
        }

        if (esReferencia) {
          return {
            status,
            categoria: 'CONFLICTO_REFERENCIA_BANCARIA',
            titulo: 'Referencia bancaria duplicada',
            mensaje:
              mensajeServidor ||
              'La referencia bancaria ya ha sido utilizada en otra operación financiera.',
            esConflictoRowVersion: false,
            esErrorAlcanceTerritorial: false,
            esSeparacionFunciones: false,
            requiereRecargar: false,
            accionRecomendada: 'VERIFICAR_DATOS',
            traceId,
            timestamp,
          };
        }

        if (esDuplicado) {
          return {
            status,
            categoria: 'CONFLICTO_DUPLICIDAD',
            titulo: 'Registro duplicado',
            mensaje:
              mensajeServidor ||
              'La operación ya fue procesada previamente o generaría un registro duplicado.',
            esConflictoRowVersion: false,
            esErrorAlcanceTerritorial: false,
            esSeparacionFunciones: false,
            requiereRecargar: false,
            accionRecomendada: 'NINGUNA',
            traceId,
            timestamp,
          };
        }

        return {
          status,
          categoria: 'CONFLICTO_ESTADO',
          titulo: 'Conflicto de estado',
          mensaje:
            mensajeServidor ||
            'El registro se encuentra en un estado que no permite ejecutar la operación solicitada.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'VERIFICAR_DATOS',
          traceId,
          timestamp,
        };
      }

      case 422:
        return {
          status,
          categoria: 'PRERREQUISITO_FUNCIONAL',
          titulo: 'Regla operativa incumplida',
          mensaje:
            mensajeServidor ||
            'No se cumple un prerrequisito de negocio necesario para ejecutar esta operación.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'VERIFICAR_DATOS',
          traceId,
          timestamp,
        };

      case 500:
      default:
        return {
          status,
          categoria: 'ERROR_SERVIDOR',
          titulo: 'Error en el servidor',
          mensaje: 'Ocurrió un error en el servidor. Por favor intente más tarde.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'NINGUNA',
          traceId,
          timestamp,
        };
    }
  }

  private formatearErroresValidacion(errores?: Record<string, string[]>): string {
    if (!errores) return '';
    const mensajes: string[] = [];
    for (const [campo, lista] of Object.entries(errores)) {
      if (Array.isArray(lista) && lista.length > 0) {
        const limpio = this.sanitizarMensaje(lista[0]);
        if (limpio) mensajes.push(`${campo}: ${limpio}`);
      }
    }
    return mensajes.join(' | ');
  }

  private sanitizarMensaje(texto: string | undefined | null): string {
    if (!texto) return '';
    const trimmed = String(texto).trim();
    if (!trimmed) return '';
    const patronSensible =
      /stack\s*trace|sqlexception|sqlclient|sql\s*server|system\.|microsoft\.|inner\s+exception|data\s+source=|initial\s+catalog=|password=|pwd=|authorization\s*:|bearer\s+[a-z0-9._-]+|eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+|\b(select|insert|update|delete)\b[\s\S]*\b(from|into|set|where)\b/i;
    return patronSensible.test(trimmed) ? '' : trimmed;
  }

  private extraerCuerpoError(raw: unknown): BackendErrorDto | null {
    if (!raw) return null;
    if (typeof raw === 'object') {
      return raw as BackendErrorDto;
    }
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as BackendErrorDto;
      } catch {
        return { message: raw };
      }
    }
    return null;
  }
}
