import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../../core/services/auth';
import { ComprobantesProveedorService } from '../../../core/services/finanzas/comprobantes-proveedor.service';
import { CuentasPorPagarService } from '../../../core/services/finanzas/cuentas-por-pagar.service';
import { ProgramacionesPagoService } from '../../../core/services/finanzas/programaciones-pago.service';
import { AutorizacionesPagoService } from '../../../core/services/finanzas/autorizaciones-pago.service';
import { OrdenesPagoService } from '../../../core/services/finanzas/ordenes-pago.service';
import { PagosProveedorService } from '../../../core/services/finanzas/pagos-proveedor.service';
import { AsientosContablesService } from '../../../core/services/finanzas/asientos-contables.service';
import { CuentasBancariasService } from '../../../core/services/finanzas/cuentas-bancarias.service';
import { ContextoSucursalFinanzasService } from '../../../core/services/finanzas/contexto-sucursal-finanzas.service';
import { ValidacionTresViasService } from '../services/validacion-tres-vias.service';

import { ComprobantesProveedor } from './comprobantes-proveedor/comprobantes-proveedor';
import { ValidacionTresVias } from './validacion-tres-vias/validacion-tres-vias';
import { CuentasPorPagarLista } from './cuentas-por-pagar-lista/cuentas-por-pagar-lista';
import { CuentaPorPagarDetalle } from './cuenta-por-pagar-detalle/cuenta-por-pagar-detalle';
import { ProgramarPago } from './programar-pago/programar-pago';
import { ProgramacionPagoDetalle } from './programacion-pago-detalle/programacion-pago-detalle';
import { AutorizacionesPago } from './autorizaciones-pago/autorizaciones-pago';
import { OrdenesPago } from './ordenes-pago/ordenes-pago';
import { PagosProveedor } from './pagos-proveedor/pagos-proveedor';
import { AsientosContables } from './asientos-contables/asientos-contables';

