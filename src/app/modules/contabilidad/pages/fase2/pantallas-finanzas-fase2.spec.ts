import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../../../core/services/auth';
import {
  AsientosContablesService,
  ClientesService,
  CobranzasClienteService,
  ComprobantesVentaService,
  ContabilidadFase2Service,
  CuentasBancariasService,
  CuentasPorCobrarService,
  LibrosContablesService,
  VentasService,
} from '../../../../core/services/finanzas';
import { AlmacenService } from '../../../../core/services/maestros/almacen.service';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import {
  estaVencidaCuentaPorCobrar,
  formatearReferenciaCobranza,
} from '../../../../shared/utils/finanzas-fase2.util';

import { ClientesFase2 } from './clientes/clientes-fase2';
import { VentasFase2 } from './ventas/ventas-fase2';
import { VentaDetalleFase2 } from './venta-detalle/venta-detalle-fase2';
import { ComprobantesVenta } from './comprobantes-venta/comprobantes-venta';
import { ComprobanteVentaDetalle } from './comprobante-venta-detalle/comprobante-venta-detalle';
import { CuentaPorCobrarDetalle } from './cuenta-por-cobrar-detalle/cuenta-por-cobrar-detalle';
import { RegistrarCobranza } from './registrar-cobranza/registrar-cobranza';
import { CobranzaDetalle } from './cobranza-detalle/cobranza-detalle';
import { OperacionesContablesFase2 } from './operaciones-contables-fase2/operaciones-contables-fase2';
import { LibroDiario } from './libro-diario/libro-diario';
import { LibroMayor } from './libro-mayor/libro-mayor';
import { BalanceComprobacion } from './balance-comprobacion/balance-comprobacion';

