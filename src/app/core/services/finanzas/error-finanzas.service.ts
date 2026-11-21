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
    const mensajeServidor = body?.detail || body?.message || '';

    switch (status) {
      case 400:
        return {
          status,
          categoria: 'VALIDACION',
          titulo: 'Datos de entrada inválidos',
          mensaje: mensajeServidor || 'Los datos enviados contienen errores de validación.',
          erroresValidacion: body?.errors,
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'VERIFICAR_DATOS',
          timestamp,
        };

      case 401:
        return {
          status,
          categoria: 'SESION_EXPIRADA',
          titulo: 'Sesión no autorizada o expirada',
          mensaje: 'Su sesión ha caducado o no está autenticado. Por favor inicie sesión nuevamente.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'INICIAR_SESION',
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
          textoCompleto.includes('mismo usuario') ||
          textoCompleto.includes('separación') ||
          textoCompleto.includes('separacion') ||
          textoCompleto.includes('segregación') ||
          textoCompleto.includes('segregacion');

        let categoria: CategoriaErrorFinanzas = 'NO_AUTORIZADO_ROL';
        let titulo = 'Acceso denegado por rol';
        let mensaje = 'No tiene el rol requerido para ejecutar esta acción financiera.';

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
          timestamp,
        };

      case 409: {
        const textoCompleto = `${mensajeServidor} ${body?.title || ''} ${body?.type || ''}`.toLowerCase();
        const esRowVersion =
          textoCompleto.includes('rowversion') ||
          textoCompleto.includes('concurrencia') ||
          textoCompleto.includes('versión') ||
          textoCompleto.includes('version') ||
          textoCompleto.includes('modificado por otro');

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
              'La referencia bancaria ya ha sido utilizada en otra orden de pago. La referencia debe ser única globalmente.',
            esConflictoRowVersion: false,
            esErrorAlcanceTerritorial: false,
            esSeparacionFunciones: false,
            requiereRecargar: false,
            accionRecomendada: 'VERIFICAR_DATOS',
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
          timestamp,
        };
      }

      case 422:
        return {
          status,
          categoria: 'PRERREQUISITO_FUNCIONAL',
          titulo: 'Prerrequisito funcional no cumplido',
          mensaje:
            mensajeServidor ||
            'No se cumple un prerrequisito de negocio necesario para ejecutar esta operación.',
          esConflictoRowVersion: false,
          esErrorAlcanceTerritorial: false,
          esSeparacionFunciones: false,
          requiereRecargar: false,
          accionRecomendada: 'VERIFICAR_DATOS',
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
          timestamp,
        };
    }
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