describe('Pruebas Unitarias de Pantallas Operativas Financieras', () => {
  const crearAuthMock = (roles: string[]) => ({
    rolActual: () => roles[0] || '',
    roles: () => roles,
    usuario: () => ({ usuarioId: 1, nombre: 'Test User', roles }),
    tieneRol: (...rolesPermitidos: string[]) => rolesPermitidos.some(r => roles.includes(r)),
    tieneAlgunRol: (rolesPermitidos: string[]) => rolesPermitidos.some(r => roles.includes(r)),
    sucursalActivaId: () => 1,
    sucursalActiva: () => ({ sucursalId: 1, nombre: 'Principal', puedeConsultar: true, puedeOperar: true }),
    sucursales: () => [{ sucursalId: 1, nombre: 'Principal', puedeConsultar: true, puedeOperar: true }],
    alcanceSucursales: () => ({ alcanceGlobalConsulta: false, alcanceGlobalOperacion: false }),
  });

  // =========================================================================
  // 1. Renderizado de estado cargando, vacío y con datos en bandeja de comprobantes
  // =========================================================================
  it('1. Debe manejar estados cargando, vacío y con datos en ComprobantesProveedor', () => {
    const mockService = {
      listar: vi.fn().mockReturnValue(of([])),
    };

    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ComprobantesProveedorService, useValue: mockService },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    const comp = fixture.componentInstance;
    expect(comp.cargando).toBe(false);
    expect(comp.comprobantes.length).toBe(0);

    mockService.listar.mockReturnValue(of([
      {
        comprobanteProveedorId: 1,
        proveedorNombre: 'Proveedor Test SAC',
        proveedorRuc: '20123456789',
        tipoComprobanteCodigo: 'FAC',
        serie: 'F001',
        numero: '00000123',
        fechaEmision: '2026-11-19',
        monedaCodigo: 'PEN',
        importeTotal: 1500,
        estadoValidacion: 'Validado',
        tieneCuentaPorPagar: false,
      },
    ]));

    comp.listar();
    expect(comp.comprobantes.length).toBe(1);
    expect(comp.comprobantes[0].serie).toBe('F001');
  });

  // =========================================================================
  // 2. Comprobante: botón de generar CxP deshabilitado si ya existe CxP o no está validado
  // =========================================================================
  it('2. Comprobante: botón de generar CxP deshabilitado si ya existe CxP o no está validado', () => {
    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ComprobantesProveedorService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    const comp = fixture.componentInstance;

    const c1 = {
      comprobanteProveedorId: 1,
      proveedorNombre: 'Prov 1',
      proveedorRuc: '20111111111',
      tipoComprobanteCodigo: 'FAC',
      serie: 'F001',
      numero: '1',
      fechaEmision: '2026-11-19',
      monedaCodigo: 'PEN',
      importeTotal: 100,
      estadoValidacion: 'Pendiente',
      tieneCuentaPorPagar: false,
    };
    const c2 = { ...c1, comprobanteProveedorId: 2, estadoValidacion: 'Validado', tieneCuentaPorPagar: true };
    const c3 = { ...c1, comprobanteProveedorId: 3, estadoValidacion: 'Validado', tieneCuentaPorPagar: false };

    expect(comp.puedeGenerarCuentaPorPagar(c1 as any)).toBe(false);
    expect(comp.puedeGenerarCuentaPorPagar(c2 as any)).toBe(false);
    expect(comp.puedeGenerarCuentaPorPagar(c3 as any)).toBe(true);
  });

  // =========================================================================
  // 3. Validación tres vías: visualización correcta de discrepancias
  // =========================================================================
  it('3. Validación tres vías: visualización correcta de discrepancias (precios, cantidades, observaciones)', () => {
    const mockValService = {
      obtener: vi.fn().mockReturnValue(of({
        validacionDocumentariaId: 1,
        comprobanteProveedorId: 1,
        resultadoCodigo: 'DISCREPANTE',
        fechaValidacion: '2026-11-19',
        expedienteCompleto: true,
        proveedorValido: true,
        comprobanteValido: true,
        comprobanteDuplicado: false,
        documentosCoincidentes: false,
        observacionGeneral: 'Discrepancia en precio unitario y cantidad recibida',
        factura: { serie: 'F001', numero: '1', proveedorId: 1, monedaCodigo: 'PEN', subtotal: 100, impuesto: 18, importeTotal: 118 },
        ordenCompra: null,
        recepcion: null,
        lineas: [
          {
            numeroLinea: 1,
            productoId: 1,
            codigoProductoProveedor: 'P1',
            descripcion: 'Producto 1',
            cantidadOrdenada: 10,
            cantidadRecibida: 8,
            cantidadFacturada: 10,
            precioOrden: 10,
            precioFactura: 12,
            subtotalFactura: 120,
            impuestoFactura: 21.6,
            totalFactura: 141.6,
            productoCoincide: true,
            cantidadCoincide: false,
            precioCoincide: false,
          },
        ],
      })),
      obtenerCuentaPorPagar: vi.fn().mockReturnValue(of({ existe: false })),
    };

    TestBed.configureTestingModule({
      imports: [ValidacionTresVias],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ValidacionTresViasService, useValue: mockValService },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
        },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(ValidacionTresVias);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    expect(comp.validacion?.resultadoCodigo).toBe('DISCREPANTE');
    expect(comp.validacion?.documentosCoincidentes).toBe(false);
    expect(comp.validacion?.lineas[0].precioCoincide).toBe(false);
    expect(comp.validacion?.lineas[0].cantidadCoincide).toBe(false);
    expect(comp.validacion?.observacionGeneral).toContain('Discrepancia');
  });

  // =========================================================================
  // 4. Detalle de CxP: cuotas ordenadas por número y cálculo correcto de pendientes
  // =========================================================================
  it('4. Detalle de CxP: cuotas ordenadas por número y cálculo correcto de cuotas pendientes', () => {
    TestBed.configureTestingModule({
      imports: [CuentaPorPagarDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } },
        },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(CuentaPorPagarDetalle);
    const comp = fixture.componentInstance;
    comp.cuenta = {
      cuentaPorPagarId: 10,
      codigo: 'CXP-00010',
      fechaRegistro: '2026-11-19',
      fechaVencimiento: '2026-12-19',
      monedaCodigo: 'PEN',
      tipoCambio: 1.0,
      importeOriginal: 1000,
      importeMonedaBase: 1000,
      saldoPendiente: 600,
      estado: 'ParcialmentePagada',
      bloqueada: false,
      motivoBloqueo: null,
      proveedor: { proveedorId: 1, ruc: '20123456789', nombre: 'Proveedor Test' },
      comprobante: { comprobanteProveedorId: 1, tipoCodigo: 'FAC', serie: 'F001', numero: '1', fechaEmision: '2026-11-19', importeTotal: 1000, ordenCompraId: null, recepcionId: null },
      condicionPago: { codigo: '30D', nombre: 'Crédito 30 días', diasCredito: 30, cantidadCuotas: 3 },
      cuotas: [
        { cuotaCuentaPorPagarId: 3, numeroCuota: 3, fechaVencimiento: '2027-01-19', importeCuota: 300, saldoCuota: 300 },
        { cuotaCuentaPorPagarId: 1, numeroCuota: 1, fechaVencimiento: '2026-11-19', importeCuota: 400, saldoCuota: 0 },
        { cuotaCuentaPorPagarId: 2, numeroCuota: 2, fechaVencimiento: '2026-12-19', importeCuota: 300, saldoCuota: 300 },
      ],
      movimientos: [],
    };

    expect(comp.cuotasOrdenadas.map(c => c.numeroCuota)).toEqual([1, 2, 3]);
    expect(comp.cuotasPendientes.length).toBe(2);
    expect(comp.cuotasPendientes.map(c => c.numeroCuota)).toEqual([2, 3]);
  });

  // =========================================================================
  // 5. Detalle de CxP: botón 'Programar pago' solo si no está bloqueada y tiene cuotas con saldo
  // =========================================================================
  it('5. Detalle de CxP: puedeProgramarPago es false si bloqueada o sin saldo', () => {
    TestBed.configureTestingModule({
      imports: [CuentaPorPagarDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } },
        },
        { provide: AuthService, useValue: crearAuthMock(['PROGRAMADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(CuentaPorPagarDetalle);
    const comp = fixture.componentInstance;
    comp.cuenta = {
      cuentaPorPagarId: 10,
      codigo: 'CXP-00010',
      fechaRegistro: '2026-11-19',
      fechaVencimiento: '2026-12-19',
      monedaCodigo: 'PEN',
      tipoCambio: 1.0,
      importeOriginal: 1000,
      importeMonedaBase: 1000,
      saldoPendiente: 300,
      estado: 'Pendiente',
      bloqueada: true,
      motivoBloqueo: 'Disputa comercial',
      proveedor: { proveedorId: 1, ruc: '20123456789', nombre: 'Proveedor Test' },
      comprobante: {} as any,
      condicionPago: {} as any,
      cuotas: [{ cuotaCuentaPorPagarId: 1, numeroCuota: 1, fechaVencimiento: '2026-11-19', importeCuota: 300, saldoCuota: 300 }],
      movimientos: [],
    };

    expect(comp.puedeProgramarPago).toBe(false);

    // Desbloqueada pero cuota pagada
    comp.cuenta.bloqueada = false;
    comp.cuenta.cuotas[0].saldoCuota = 0;
    comp.cuenta.estado = 'Pagada';
    expect(comp.puedeProgramarPago).toBe(false);

    // Desbloqueada con saldo pendiente
    comp.cuenta.cuotas[0].saldoCuota = 300;
    comp.cuenta.estado = 'Pendiente';
    expect(comp.puedeProgramarPago).toBe(true);
  });

  // =========================================================================
  // 6. Programar pago: validación de formulario reactivo y campos obligatorios
  // =========================================================================
  it('6. Programar pago: formulario reactivo invalida si campos faltan o saldo no es positivo', () => {
    TestBed.configureTestingModule({
      imports: [ProgramarPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ cuentaPorPagarId: '10' }),
              queryParamMap: convertToParamMap({ cuotaId: '1' }),
            },
          },
        },
        { provide: AuthService, useValue: crearAuthMock(['PROGRAMADOR_PAGOS']) },
      ],
    });

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(ProgramarPago);
    const comp = fixture.componentInstance;
    comp.form.patchValue({
      fechaProgramacion: '',
      fechaPropuestaPago: '',
      importeProgramado: 0,
    });

    expect(comp.form.valid).toBe(false);
  });

  // =========================================================================
  // 7. Programar pago: bloqueo si cuotas pertenecen a sucursales distintas
  // =========================================================================
  it('7. Programar pago: rechaza cuotas de sucursales distintas usando ContextoSucursalFinanzasService', () => {
    TestBed.configureTestingModule({
      providers: [
        ContextoSucursalFinanzasService,
        { provide: AuthService, useValue: crearAuthMock(['PROGRAMADOR_PAGOS']) },
      ],
    });

    const ctxService = TestBed.inject(ContextoSucursalFinanzasService);
    const res = ctxService.validarProgramacionSucursalUnica([1, 2]);
    expect(res.valida).toBe(false);
    expect(res.error).toBe('Todas las cuotas deben pertenecer a una única sucursal operable. Se rechazan programaciones multisucursal.');
  });

  // =========================================================================
  // 8. Programar pago: no incluye UsuarioId ni SucursalId en el DTO de envío
  // =========================================================================
  it('8. Programar pago: DTO de envío contiene únicamente los campos autorizados por el contrato', () => {
    const mockProgService = {
      crear: vi.fn().mockReturnValue(of({ programacionPagoId: 99, codigo: 'PRG-00099' })),
    };
    const mockCxPService = {
      obtenerPorId: vi.fn().mockReturnValue(of({
        cuentaPorPagarId: 10,
        codigo: 'CXP-00010',
        monedaCodigo: 'PEN',
        bloqueada: false,
        proveedor: { proveedorId: 1, nombre: 'Proveedor Test', ruc: '20123456789' },
        comprobante: { tipoCodigo: 'FAC', serie: 'F001', numero: '00001' },
        cuotas: [{ cuotaCuentaPorPagarId: 1, numeroCuota: 1, saldoCuota: 250, fechaVencimiento: '2026-12-01' }],
      })),
    };

    TestBed.configureTestingModule({
      imports: [ProgramarPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ProgramacionesPagoService, useValue: mockProgService },
        { provide: CuentasPorPagarService, useValue: mockCxPService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ cuentaPorPagarId: '10' }),
              queryParamMap: convertToParamMap({ cuotaId: '1' }),
            },
          },
        },
        { provide: AuthService, useValue: crearAuthMock(['PROGRAMADOR_PAGOS']) },
      ],
    });

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(ProgramarPago);
    const comp = fixture.componentInstance;
    comp.cuenta = {
      cuentaPorPagarId: 10,
      codigo: 'CXP-10',
      monedaCodigo: 'PEN',
      bloqueada: false,
      proveedor: { proveedorId: 1, nombre: 'Proveedor Test', ruc: '20123456789' },
      comprobante: { tipoCodigo: 'FAC', serie: 'F001', numero: '1' },
    } as any;
    comp.cuota = {
      cuotaCuentaPorPagarId: 1,
      numeroCuota: 1,
      saldoCuota: 250,
      fechaVencimiento: '2026-12-01',
    } as any;

    fixture.detectChanges();

    comp.form.patchValue({
      fechaProgramacion: '2026-11-19',
      fechaPropuestaPago: '2026-11-25',
      monedaCodigo: 'PEN',
      importeProgramado: 250,
      prioridad: 1,
      descuentoProntoPago: 0,
    });

    comp.confirmar();

    expect(mockProgService.crear).toHaveBeenCalledTimes(1);
    const dtoEnviado = mockProgService.crear.mock.calls[0][0];

    expect((dtoEnviado as any).usuarioId).toBeUndefined();
    expect((dtoEnviado as any).sucursalId).toBeUndefined();
    expect(dtoEnviado.detalles[0].usuarioId).toBeUndefined();
    expect(dtoEnviado.detalles[0].sucursalId).toBeUndefined();
    expect(dtoEnviado.fechaProgramacion).toBe('2026-11-19');
    expect(dtoEnviado.detalles[0].importeProgramado).toBe(250);
  });

  // =========================================================================
  // 9. Detalle de programación: botón 'Enviar a autorización' deshabilitado si no está en Borrador
  // =========================================================================
  it('9. Detalle de programación: puedeEnviarAutorizacion solo en Borrador, Generada u Observada', () => {
    TestBed.configureTestingModule({
      imports: [ProgramacionPagoDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
        },
        { provide: AuthService, useValue: crearAuthMock(['PROGRAMADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(ProgramacionPagoDetalle);
    const comp = fixture.componentInstance;
    comp.programacion = {
      programacionPagoId: 1,
      codigo: 'PRG-1',
      estado: 'Aprobada',
      fechaProgramacion: '2026-11-19',
      fechaPropuestaPago: '2026-11-20',
      monedaCodigo: 'PEN',
      importeTotal: 500,
      habilitado: true,
      rowVersion: 'AAAA',
      detalles: [],
    };
    expect(comp.puedeEnviarAutorizacion).toBe(false);

    comp.programacion.estado = 'Borrador';
    expect(comp.puedeEnviarAutorizacion).toBe(true);
  });

  // =========================================================================
  // 10. Autorizaciones: comentario obligatorio cuando la decisión es Rechazada u Observada
  // =========================================================================
  it('10. Autorizaciones: comentario obligatorio cuando la decisión es Rechazada u Observada', () => {
    TestBed.configureTestingModule({
      imports: [AutorizacionesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: crearAuthMock(['AUTORIZADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(AutorizacionesPago);
    const comp = fixture.componentInstance;

    comp.decisionSeleccionada = 'Aprobada';
    comp.comentario = '';
    expect(comp.esComentarioValido).toBe(true);

    comp.decisionSeleccionada = 'Rechazada';
    comp.comentario = '   ';
    expect(comp.esComentarioValido).toBe(false);

    comp.comentario = 'Fondos insuficientes';
    expect(comp.esComentarioValido).toBe(true);

    comp.decisionSeleccionada = 'Observada';
    comp.comentario = '';
    expect(comp.esComentarioValido).toBe(false);
  });

  // =========================================================================
  // 11. Autorizaciones: envío de RowVersion en la decisión
  // =========================================================================
  it('11. Autorizaciones: envía RowVersion de la autorización en la decisión', () => {
    const mockAutService = {
      decidir: vi.fn().mockReturnValue(of({ mensaje: 'Aprobada' })),
    };

    TestBed.configureTestingModule({
      imports: [AutorizacionesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AutorizacionesPagoService, useValue: mockAutService },
        { provide: AuthService, useValue: crearAuthMock(['AUTORIZADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(AutorizacionesPago);
    const comp = fixture.componentInstance;
    comp.programacionSeleccionada = { programacionPagoId: 5 } as any;
    comp.autorizacionParaDecidir = { autorizacionPagoId: 12, rowVersion: 'ROWV-AUT-12' } as any;
    comp.decisionSeleccionada = 'Aprobada';
    comp.comentario = '';

    comp.ejecutarDecision();

    expect(mockAutService.decidir).toHaveBeenCalledWith(5, 12, {
      decision: 'Aprobada',
      comentario: null,
      rowVersion: 'ROWV-AUT-12',
    });
  });

  // =========================================================================
  // 12. Autorizaciones: manejo de error 403 (separación de funciones / asignación)
  // =========================================================================
  it('12. Autorizaciones: maneja error 403 con mensaje de separación de funciones', () => {
    const mockAutService = {
      decidir: vi.fn().mockReturnValue(throwError(() => ({ status: 403, error: { message: 'Forbidden' } }))),
    };

    TestBed.configureTestingModule({
      imports: [AutorizacionesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AutorizacionesPagoService, useValue: mockAutService },
        { provide: AuthService, useValue: crearAuthMock(['AUTORIZADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(AutorizacionesPago);
    const comp = fixture.componentInstance;
    comp.programacionSeleccionada = { programacionPagoId: 5 } as any;
    comp.autorizacionParaDecidir = { autorizacionPagoId: 12, rowVersion: 'ROWV-AUT-12' } as any;
    comp.decisionSeleccionada = 'Aprobada';

    comp.ejecutarDecision();

    expect(comp.mensajeError).toContain('separación de funciones');
  });

  // =========================================================================
  // 13. Generar orden de pago: envío de cuenta bancaria seleccionada y RowVersion
  // =========================================================================
  it('13. Generar orden de pago: envía cuentaBancariaOrigenId y RowVersion de programación', () => {
    const mockProgService = {
      listar: vi.fn().mockReturnValue(of([])),
      generarOrdenPago: vi.fn().mockReturnValue(of({ ordenPagoId: 1, codigo: 'OP-1', rowVersion: 'ROWV-OP-1' })),
    };

    TestBed.configureTestingModule({
      imports: [OrdenesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ProgramacionesPagoService, useValue: mockProgService },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(OrdenesPago);
    const comp = fixture.componentInstance;
    comp.programacionSeleccionada = { programacionPagoId: 20, rowVersion: 'ROWV-PRG-20' } as any;
    comp.cuentaBancariaSeleccionadaId = 3;

    comp.generarOrden();

    expect(mockProgService.generarOrdenPago).toHaveBeenCalledWith(20, {
      cuentaBancariaOrigenId: 3,
      rowVersion: 'ROWV-PRG-20',
    });
  });

  // =========================================================================
  // 14. Ejecución bancaria: canonización de referencia bancaria (Trim + ToUpper)
  // =========================================================================
  it('14. Ejecución bancaria: referencia bancaria se normaliza con Trim().ToUpper()', () => {
    const mockOrdenService = {
      ejecutar: vi.fn().mockReturnValue(of({ estadoOrden: 'Ejecutada', referenciaBancaria: 'REF-CANON-001' })),
    };

    TestBed.configureTestingModule({
      imports: [OrdenesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OrdenesPagoService, useValue: mockOrdenService },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(OrdenesPago);
    const comp = fixture.componentInstance;
    comp.ordenGenerada = { ordenPagoId: 10, codigo: 'OP-10', rowVersion: 'ROWV-10' } as any;
    comp.referenciaBancaria = '   ref-canon-001   ';
    comp.importeConfirmado = 500;

    comp.ejecutarBancario();

    expect(mockOrdenService.ejecutar).toHaveBeenCalledTimes(1);
    const dto = mockOrdenService.ejecutar.mock.calls[0][1];
    expect(dto.referenciaBancaria).toBe('REF-CANON-001');
  });

  // =========================================================================
  // 15. Ejecución bancaria: envío de RowVersion y campos de respuesta bancaria
  // =========================================================================
  it('15. Ejecución bancaria: envía RowVersion, resultado, código, mensaje e importe confirmado', () => {
    const mockOrdenService = {
      ejecutar: vi.fn().mockReturnValue(of({ estadoOrden: 'Ejecutada', rowVersion: 'ROWV-POST' })),
    };

    TestBed.configureTestingModule({
      imports: [OrdenesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OrdenesPagoService, useValue: mockOrdenService },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(OrdenesPago);
    const comp = fixture.componentInstance;
    comp.ordenGenerada = { ordenPagoId: 10, codigo: 'OP-10', rowVersion: 'ROWV-ORD-10' } as any;
    comp.resultadoSimulacion = 'Confirmado';
    comp.referenciaBancaria = 'BANCO-OP-20261119-0001';
    comp.codigoRespuesta = '00';
    comp.mensajeRespuesta = 'Procesado';
    comp.importeConfirmado = 750.5;

    comp.ejecutarBancario();

    expect(mockOrdenService.ejecutar).toHaveBeenCalledWith(10, {
      resultado: 'Confirmado',
      referenciaBancaria: 'BANCO-OP-20261119-0001',
      codigoRespuesta: '00',
      mensajeRespuesta: 'Procesado',
      importeConfirmado: 750.5,
      rowVersion: 'ROWV-ORD-10',
    });
  });

  // =========================================================================
  // 16. Aplicar pago: envío de RowVersion de PagoProveedor y RowVersion de ProgramacionPago
  // =========================================================================
  it('16. Aplicar pago: envía rowVersionPagoProveedor y rowVersionProgramacionPago', () => {
    const mockPagosService = {
      aplicar: vi.fn().mockReturnValue(of({ estadoPago: 'Aplicado', mensaje: 'Ok' })),
      obtenerAsientoContable: vi.fn().mockReturnValue(of(null)),
    };

    TestBed.configureTestingModule({
      imports: [PagosProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PagosProveedorService, useValue: mockPagosService },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(PagosProveedor);
    const comp = fixture.componentInstance;
    comp.pago = {
      pagoProveedorId: 7,
      ordenPagoId: 1,
      fechaPago: '2026-11-19',
      monedaCodigo: 'PEN',
      importeTotal: 400,
      estado: 'Confirmado',
      referenciaBancaria: 'ACADEMICO-OP-2026-00000001',
      rowVersion: 'ROWV-PAGO-7',
    };
    comp.programacion = {
      programacionPagoId: 2,
      rowVersion: 'ROWV-PROG-2',
    } as any;

    comp.aplicarPago();

    expect(mockPagosService.aplicar).toHaveBeenCalledWith(7, {
      rowVersionPagoProveedor: 'ROWV-PAGO-7',
      rowVersionProgramacionPago: 'ROWV-PROG-2',
    });
  });

  // =========================================================================
  // 17. Aplicar pago: botón deshabilitado si el pago ya fue aplicado
  // =========================================================================
  it('17. Aplicar pago: yaAplicado es true si estado es Aplicado o ya se obtuvo resultado', () => {
    TestBed.configureTestingModule({
      imports: [PagosProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(PagosProveedor);
    const comp = fixture.componentInstance;

    comp.pago = {
      pagoProveedorId: 7,
      ordenPagoId: 1,
      fechaPago: '2026-11-19',
      monedaCodigo: 'PEN',
      importeTotal: 400,
      estado: 'Confirmado',
      referenciaBancaria: 'ACADEMICO-OP-2026-00000001',
      rowVersion: 'ROWV-PAGO-7',
    };
    expect(comp.yaAplicado).toBe(false);

    comp.pago.estado = 'Aplicado';
    expect(comp.yaAplicado).toBe(true);
  });

  // =========================================================================
  // 18. Asiento contable: botón 'Contabilizar' deshabilitado si no está en Propuesto o Debe != Haber
  // =========================================================================
  it('18. Asiento contable: puedeContabilizar solo si estado == Propuesto y Debe == Haber', () => {
    TestBed.configureTestingModule({
      imports: [AsientosContables],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR']) },
      ],
    });

    const fixture = TestBed.createComponent(AsientosContables);
    const comp = fixture.componentInstance;

    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'AS-001',
      fechaContable: '2026-11-19',
      periodoContableId: 1,
      glosa: 'Pago proveedores',
      estado: 'Propuesto',
      totalDebe: 500,
      totalHaber: 400, // Descuadrado
      lineas: [],
      rowVersion: 'ROWV-1',
    };

    expect(comp.estaCuadrado).toBe(false);
    expect(comp.puedeContabilizar).toBe(false);

    // Cuadrado
    comp.asiento.totalHaber = 500;
    expect(comp.estaCuadrado).toBe(true);
    expect(comp.puedeContabilizar).toBe(true);

    // Ya contabilizado
    comp.asiento.estado = 'Contabilizado';
    expect(comp.puedeContabilizar).toBe(false);
  });

  // =========================================================================
  // 19. Asiento contable: ejecuta contabilización enviando RowVersion
  // =========================================================================
  it('19. Asiento contable: contabilizar envía rowVersion del asiento contable', () => {
    const mockAsientosService = {
      contabilizar: vi.fn().mockReturnValue(of({
        asientoContableId: 1,
        numeroAsiento: 'AS-001',
        estado: 'Contabilizado',
        fechaContabilizacion: '2026-11-19',
        mensaje: 'Contabilizado con éxito',
        rowVersion: 'ROWV-NUEVO',
      })),
    };

    TestBed.configureTestingModule({
      imports: [AsientosContables],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AsientosContablesService, useValue: mockAsientosService },
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR']) },
      ],
    });

    const fixture = TestBed.createComponent(AsientosContables);
    const comp = fixture.componentInstance;
    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'AS-001',
      fechaContable: '2026-11-19',
      periodoContableId: 1,
      glosa: 'Pago proveedores',
      estado: 'Propuesto',
      totalDebe: 500,
      totalHaber: 500,
      lineas: [],
      rowVersion: 'ROWV-AS-1',
    };

    comp.ejecutarContabilizacion();

    expect(mockAsientosService.contabilizar).toHaveBeenCalledWith(1, {
      rowVersion: 'ROWV-AS-1',
    });
    expect(comp.asiento.estado).toBe('Contabilizado');
  });

  // =========================================================================
  // 20. Concurrencia optimista en pantallas: manejo de 409 con mensaje y recarga
  // =========================================================================
  it('20. Concurrencia optimista: activa flag errorConcurrencia ante 409 sin reintentar automáticamente y permite recargar', () => {
    const mockAutService = {
      decidir: vi.fn().mockReturnValue(throwError(() => ({ status: 409, error: { message: 'Conflict' } }))),
    };
    const mockProgService = {
      obtenerPorId: vi.fn().mockReturnValue(of({ programacionPagoId: 5, estado: 'EnRevision' })),
      obtenerAutorizaciones: vi.fn().mockReturnValue(of([
        { autorizacionPagoId: 12, estado: 'Pendiente', rowVersion: 'ROWV-NEW-FRESH' }
      ])),
      listar: vi.fn().mockReturnValue(of({ items: [], total: 0 })),
    };

    TestBed.configureTestingModule({
      imports: [AutorizacionesPago],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AutorizacionesPagoService, useValue: mockAutService },
        { provide: ProgramacionesPagoService, useValue: mockProgService },
        { provide: AuthService, useValue: crearAuthMock(['AUTORIZADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(AutorizacionesPago);
    const comp = fixture.componentInstance;
    comp.programacionSeleccionada = { programacionPagoId: 5 } as any;
    comp.autorizacionParaDecidir = { autorizacionPagoId: 12, rowVersion: 'ROWV-OLD' } as any;
    comp.decisionSeleccionada = 'Aprobada';

    // Intento de guardado que desencadena 409
    comp.ejecutarDecision();

    expect(comp.errorConcurrencia).toBe(true);
    expect(comp.mensajeError).toContain('recargue los datos');
    expect(mockAutService.decidir).toHaveBeenCalledTimes(1);

    // Flujo de recarga tras el 409
    comp.recargarDetalle();

    // 1. Debe haber realizado nuevas llamadas GET
    expect(mockProgService.obtenerPorId).toHaveBeenCalledWith(5);
    expect(mockProgService.obtenerAutorizaciones).toHaveBeenCalledWith(5);

    // 2. Debe actualizar los datos con el nuevo RowVersion
    expect(comp.autorizaciones.length).toBe(1);
    expect(comp.autorizaciones[0].rowVersion).toBe('ROWV-NEW-FRESH');

    // 3. No debe reintentar automáticamente el envío de guardado
    expect(mockAutService.decidir).toHaveBeenCalledTimes(1);
    expect(comp.autorizacionParaDecidir).toBeNull();
  });

  // =========================================================================
  // 21. Autorizador: muestra nombre, usa ID de respaldo, texto seguro y nunca "undefined"
  // =========================================================================
  it('21. Autorizador: muestra nombre cuando está disponible, ID como respaldo y texto seguro cuando faltan', () => {
    TestBed.configureTestingModule({
      imports: [ProgramacionPagoDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ProgramacionesPagoService, useValue: {} },
        { provide: AuthService, useValue: crearAuthMock(['PROGRAMADOR_PAGOS']) },
      ],
    });

    const fixture = TestBed.createComponent(ProgramacionPagoDetalle);
    const comp = fixture.componentInstance;

    // Caso 1: Tiene nombre de autorizador
    expect(comp.obtenerNombreAutorizador({ usuarioAutorizador: 'Raquel Sánchez', usuarioAutorizadorId: 14 })).toBe('Raquel Sánchez');

    // Caso 2: Falta nombre pero existe ID
    expect(comp.obtenerNombreAutorizador({ usuarioAutorizador: '', usuarioAutorizadorId: 15 })).toBe('Usuario #15');
    expect(comp.obtenerNombreAutorizador({ usuarioAutorizador: null, usuarioAutorizadorId: 22 })).toBe('Usuario #22');

    // Caso 3: Faltan ambos (null, undefined o vacío)
    expect(comp.obtenerNombreAutorizador({ usuarioAutorizador: null, usuarioAutorizadorId: null })).toBe('Autorizador no disponible');
    expect(comp.obtenerNombreAutorizador({ usuarioAutorizador: undefined, usuarioAutorizadorId: undefined })).toBe('Autorizador no disponible');
    expect(comp.obtenerNombreAutorizador(null)).toBe('Autorizador no disponible');

    // Caso 4: Nunca renderiza "undefined" ni "Usuario #undefined"
    const resultado = comp.obtenerNombreAutorizador({ usuarioAutorizadorId: undefined as any });
    expect(resultado).not.toContain('undefined');
    expect(resultado).toBe('Autorizador no disponible');
  });

  // =========================================================================
  // 22. Cuentas por pagar: función estaVencida(cuenta) evalúa fecha, saldo, estado y habilitación
  // =========================================================================
  it('22. Cuentas por pagar: estaVencida evalúa fecha, saldo > 0 y estado != Pagada', () => {
    TestBed.configureTestingModule({
      imports: [CuentasPorPagarLista],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CuentasPorPagarService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(CuentasPorPagarLista);
    const comp = fixture.componentInstance;

    const fechaAyer = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const fechaManana = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    // Caso 1: Pendiente vencida con saldo positivo -> true
    expect(comp.estaVencida({
      cuentaPorPagarId: 1,
      codigo: 'CXP-001',
      proveedorId: 1,
      proveedorNombre: 'Prov',
      proveedorRuc: '20123456789',
      comprobanteProveedorId: 1,
      comprobante: 'F001-1',
      fechaRegistro: '2026-11-01',
      fechaVencimiento: fechaAyer,
      monedaCodigo: 'PEN',
      importeOriginal: 100,
      saldoPendiente: 100,
      cantidadCuotas: 1,
      estado: 'Pendiente',
      bloqueada: false,
      habilitado: true,
    })).toBe(true);

    // Caso 2: Pagada con saldo cero y fecha vencida -> false (NO debe mostrar ¡Vencida!)
    expect(comp.estaVencida({
      cuentaPorPagarId: 2,
      codigo: 'CXP-002',
      proveedorId: 1,
      proveedorNombre: 'Prov',
      proveedorRuc: '20123456789',
      comprobanteProveedorId: 1,
      comprobante: 'F001-2',
      fechaRegistro: '2026-11-01',
      fechaVencimiento: fechaAyer,
      monedaCodigo: 'PEN',
      importeOriginal: 100,
      saldoPendiente: 0,
      cantidadCuotas: 1,
      estado: 'Pagada',
      bloqueada: false,
      habilitado: true,
    })).toBe(false);

    // Caso 3: Fecha futura con saldo positivo -> false
    expect(comp.estaVencida({
      cuentaPorPagarId: 3,
      codigo: 'CXP-003',
      proveedorId: 1,
      proveedorNombre: 'Prov',
      proveedorRuc: '20123456789',
      comprobanteProveedorId: 1,
      comprobante: 'F001-3',
      fechaRegistro: '2026-11-01',
      fechaVencimiento: fechaManana,
      monedaCodigo: 'PEN',
      importeOriginal: 100,
      saldoPendiente: 100,
      cantidadCuotas: 1,
      estado: 'Pendiente',
      bloqueada: false,
      habilitado: true,
    })).toBe(false);

    // Caso 4: ParcialmentePagada vencida con saldo positivo -> true
    expect(comp.estaVencida({
      cuentaPorPagarId: 4,
      codigo: 'CXP-004',
      proveedorId: 1,
      proveedorNombre: 'Prov',
      proveedorRuc: '20123456789',
      comprobanteProveedorId: 1,
      comprobante: 'F001-4',
      fechaRegistro: '2026-11-01',
      fechaVencimiento: fechaAyer,
      monedaCodigo: 'PEN',
      importeOriginal: 100,
      saldoPendiente: 50,
      cantidadCuotas: 2,
      estado: 'ParcialmentePagada',
      bloqueada: false,
      habilitado: true,
    })).toBe(true);
  });

  // =========================================================================
  // 23. Aplicación de pago: control de pago ya aplicado, idempotencia y prevención de doble clic
  // =========================================================================
  it('23. Aplicar pago: pago pendiente permite aplicar, ya aplicado bloquea y doble clic genera una sola petición', () => {
    const mockPagosService = {
      aplicar: vi.fn().mockReturnValue(of({ estadoPago: 'Aplicado', mensaje: 'Pago aplicado exitosamente' })),
      obtenerAsientoContable: vi.fn().mockReturnValue(of(null)),
    };

    TestBed.configureTestingModule({
      imports: [PagosProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: PagosProveedorService, useValue: mockPagosService },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(PagosProveedor);
    const comp = fixture.componentInstance;

    comp.pago = {
      pagoProveedorId: 1,
      ordenPagoId: 1,
      fechaPago: '2026-11-19',
      monedaCodigo: 'PEN',
      importeTotal: 59,
      estado: 'Confirmado',
      referenciaBancaria: 'ACADEMICO-OP-2026-00000001',
      rowVersion: 'ROWV-PAGO-1',
    };
    comp.programacion = {
      programacionPagoId: 1,
      estado: 'Aprobada',
      importeTotal: 59,
      rowVersion: 'ROWV-PROG-1',
    } as any;

    // 1. Pago pendiente permite aplicar
    expect(comp.yaAplicado).toBe(false);
    comp.aplicarPago();
    expect(mockPagosService.aplicar).toHaveBeenCalledTimes(1);

    // 2. Pago ya aplicado: yaAplicado es true y bloquea nuevas llamadas
    expect(comp.yaAplicado).toBe(true);
    comp.aplicarPago();
    expect(mockPagosService.aplicar).toHaveBeenCalledTimes(1); // No hace segundo POST

    // 3. Asiento contable asociado existente también marca yaAplicado
    comp.resultadoAplicacion = null;
    if (comp.pago) comp.pago.estado = 'Confirmado';
    comp.asientoAsociado = { asientoContableId: 10 } as any;
    expect(comp.yaAplicado).toBe(true);

    // 4. Programación en estado Pagada también marca yaAplicado
    comp.asientoAsociado = null;
    comp.programacion = { estado: 'Pagada' } as any;
    expect(comp.yaAplicado).toBe(true);
  });

  // =========================================================================
  // 24. Referencia bancaria en PagosProveedor: muestra referencia real y nunca sintética
  // =========================================================================
  it('24. Referencia bancaria: muestra referencia real en mayúsculas y no construye desde ID', () => {
    TestBed.configureTestingModule({
      imports: [PagosProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(PagosProveedor);
    const comp = fixture.componentInstance;

    // Caso 1: Referencia bancaria real del expediente
    comp.pago = {
      pagoProveedorId: 1,
      ordenPagoId: 1,
      fechaPago: '2026-11-19',
      monedaCodigo: 'PEN',
      importeTotal: 59,
      estado: 'Confirmado',
      referenciaBancaria: 'ACADEMICO-OP-2026-00000001',
      rowVersion: 'ROWV-1',
    };
    expect(comp.referenciaBancariaFormateada).toBe('ACADEMICO-OP-2026-00000001');

    // Caso 2: Minúsculas se normalizan a mayúsculas
    comp.pago.referenciaBancaria = 'banco-op-20261119-0002';
    expect(comp.referenciaBancariaFormateada).toBe('BANCO-OP-20261119-0002');

    // Caso 3: Referencia nula o vacía no inventa "REF-1" ni muestra undefined
    comp.pago.referenciaBancaria = null;
    expect(comp.referenciaBancariaFormateada).toBe('Referencia no disponible');

    comp.pago.referenciaBancaria = '';
    expect(comp.referenciaBancariaFormateada).toBe('Referencia no disponible');
  });

  // =========================================================================
  // 25. Asientos contables: renderiza líneas con nombres de campos contractuales y maneja listas vacías
  // =========================================================================
  it('25. Asientos contables: líneas de asiento mapean códigoCuenta, nombreCuenta, debe, haber sin perderse', () => {
    TestBed.configureTestingModule({
      imports: [AsientosContables],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR']) },
      ],
    });

    const fixture = TestBed.createComponent(AsientosContables);
    const comp = fixture.componentInstance;

    // Simular respuesta contractual real con las 2 líneas (4212 y 1041)
    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'ASI-2026-00000001',
      fechaContable: '2026-11-19',
      glosa: 'Pago a proveedores',
      estado: 'Contabilizado',
      totalDebe: 59.0,
      totalHaber: 59.0,
      rowVersion: 'ROWV-ASI-1',
      detalles: [
        {
          codigoCuenta: '4212',
          nombreCuenta: 'Facturas por pagar - Academico',
          debe: 59.0,
          haber: 0.0,
          descripcion: 'Aplicación de pago',
        },
        {
          codigoCuenta: '1041',
          nombreCuenta: 'Cuenta corriente operativa - Academico',
          debe: 0.0,
          haber: 59.0,
          descripcion: 'Salida de banco',
        },
      ],
    } as any;

    expect(comp.detallesAsiento.length).toBe(2);
    expect(comp.detallesAsiento[0].codigoCuenta).toBe('4212');
    expect(comp.detallesAsiento[0].debe).toBe(59.0);
    expect(comp.detallesAsiento[0].haber).toBe(0.0);
    expect(comp.detallesAsiento[1].codigoCuenta).toBe('1041');
    expect(comp.detallesAsiento[1].debe).toBe(0.0);
    expect(comp.detallesAsiento[1].haber).toBe(59.0);

    // Caso lista vacía y null
    (comp.asiento as any).detalles = [];
    expect(comp.detallesAsiento).toEqual([]);

    comp.asiento = null;
    expect(comp.detallesAsiento).toEqual([]);
  });

  // =========================================================================
  // 26. Asientos contables: periodo contable muestra año/mes, ID o texto seguro sin "Periodo #"
  // =========================================================================
  it('26. Asientos contables: periodo contable muestra Noviembre 2026, ID o Periodo no disponible', () => {
    TestBed.configureTestingModule({
      imports: [AsientosContables],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR']) },
      ],
    });

    const fixture = TestBed.createComponent(AsientosContables);
    const comp = fixture.componentInstance;

    // Caso 1: Tiene año y mes
    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'ASI-01',
      fechaContable: '2026-11-19',
      periodoContableId: 101,
      anio: 2026,
      mes: 11,
      glosa: 'Glosa',
      estado: 'Propuesto',
      totalDebe: 50,
      totalHaber: 50,
      rowVersion: 'ROWV-1',
    } as any;
    expect(comp.obtenerPeriodoTexto()).toBe('Noviembre 2026');

    // Caso 2: Solo tiene periodoContableId
    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'ASI-01',
      fechaContable: '2026-11-19',
      periodoContableId: 101,
      glosa: 'Glosa',
      estado: 'Propuesto',
      totalDebe: 50,
      totalHaber: 50,
      rowVersion: 'ROWV-1',
    } as any;
    expect(comp.obtenerPeriodoTexto()).toBe('Periodo #101');

    // Caso 3: No tiene datos de periodo
    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'ASI-01',
      fechaContable: '2026-11-19',
      glosa: 'Glosa',
      estado: 'Propuesto',
      totalDebe: 50,
      totalHaber: 50,
      rowVersion: 'ROWV-1',
    } as any;
    expect(comp.obtenerPeriodoTexto()).toBe('Periodo no disponible');
    expect(comp.obtenerPeriodoTexto()).not.toBe('Periodo #');
    expect(comp.obtenerPeriodoTexto()).not.toContain('undefined');
  });

  // =========================================================================
  // 27. Asientos contables: botón Contabilizar solo habilitado en Propuesto, cuadrado y con RowVersion
  // =========================================================================
  it('27. Asientos contables: contabilizar bloqueado en Contabilizado, descuadrado o sin RowVersion', () => {
    const mockAsientosService = {
      contabilizar: vi.fn().mockReturnValue(of({ estado: 'Contabilizado', rowVersion: 'ROWV-2' })),
    };

    TestBed.configureTestingModule({
      imports: [AsientosContables],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AsientosContablesService, useValue: mockAsientosService },
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR']) },
      ],
    });

    const fixture = TestBed.createComponent(AsientosContables);
    const comp = fixture.componentInstance;

    // Estado Propuesto, cuadrado y con RowVersion: puede contabilizar
    comp.asiento = {
      asientoContableId: 1,
      numeroAsiento: 'ASI-01',
      fechaContable: '2026-11-19',
      periodoContableId: 1,
      glosa: 'Glosa',
      estado: 'Propuesto',
      totalDebe: 100,
      totalHaber: 100,
      rowVersion: 'ROWV-1',
    } as any;
    expect(comp.puedeContabilizar).toBe(true);

    // Estado Contabilizado: bloqueado
    comp.asiento!.estado = 'Contabilizado';
    expect(comp.puedeContabilizar).toBe(false);
    expect(comp.esContabilizado).toBe(true);
    comp.ejecutarContabilizacion();
    expect(mockAsientosService.contabilizar).not.toHaveBeenCalled();

    // Descuadrado: bloqueado
    comp.asiento!.estado = 'Propuesto';
    comp.asiento!.totalHaber = 90;
    expect(comp.puedeContabilizar).toBe(false);

    // Falta RowVersion: bloqueado
    comp.asiento!.totalHaber = 100;
    comp.asiento!.rowVersion = '';
    expect(comp.puedeContabilizar).toBe(false);
  });
});