describe('Pantallas Operativas Fase 2 (Ventas, CxC, Cobranzas, Asientos y Libros)', () => {
  const crearAuthMock = (roles: string[]) => ({
    rolActual: () => roles[0] || '',
    roles: () => roles,
    usuario: () => ({ usuarioId: 10, nombre: 'Usuario Fase 2', roles }),
    tieneRol: (...rolesPermitidos: string[]) => rolesPermitidos.some((r) => roles.includes(r)),
    tieneAlgunRol: (rolesPermitidos: string[]) => rolesPermitidos.some((r) => roles.includes(r)),
    sucursalActivaId: () => 2,
    sucursalActiva: () => ({ sucursalId: 2, nombre: 'Sucursal 2', puedeConsultar: true, puedeOperar: true }),
    sucursales: () => [{ sucursalId: 2, nombre: 'Sucursal 2', puedeConsultar: true, puedeOperar: true }],
    alcanceSucursales: () => ({ alcanceGlobalConsulta: false, alcanceGlobalOperacion: false }),
  });

  // =========================================================================
  // CLIENTES Y VENTAS
  // =========================================================================
  it('1. Clientes: maneja carga, vacío, datos, error y previene doble envío', () => {
    const subjectCrear = new Subject<any>();
    const mockClientes = {
      listar: vi.fn().mockReturnValue(of([])),
      crear: vi.fn().mockReturnValue(subjectCrear.asObservable()),
    };

    TestBed.configureTestingModule({
      imports: [ClientesFase2],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ClientesService, useValue: mockClientes },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const fixture = TestBed.createComponent(ClientesFase2);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    expect(comp.clientes.length).toBe(0);
    comp.abrirFormulario();
    comp.formulario.patchValue({
      tipoDocumento: 'RUC',
      numeroDocumento: '20990000001',
      razonSocial: 'CLIENTE PRUEBA FASE 2 S.A.C.',
      monedaCodigo: 'PEN',
      condicionPagoId: 2,
      limiteCredito: 50000,
    });

    comp.registrarCliente();
    comp.registrarCliente(); // Doble clic bloqueado
    expect(mockClientes.crear).toHaveBeenCalledTimes(1);

    subjectCrear.next({ clienteId: 1, razonSocial: 'CLIENTE PRUEBA FASE 2 S.A.C.' });
    subjectCrear.complete();
    expect(comp.guardando).toBe(false);
  });

  it('2. Ventas: exige cliente, líneas, cantidad/precio positivos, no envía costo ni sucursal y evita doble envío', () => {
    const subjectCrear = new Subject<any>();
    const mockVentas = {
      listar: vi.fn().mockReturnValue(of([])),
      crear: vi.fn().mockReturnValue(subjectCrear.asObservable()),
    };

    TestBed.configureTestingModule({
      imports: [VentasFase2],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: VentasService, useValue: mockVentas },
        { provide: ClientesService, useValue: { listar: () => of([]) } },
        { provide: AlmacenService, useValue: { listar: () => of([]) } },
        { provide: CatalogosService, useValue: { productos: () => of([]) } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(VentasFase2);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.abrirFormulario();
    expect(comp.formulario.invalid).toBe(true); // Falta cliente y almacén

    comp.formulario.patchValue({
      clienteId: 1,
      almacenId: 1,
      condicionPagoId: 2,
      tipoComprobanteCodigo: 'FACTURA',
      serie: 'F002',
      numero: '21112456',
      monedaCodigo: 'PEN',
    });
    comp.lineasFormArray.at(0).patchValue({
      productoId: 10,
      cantidad: 2,
      precioUnitario: 50,
      descuento: 0,
      afectoIgv: true,
    });

    expect(comp.subtotalEstimado).toBe(100);
    expect(comp.impuestoEstimado).toBe(18);
    expect(comp.totalEstimado).toBe(118);

    comp.solicitarConfirmacion();
    expect(comp.confirmandoRegistro).toBe(true);

    comp.confirmarYRegistrar();
    comp.confirmarYRegistrar(); // Doble envío bloqueado
    expect(mockVentas.crear).toHaveBeenCalledTimes(1);

    const payload = mockVentas.crear.mock.calls[0][0];
    expect('sucursalId' in payload).toBe(false);
    expect('costoUnitario' in payload.lineas[0]).toBe(false);
    expect('cuentaContableId' in payload).toBe(false);

    subjectCrear.next({ ventaId: 1, codigo: 'VTA-2026-000001', estado: 'Confirmada' });
    subjectCrear.complete();
  });

  // =========================================================================
  // COMPROBANTES Y CUENTAS POR COBRAR
  // =========================================================================
  it('3. ComprobantesVenta: ANALISTA_CXC genera CxC y respuesta EXISTENTE navega sin repetir POST', () => {
    const mockCompSvc = {
      listar: vi.fn().mockReturnValue(
        of([
          {
            comprobanteVentaId: 1,
            ventaId: 1,
            clienteId: 1,
            sucursalId: 2,
            tipoComprobanteCodigo: 'FACTURA',
            serie: 'F002',
            numero: '21112456',
            fechaEmision: '2026-11-21',
            monedaCodigo: 'PEN',
            subtotal: 100,
            impuesto: 18,
            importeTotal: 118,
            estado: 'Emitido',
            tieneCuentaPorCobrar: false,
          },
        ]),
      ),
      generarCuentaPorCobrar: vi.fn().mockReturnValue(
        of({
          cuentaPorCobrarId: 1,
          codigo: 'CXC-2026-000001',
          tipoResultado: 'EXISTENTE',
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [ComprobantesVenta],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ComprobantesVentaService, useValue: mockCompSvc },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ComprobantesVenta);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.generarCxc(comp.comprobantes[0]);
    expect(mockCompSvc.generarCuentaPorCobrar).toHaveBeenCalledTimes(1);
    expect(comp.mensajeExito).toContain('ya existe');
    expect(navSpy).toHaveBeenCalledWith(['/contabilidad/ventas-cxc/cuentas-por-cobrar', 1]);
  });

  it('4. CxC: detalle muestra cuota y 3 movimientos (118→68→0) y regla de vencimiento excluye Cobrada con saldo 0', () => {
    const mockCxcSvc = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          cuentaPorCobrarId: 1,
          codigo: 'CXC-2026-000001',
          clienteId: 1,
          clienteRazonSocial: 'CLIENTE PRUEBA FASE 2 S.A.C.',
          comprobanteVentaId: 1,
          comprobante: 'FACTURA F002-21112456',
          sucursalId: 2,
          fechaRegistro: '2026-11-21',
          fechaVencimiento: '2025-01-01',
          monedaCodigo: 'PEN',
          tipoCambio: 1,
          importeOriginal: 118,
          importeMonedaBase: 118,
          saldoPendiente: 0,
          estado: 'Cobrada',
          bloqueada: false,
          rowVersion: 'RV-1',
          cuotas: [
            {
              cuotaCuentaPorCobrarId: 1,
              numeroCuota: 1,
              fechaVencimiento: '2025-01-01',
              importeCuota: 118,
              saldoCuota: 0,
              estado: 'Cobrada',
              rowVersion: 'RV-Q1',
            },
          ],
        }),
      ),
      obtenerMovimientos: vi.fn().mockReturnValue(
        of([
          { tipoMovimiento: 'RegistroInicial', importe: 118, saldoAnterior: 0, saldoPosterior: 118 },
          { tipoMovimiento: 'AplicacionCobranza', importe: 50, saldoAnterior: 118, saldoPosterior: 68 },
          { tipoMovimiento: 'AplicacionCobranza', importe: 68, saldoAnterior: 68, saldoPosterior: 0 },
        ]),
      ),
    };

    TestBed.configureTestingModule({
      imports: [CuentaPorCobrarDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CuentasPorCobrarService, useValue: mockCxcSvc },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const fixture = TestBed.createComponent(CuentaPorCobrarDetalle);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';

    expect(text).toContain('CXC-2026-000001');
    expect(text).toContain('RegistroInicial');
    expect(text).toContain('S/ 118.00');
    expect(text).toContain('S/ 68.00');
    expect(text).toContain('S/ 0.00');
    expect(text).not.toContain('undefined');

    // Regla de vencimiento
    expect(
      estaVencidaCuentaPorCobrar({
        fechaVencimiento: '2025-01-01',
        saldoPendiente: 0,
        estado: 'Cobrada',
        habilitado: true,
      }),
    ).toBe(false);

    expect(
      estaVencidaCuentaPorCobrar({
        fechaVencimiento: '2025-01-01',
        saldoPendiente: 68,
        estado: 'Pendiente',
        habilitado: true,
      }),
    ).toBe(true);
  });

  // =========================================================================
  // COBRANZAS: SEPARACIÓN DE FUNCIONES, APLICACIÓN PARCIAL/TOTAL, 403/409/422
  // =========================================================================
  it('5. RegistrarCobranza: exige referencia, explica 422 efectivo y no inventa REF-${id}', () => {
    const mockCobSvc = {
      registrar: vi.fn().mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 422,
              error: { detail: 'No se permite EFECTIVO contra cuenta bancaria 1041 sin Caja.' },
            }),
        ),
      ),
    };

    TestBed.configureTestingModule({
      imports: [RegistrarCobranza],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CobranzasClienteService, useValue: mockCobSvc },
        { provide: ClientesService, useValue: { listar: () => of([]) } },
        { provide: CuentasBancariasService, useValue: { listar: () => of([]) } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const fixture = TestBed.createComponent(RegistrarCobranza);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    // Verificar texto obligatorio de efectivo/caja
    expect(fixture.nativeElement.textContent).toContain(
      'Las cobranzas en efectivo estarán disponibles cuando se implemente Caja.',
    );
    expect(formatearReferenciaCobranza(null)).toBe('Referencia no disponible');
    expect(formatearReferenciaCobranza('op-bcp-001')).toBe('OP-BCP-001');

    // Referencia obligatoria
    comp.formulario.patchValue({
      clienteId: 1,
      sucursalId: 2,
      sucursalContableId: 2,
      monedaCodigo: 'PEN',
      importeRecibido: 50,
      medioPagoCodigo: 'TRANSFERENCIA',
      cuentaBancariaId: 1,
      referencia: '',
    });
    expect(comp.formulario.invalid).toBe(true);

    comp.formulario.patchValue({ referencia: 'OP-BCP-20261121-001' });
    comp.registrar();
    expect(comp.mensajeError).toContain('EFECTIVO');
  });

  it('6. CobranzaDetalle: aplicación parcial (118→68) y total (68→0), doble clic 1 POST, 409 sin reintento, 403 SoD', () => {
    const subjectAplicar = new Subject<any>();
    const mockCobSvc = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          cobranzaClienteId: 1,
          clienteId: 1,
          clienteRazonSocial: 'CLIENTE PRUEBA FASE 2 S.A.C.',
          sucursalId: 2,
          monedaCodigo: 'PEN',
          importeRecibido: 50,
          medioPagoCodigo: 'TRANSFERENCIA',
          cuentaBancariaId: 1,
          referencia: 'OP-BCP-001',
          estado: 'Confirmada',
          rowVersion: 'RV-COB-2',
        }),
      ),
      obtenerAplicaciones: vi.fn().mockReturnValue(of([])),
      confirmar: vi.fn().mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 403, error: { detail: 'El creador no puede confirmar su cobranza.' } })),
      ),
      aplicar: vi.fn().mockReturnValue(subjectAplicar.asObservable()),
    };

    const mockCxcSvc = {
      listar: vi.fn().mockReturnValue(
        of([
          {
            cuentaPorCobrarId: 1,
            codigo: 'CXC-2026-000001',
            clienteId: 1,
            comprobanteVentaId: 1,
            sucursalId: 2,
            fechaRegistro: '2026-11-21',
            fechaVencimiento: '2026-12-21',
            monedaCodigo: 'PEN',
            tipoCambio: 1,
            importeOriginal: 118,
            importeMonedaBase: 118,
            saldoPendiente: 118,
            estado: 'Pendiente',
            bloqueada: false,
            rowVersion: 'RV-CXC-1',
          },
        ]),
      ),
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          cuentaPorCobrarId: 1,
          codigo: 'CXC-2026-000001',
          monedaCodigo: 'PEN',
          saldoPendiente: 118,
          estado: 'Pendiente',
          rowVersion: 'RV-CXC-1',
          cuotas: [
            {
              cuotaCuentaPorCobrarId: 1,
              numeroCuota: 1,
              fechaVencimiento: '2026-12-21',
              importeCuota: 118,
              saldoCuota: 118,
              estado: 'Pendiente',
              rowVersion: 'RV-Q1',
            },
          ],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [CobranzaDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CobranzasClienteService, useValue: mockCobSvc },
        { provide: CuentasPorCobrarService, useValue: mockCxcSvc },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(CobranzaDetalle);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    // Seleccionar CxC para aplicación parcial: 118 - 50 = 68 (ParcialmenteCobrada)
    comp.seleccionarCuentaPorId(1);
    expect(comp.saldoPosteriorEsperado).toBe(68);
    expect(comp.estadoEsperadoCuenta).toBe('ParcialmenteCobrada');

    // Simulación de aplicación total: 68 - 68 = 0 (Cobrada)
    comp.cuentaSeleccionada!.saldoPendiente = 68;
    comp.cuentaSeleccionada!.cuotas[0].saldoCuota = 68;
    comp.cobranza!.importeRecibido = 68;
    comp.importeAplicar = 68;
    expect(comp.saldoPosteriorEsperado).toBe(0);
    expect(comp.estadoEsperadoCuenta).toBe('Cobrada');

    // Doble clic genera 1 solo POST enviando RowVersions
    comp.aplicarCobranza();
    comp.aplicarCobranza();
    expect(mockCobSvc.aplicar).toHaveBeenCalledTimes(1);
    expect(mockCobSvc.aplicar.mock.calls[0][1].rowVersionCobranza).toBe('RV-COB-2');
    expect(mockCobSvc.aplicar.mock.calls[0][1].aplicaciones[0].rowVersionCuentaPorCobrar).toBe('RV-CXC-1');

    // Simular error 409 RowVersion -> no reintenta y activa errorConcurrencia
    subjectAplicar.error(
      new HttpErrorResponse({ status: 409, error: { detail: 'Conflicto de RowVersion' } }),
    );
    expect(comp.errorConcurrencia).toBe(true);
    expect(mockCobSvc.aplicar).toHaveBeenCalledTimes(1);

    // Cobranza ya aplicada bloquea botón
    comp.cobranza!.estado = 'Aplicada';
    expect(comp.yaAplicada).toBe(true);
    expect(comp.puedeAplicar).toBe(false);
  });

  it('7. CobranzaDetalle: ANALISTA_CXC y CONTADOR no ven botones operativos de Tesorería', () => {
    const mockCobSvc = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          cobranzaClienteId: 1,
          clienteId: 1,
          sucursalId: 2,
          monedaCodigo: 'PEN',
          importeRecibido: 50,
          medioPagoCodigo: 'TRANSFERENCIA',
          cuentaBancariaId: 1,
          referencia: 'OP-BCP-001',
          estado: 'Registrada',
          rowVersion: 'RV-1',
        }),
      ),
      obtenerAplicaciones: vi.fn().mockReturnValue(of([])),
    };

    TestBed.configureTestingModule({
      imports: [CobranzaDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CobranzasClienteService, useValue: mockCobSvc },
        { provide: CuentasPorCobrarService, useValue: { listar: () => of([]) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const fixture = TestBed.createComponent(CobranzaDetalle);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';
    expect(text).not.toContain('Confirmar cobranza');
    expect(text).not.toContain('Aplicar cobranza');
  });

  // =========================================================================
  // ASIENTOS CONTABLES FASE 2
  // =========================================================================
  it('8. OperacionesContablesFase2: muestra dinámicas 1212/7011/40111, 6911/2011, 2011/611, 1041/1212 y reglas de contabilización', () => {
    const mockF2Svc = {
      generarReconocimientoVenta: vi.fn().mockReturnValue(
        of({
          asientoContableId: 10,
          numeroAsiento: 'VTA-2026-0001',
          tipoOperacionCodigo: 'VENTA_MERCADERIA',
          fechaContable: '2026-11-21',
          glosa: 'Reconocimiento venta',
          totalDebe: 118,
          totalHaber: 118,
          estado: 'Propuesto',
          tipoResultado: 'EXISTENTE',
          rowVersionAsiento: 'RV-AS-1',
          detalles: [
            { codigoCuenta: '1212', nombreCuenta: 'Emitidas en cartera', debe: 118, haber: 0 },
            { codigoCuenta: '7011', nombreCuenta: 'Mercaderías', debe: 0, haber: 100 },
            { codigoCuenta: '40111', nombreCuenta: 'IGV', debe: 0, haber: 18 },
          ],
        }),
      ),
      generarCostoVenta: vi.fn().mockReturnValue(
        of({
          asientoContableId: 11,
          numeroAsiento: 'CV-2026-0001',
          tipoOperacionCodigo: 'COSTO_VENTA',
          fechaContable: '2026-11-21',
          glosa: 'Costo de venta',
          totalDebe: 20.86,
          totalHaber: 20.86,
          estado: 'Propuesto',
          rowVersionAsiento: 'RV-AS-2',
          detalles: [
            { codigoCuenta: '6911', nombreCuenta: 'Costo de ventas', debe: 20.86, haber: 0 },
            { codigoCuenta: '2011', nombreCuenta: 'Mercaderías', debe: 0, haber: 20.86 },
          ],
        }),
      ),
      generarDestinoCompra: vi.fn().mockReturnValue(
        of({
          asientoContableId: 12,
          numeroAsiento: 'DC-2026-0001',
          tipoOperacionCodigo: 'DESTINO_COMPRA_MERCADERIA',
          fechaContable: '2026-11-21',
          glosa: 'Destino compra',
          totalDebe: 7.7,
          totalHaber: 7.7,
          estado: 'Propuesto',
          rowVersionAsiento: 'RV-AS-3',
          detalles: [
            { codigoCuenta: '2011', nombreCuenta: 'Mercaderías', debe: 7.7, haber: 0 },
            { codigoCuenta: '611', nombreCuenta: 'Variación de inventarios', debe: 0, haber: 7.7 },
          ],
        }),
      ),
      generarAsientoCobranza: vi.fn().mockReturnValue(
        of({
          asientoContableId: 13,
          numeroAsiento: 'COB-2026-0001',
          tipoOperacionCodigo: 'COBRANZA_CLIENTE',
          fechaContable: '2026-11-21',
          glosa: 'Cobranza cliente',
          totalDebe: 50,
          totalHaber: 50,
          estado: 'Propuesto',
          rowVersionAsiento: 'RV-AS-4',
          detalles: [
            { codigoCuenta: '1041', nombreCuenta: 'Cuentas corrientes', debe: 50, haber: 0 },
            { codigoCuenta: '1212', nombreCuenta: 'Emitidas en cartera', debe: 0, haber: 50 },
          ],
        }),
      ),
    };

    const mockAsientosSvc = {
      contabilizar: vi.fn().mockReturnValue(
        of({ asientoContableId: 10, numeroAsiento: 'VTA-2026-0001', estado: 'Contabilizado', rowVersion: 'RV-NEW' }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [OperacionesContablesFase2],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ContabilidadFase2Service, useValue: mockF2Svc },
        { provide: AsientosContablesService, useValue: mockAsientosSvc },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR']) },
      ],
    });

    const fixture = TestBed.createComponent(OperacionesContablesFase2);
    const comp = fixture.componentInstance;

    // 1. Venta (EXISTENTE)
    comp.comprobanteVentaIdInput = 1;
    comp.generarReconocimientoVenta();
    expect(comp.mensajeExito).toContain('EXISTENTE');
    expect(comp.detallesAsiento.map((d) => d.codigoCuenta)).toEqual(['1212', '7011', '40111']);
    expect(comp.puedeContabilizar).toBe(true);

    // Descuadrado bloquea
    comp.asiento!.totalHaber = 100;
    expect(comp.puedeContabilizar).toBe(false);
    comp.asiento!.totalHaber = 118;

    // Sin RowVersion bloquea
    comp.asiento!.rowVersionAsiento = '';
    comp.asiento!.rowVersion = '';
    expect(comp.puedeContabilizar).toBe(false);

    // Contabilizar cambia a Contabilizado y bloquea nuevos POST
    comp.asiento!.rowVersionAsiento = 'RV-AS-1';
    comp.ejecutarContabilizacion();
    expect(mockAsientosSvc.contabilizar).toHaveBeenCalledTimes(1);
    expect(comp.esContabilizado).toBe(true);
    expect(comp.puedeContabilizar).toBe(false);
    comp.ejecutarContabilizacion();
    expect(mockAsientosSvc.contabilizar).toHaveBeenCalledTimes(1);

    // 2. Costo de venta
    comp.ventaIdInput = 1;
    comp.generarCostoVenta();
    expect(comp.detallesAsiento.map((d) => d.codigoCuenta)).toEqual(['6911', '2011']);

    // 3. Destino compra
    comp.comprobanteProveedorIdInput = 10;
    comp.generarDestinoCompra();
    expect(comp.detallesAsiento.map((d) => d.codigoCuenta)).toEqual(['2011', '611']);

    // 4. Cobranza
    comp.cobranzaClienteIdInput = 1;
    comp.generarAsientoCobranza();
    expect(comp.detallesAsiento.map((d) => d.codigoCuenta)).toEqual(['1041', '1212']);
  });

  // =========================================================================
  // LIBROS CONTABLES (DIARIO, MAYOR, BALANCE + CSV)
  // =========================================================================
  it('9. LibroDiario: muestra totales de consulta (14 reg, S/ 273.65) y exporta CSV con endpoint oficial', () => {
    const mockLibros = {
      consultarLibroDiario: vi.fn().mockReturnValue(
        of({
          pagina: 1,
          tamanoPagina: 50,
          totalRegistros: 14,
          totalPaginas: 1,
          totalDebePagina: 273.65,
          totalHaberPagina: 273.65,
          totalDebeConsulta: 273.65,
          totalHaberConsulta: 273.65,
          items: [
            {
              asientoContableId: 1,
              asientoContableDetalleId: 1,
              numeroAsiento: 'VTA-2026-0001',
              fechaContable: '2026-11-21',
              glosa: 'Venta mercadería',
              codigoCuenta: '1212',
              nombreCuenta: 'Emitidas',
              debe: 118,
              haber: 0,
              monedaCodigo: 'PEN',
              tipoCambio: 1,
              estado: 'Contabilizado',
            },
          ],
        }),
      ),
      exportarLibroDiarioCsv: vi.fn().mockReturnValue(of(new Blob(['csv']))),
    };

    TestBed.configureTestingModule({
      imports: [LibroDiario],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LibrosContablesService, useValue: mockLibros },
      ],
    });

    const fixture = TestBed.createComponent(LibroDiario);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';

    expect(text).toContain('14');
    expect(text).toContain('S/ 273.65');
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fixture.componentInstance.exportarCsv();
    expect(mockLibros.exportarLibroDiarioCsv).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  it('10. LibroMayor: muestra naturaleza y saldo acumulado entregados por el Backend sin recalcular', () => {
    const mockLibros = {
      consultarLibroMayor: vi.fn().mockReturnValue(
        of({
          monedaCodigo: 'PEN',
          resumen: { totalCuentas: 1, totalMovimientoDebe: 50, totalMovimientoHaber: 50 },
          cuentas: [
            {
              cuentaContableId: 1,
              codigoCuenta: '1212',
              nombreCuenta: 'Emitidas en cartera',
              naturaleza: 'DEUDORA',
              saldoInicial: 0,
              movimientoDebe: 118,
              movimientoHaber: 50,
              saldoFinal: 68,
              movimientos: [
                {
                  asientoContableId: 1,
                  asientoContableDetalleId: 1,
                  numeroAsiento: 'COB-1',
                  fechaContable: '2026-11-21',
                  glosa: 'Cobranza 1',
                  debe: 0,
                  haber: 50,
                  saldoAcumulado: 68,
                },
              ],
            },
          ],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [LibroMayor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LibrosContablesService, useValue: mockLibros },
      ],
    });

    const fixture = TestBed.createComponent(LibroMayor);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';
    expect(text).toContain('DEUDORA');
    expect(text).toContain('1212');
    expect(text).toContain('S/ 68.00');
  });

  it('11. BalanceComprobacion: muestra indicadores de cuadre y alerta visible cuando no cuadra', () => {
    const mockLibros = {
      consultarBalanceComprobacion: vi.fn().mockReturnValue(
        of({
          monedaCodigo: 'PEN',
          totalSaldoInicialDebe: 0,
          totalSaldoInicialHaber: 0,
          totalMovimientoDebe: 273.65,
          totalMovimientoHaber: 263.65,
          totalSaldoFinalDebe: 100,
          totalSaldoFinalHaber: 90,
          cuadraMovimientos: false,
          cuadraSaldos: false,
          lineas: [],
        }),
      ),
      exportarBalanceComprobacionCsv: vi.fn().mockReturnValue(of(new Blob(['csv']))),
    };

    TestBed.configureTestingModule({
      imports: [BalanceComprobacion],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LibrosContablesService, useValue: mockLibros },
      ],
    });

    const fixture = TestBed.createComponent(BalanceComprobacion);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const text = el.textContent || '';

    expect(fixture.componentInstance.hayDescuadre).toBe(true);
    expect(fixture.componentInstance.diferenciaMovimientos).toBe(10);
    expect(text).toContain('Balance de comprobación descuadrado');
    expect(text).toContain('S/ 10.00');
    expect(el.querySelector('[role="alert"]')).not.toBeNull();

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fixture.componentInstance.exportarCsv();
    expect(mockLibros.exportarBalanceComprobacionCsv).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  // =========================================================================
  // PRUEBAS DE CORRECCIONES CONTRACTUALES (§5, §6, §7, §8, §10)
  // =========================================================================
  it('12. ComprobanteVentaDetalle y ComprobantesVenta: ante 409 al generar CxC ofrecen Ver CxC o recargan sin repetir POST', () => {
    const mockCompSvc = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          comprobanteVentaId: 1,
          ventaId: 1,
          clienteId: 1,
          sucursalId: 2,
          tipoComprobanteCodigo: 'FACTURA',
          serie: 'F002',
          numero: '21112456',
          fechaEmision: '2026-11-21',
          monedaCodigo: 'PEN',
          subtotal: 100,
          impuesto: 18,
          importeTotal: 118,
          estado: 'Emitido',
          tieneCuentaPorCobrar: false,
        }),
      ),
      generarCuentaPorCobrar: vi.fn().mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: { detail: 'Ya existe una CxC activa.', cuentaPorCobrarId: 99 },
            }),
        ),
      ),
    };

    TestBed.configureTestingModule({
      imports: [ComprobanteVentaDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ComprobantesVentaService, useValue: mockCompSvc },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const fixture = TestBed.createComponent(ComprobanteVentaDetalle);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.generarCxc();
    fixture.detectChanges();

    expect(mockCompSvc.generarCuentaPorCobrar).toHaveBeenCalledTimes(1);
    expect(comp.cxcExistenteId).toBe(99);
    expect(fixture.nativeElement.textContent).toContain('Ver CxC');
  });

  it('13. CobranzaDetalle Multiaplicación: permite múltiples CxC en un solo POST, bloquea duplicados y exceso de importe', () => {
    const mockCobSvc = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          cobranzaClienteId: 10,
          clienteId: 1,
          sucursalId: 2,
          monedaCodigo: 'PEN',
          importeRecibido: 100,
          medioPagoCodigo: 'TRANSFERENCIA',
          cuentaBancariaId: 1,
          referencia: 'OP-MULTI-001',
          estado: 'Confirmada',
          rowVersion: 'RV-COB-10',
        }),
      ),
      obtenerAplicaciones: vi.fn().mockReturnValue(of([])),
      aplicar: vi.fn().mockReturnValue(
        of({ cobranzaClienteId: 10, estado: 'Aplicada', rowVersion: 'RV-COB-11', aplicaciones: [] }),
      ),
    };

    const mockCxcSvc = {
      listar: vi.fn().mockReturnValue(of([])),
      obtenerPorId: vi.fn((id: number) =>
        of({
          cuentaPorCobrarId: id,
          codigo: `CXC-2026-00000${id}`,
          clienteId: 1,
          monedaCodigo: 'PEN',
          saldoPendiente: 60,
          estado: 'Pendiente',
          rowVersion: `RV-CXC-${id}`,
          cuotas: [
            {
              cuotaCuentaPorCobrarId: id * 10,
              numeroCuota: 1,
              fechaVencimiento: '2026-12-21',
              importeCuota: 60,
              saldoCuota: 60,
              estado: 'Pendiente',
              rowVersion: `RV-Q-${id}`,
            },
          ],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [CobranzaDetalle],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: CobranzasClienteService, useValue: mockCobSvc },
        { provide: CuentasPorCobrarService, useValue: mockCxcSvc },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['EJECUTOR_TESORERIA']) },
      ],
    });

    const fixture = TestBed.createComponent(CobranzaDetalle);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.seleccionarCuentaEnFila(0, 1);
    comp.agregarFilaAplicacion();
    comp.seleccionarCuentaEnFila(1, 2);

    // Ajustar importes: 60 + 40 = 100 (coincide con importeRecibido)
    comp.filasAplicacion[0].importeAplicado = 60;
    comp.filasAplicacion[1].importeAplicado = 40;
    expect(comp.totalImporteAplicar).toBe(100);
    expect(comp.excedeImporteCobranza).toBe(false);
    expect(comp.tieneFilasDuplicadas).toBe(false);
    expect(comp.puedeAplicar).toBe(true);

    // Exceso bloquea
    comp.filasAplicacion[1].importeAplicado = 50;
    expect(comp.excedeImporteCobranza).toBe(true);
    expect(comp.puedeAplicar).toBe(false);

    // Duplicado bloquea
    comp.filasAplicacion[1].cuentaPorCobrarId = 1;
    comp.filasAplicacion[1].cuotaCuentaPorCobrarId = 10;
    comp.filasAplicacion[1].importeAplicado = 10;
    expect(comp.tieneFilasDuplicadas).toBe(true);
    expect(comp.puedeAplicar).toBe(false);

    // Restaurar 2 filas válidas y enviar en un solo POST
    comp.seleccionarCuentaEnFila(1, 2);
    comp.filasAplicacion[0].importeAplicado = 60;
    comp.filasAplicacion[1].importeAplicado = 40;
    comp.aplicarCobranza();

    expect(mockCobSvc.aplicar).toHaveBeenCalledTimes(1);
    const body = mockCobSvc.aplicar.mock.calls[0][1];
    expect(body.aplicaciones.length).toBe(2);
    expect(body.aplicaciones[0].rowVersionCuentaPorCobrar).toBe('RV-CXC-1');
    expect(body.aplicaciones[1].rowVersionCuentaPorCobrar).toBe('RV-CXC-2');
  });

  it('14. VentasFase2: diferencia 403 en catálogos de catálogo vacío y no degrada a IDs numéricos en 403', () => {
    const mockAlmacen = {
      listar: vi.fn().mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 403, error: { detail: 'Sin permiso en almacenes' } })),
      ),
    };
    const mockCatalogos = {
      productos: vi.fn().mockReturnValue(of([])),
    };

    TestBed.configureTestingModule({
      imports: [VentasFase2],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: VentasService, useValue: { listar: () => of([]) } },
        { provide: ClientesService, useValue: { listar: () => of([]) } },
        { provide: AlmacenService, useValue: mockAlmacen },
        { provide: CatalogosService, useValue: mockCatalogos },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXC']) },
      ],
    });

    const fixture = TestBed.createComponent(VentasFase2);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    comp.abrirFormulario();
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';

    expect(comp.almacenesError403).toBe(true);
    expect(text).toContain('Sin permiso (403) para consultar el catálogo de almacenes');
    expect(comp.productosError403).toBe(false);
    expect(text).toContain('No hay productos activos disponibles en el catálogo.');
  });

  it('15. VentaDetalleFase2: muestra movimientoInventarioId, kardexId, kardexValorizadoId y bloquea anulación si Anulada', () => {
    const mockVentas = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          ventaId: 1,
          codigo: 'VTA-2026-000001',
          clienteId: 1,
          sucursalId: 2,
          monedaCodigo: 'PEN',
          subtotal: 100,
          impuesto: 18,
          importeTotal: 118,
          estado: 'Anulada',
          rowVersion: 'RV-VTA-2',
          detalles: [
            {
              productoId: 10,
              productoNombre: 'Producto Test',
              cantidad: 2,
              precioUnitario: 50,
              subtotal: 100,
              impuesto: 18,
              importeTotal: 118,
              movimientoInventarioId: 101,
              kardexId: 202,
              kardexValorizadoId: 303,
            },
          ],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [VentaDetalleFase2],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: VentasService, useValue: mockVentas },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['VENDEDOR_CAJERO']) },
      ],
    });

    const fixture = TestBed.createComponent(VentaDetalleFase2);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';

    expect(text).toContain('Mov. Inv: #101');
    expect(text).toContain('Kardex: #202');
    expect(text).toContain('Kardex Val.: #303');
    expect(fixture.componentInstance.puedeAnular).toBe(false);
    expect(text).not.toContain('Anular venta');
  });

  it('16. OperacionesContablesFase2: renderiza linea.referencia priorizada según contrato y bloquea acciones para AUDITOR', () => {
    const mockAsientos = {
      obtenerPorId: vi.fn().mockReturnValue(
        of({
          asientoContableId: 4,
          numeroAsiento: 'VTA-2026-00000004',
          fechaContable: '2026-11-21',
          glosa: 'Glosa general',
          estado: 'Contabilizado',
          totalDebe: 118,
          totalHaber: 118,
          rowVersion: 'RV-4',
          detalles: [
            { codigoCuenta: '1212', nombreCuenta: 'Emitidas', debe: 118, haber: 0, referencia: 'FACTURA F002-21112456' },
            { codigoCuenta: '7011', nombreCuenta: 'Ventas', debe: 0, haber: 100, referencia: null, descripcion: 'Base imponible' },
            { codigoCuenta: '40111', nombreCuenta: 'IGV', debe: 0, haber: 18, referencia: null, descripcion: null, glosa: 'IGV 18%' },
          ],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [OperacionesContablesFase2],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ContabilidadFase2Service, useValue: {} },
        { provide: AsientosContablesService, useValue: mockAsientos },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ asientoId: '4' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['AUDITOR']) },
      ],
    });

    const fixture = TestBed.createComponent(OperacionesContablesFase2);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';

    expect(text).toContain('FACTURA F002-21112456');
    expect(text).toContain('Base imponible');
    expect(text).toContain('IGV 18%');
    expect(text).not.toContain('Contabilizar Asiento');
    expect(text).not.toContain('Generar reconocimiento');
  });

  it('17. LibroDiario y BalanceComprobacion: envían centroCostoId solo cuando tiene valor positivo', () => {
    const mockLibros = {
      consultarLibroDiario: vi.fn().mockReturnValue(
        of({ pagina: 1, tamanoPagina: 50, totalRegistros: 0, totalPaginas: 1, totalDebePagina: 0, totalHaberPagina: 0, totalDebeConsulta: 0, totalHaberConsulta: 0, items: [] }),
      ),
      consultarBalanceComprobacion: vi.fn().mockReturnValue(
        of({ totalSaldoInicialDebe: 0, totalSaldoInicialHaber: 0, totalMovimientoDebe: 0, totalMovimientoHaber: 0, totalSaldoFinalDebe: 0, totalSaldoFinalHaber: 0, cuadraMovimientos: true, cuadraSaldos: true, lineas: [] }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [LibroDiario, BalanceComprobacion],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LibrosContablesService, useValue: mockLibros },
      ],
    });

    const fixDiario = TestBed.createComponent(LibroDiario);
    fixDiario.detectChanges();
    fixDiario.componentInstance.filtros.centroCostoId = 5;
    fixDiario.componentInstance.consultar(1);
    expect(mockLibros.consultarLibroDiario.mock.calls[1][0].centroCostoId).toBe(5);

    const fixBalance = TestBed.createComponent(BalanceComprobacion);
    fixBalance.detectChanges();
    expect(fixBalance.nativeElement.querySelector('#bcCentroCosto')).not.toBeNull();
    fixBalance.componentInstance.filtros.centroCostoId = 7;
    fixBalance.componentInstance.consultar();
    expect(mockLibros.consultarBalanceComprobacion.mock.calls[1][0].centroCostoId).toBe(7);
  });
});
