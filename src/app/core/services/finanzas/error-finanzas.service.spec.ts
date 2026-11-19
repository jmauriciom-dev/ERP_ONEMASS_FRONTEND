import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ErrorFinanzasService } from './error-finanzas.service';

describe('ErrorFinanzasService - Manejo Centralizado de Errores', () => {
  let errorService: ErrorFinanzasService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ErrorFinanzasService],
    });
    errorService = TestBed.inject(ErrorFinanzasService);
  });

  it('12. 409 por conflicto de RowVersion informa que el registro cambió, permite recargar y no reenvía automáticamente', () => {
    const errorHttp = new HttpErrorResponse({
      status: 409,
      statusText: 'Conflict',
      error: {
        title: 'Conflicto de concurrencia',
        detail: 'El registro ha sido modificado por otro usuario (RowVersion obsoleto).',
      },
    });

    const detalle = errorService.procesarError(errorHttp);

    expect(detalle.status).toBe(409);
    expect(detalle.categoria).toBe('CONFLICTO_ROW_VERSION');
    expect(detalle.esConflictoRowVersion).toBe(true);
    expect(detalle.requiereRecargar).toBe(true);
    expect(detalle.accionRecomendada).toBe('RECARGAR');
    expect(detalle.mensaje).toContain('ha sido modificado');
    expect(detalle.mensaje).toContain('recargue');
  });

  it('13a. 403 muestra mensaje de fuera de alcance territorial cuando involucra sucursales', () => {
    const errorHttp = new HttpErrorResponse({
      status: 403,
      statusText: 'Forbidden',
      error: {
        title: 'Acceso Denegado',
        detail: 'El comprobante pertenece a una sucursal fuera de su alcance operativo asignado.',
      },
    });

    const detalle = errorService.procesarError(errorHttp);

    expect(detalle.status).toBe(403);
    expect(detalle.categoria).toBe('NO_AUTORIZADO_SUCURSAL');
    expect(detalle.esErrorAlcanceTerritorial).toBe(true);
    expect(detalle.esSeparacionFunciones).toBe(false);
    expect(detalle.mensaje.toLowerCase()).toContain('sucursal');
  });

  it('13b. 403 muestra mensaje de separación de funciones cuando el creador/autorizador intenta ejecutar etapas prohibidas', () => {
    const errorHttp = new HttpErrorResponse({
      status: 403,
      statusText: 'Forbidden',
      error: {
        title: 'Separación de Funciones',
        detail: 'El autorizador asignado no puede ejecutar la orden de pago (separación de funciones).',
      },
    });

    const detalle = errorService.procesarError(errorHttp);

    expect(detalle.status).toBe(403);
    expect(detalle.categoria).toBe('SEPARACION_FUNCIONES');
    expect(detalle.esSeparacionFunciones).toBe(true);
    expect(detalle.esErrorAlcanceTerritorial).toBe(false);
    expect(detalle.titulo).toBe('Separación de funciones');
  });

  it('400 procesa errores de validación de campos', () => {
    const errorHttp = new HttpErrorResponse({
      status: 400,
      statusText: 'Bad Request',
      error: {
        title: 'Validation Error',
        detail: 'Uno o más campos son inválidos.',
        errors: {
          referenciaBancaria: ['La referencia bancaria es requerida.'],
        },
      },
    });

    const detalle = errorService.procesarError(errorHttp);

    expect(detalle.categoria).toBe('VALIDACION');
    expect(detalle.erroresValidacion).toBeDefined();
    expect(detalle.erroresValidacion?.['referenciaBancaria']).toContain(
      'La referencia bancaria es requerida.',
    );
  });

  it('409 por referencia bancaria repetida identifica duplicidad global', () => {
    const errorHttp = new HttpErrorResponse({
      status: 409,
      statusText: 'Conflict',
      error: {
        title: 'Referencia en uso',
        detail: 'La referencia bancaria ya ha sido registrada en otra orden de pago.',
      },
    });

    const detalle = errorService.procesarError(errorHttp);

    expect(detalle.categoria).toBe('CONFLICTO_REFERENCIA_BANCARIA');
    expect(detalle.esConflictoRowVersion).toBe(false);
    expect(detalle.requiereRecargar).toBe(false);
  });

  it('500 no expone stack trace ni sentencias SQL', () => {
    const errorHttp = new HttpErrorResponse({
      status: 500,
      statusText: 'Internal Server Error',
      error: {
        detail: 'SqlException: SELECT * FROM dbo.Pagos FAILED AT ... at System.Data.SqlClient...',
      },
    });

    const detalle = errorService.procesarError(errorHttp);

    expect(detalle.categoria).toBe('ERROR_SERVIDOR');
    expect(detalle.mensaje).not.toContain('SqlException');
    expect(detalle.mensaje).not.toContain('SELECT');
    expect(detalle.mensaje).toBe('Ocurrió un error en el servidor. Por favor intente más tarde.');
  });
});
