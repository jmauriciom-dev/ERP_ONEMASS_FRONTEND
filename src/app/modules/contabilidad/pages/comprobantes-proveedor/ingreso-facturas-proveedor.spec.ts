import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, delay, of, Subject, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../../environments/environment';
import { ROL_GENERAL_PRUEBAS } from '../../../../core/config/acceso.config';
import {
  ComprobanteProveedorListaDto,
  ConfirmacionFacturaProveedorRespuestaDto,
  RecepcionPendienteFacturacionDto,
  SimulacionFacturaProveedorRespuestaDto,
} from '../../../../core/models/finanzas';
import { AuthService } from '../../../../core/services/auth';
import { OrdenCompraService } from '../../../../core/services/compras/orden-compra.service';
import { ProveedorService } from '../../../../core/services/compras/proveedor.service';
import {
  ComprobantesProveedorService,
  CuentasPorPagarService,
  ENTORNO_SIMULADOR_HABILITADO,
  IngresoFacturaProveedorService,
} from '../../../../core/services/finanzas';
import { SucursalContextService } from '../../../../core/services/sucursal-context.service';
import { ValidacionTresViasService } from '../../services/validacion-tres-vias.service';
import { AsistenteImportarXml } from './components/asistente-importar-xml/asistente-importar-xml';
import { SimuladorFacturaProveedor } from './components/simulador-factura-proveedor/simulador-factura-proveedor';
import { ComprobantesProveedor } from './comprobantes-proveedor';
import { ValidacionTresVias } from '../validacion-tres-vias/validacion-tres-vias';

describe('Fase 5G — Ingreso Dual de Facturas de Proveedor (XML / Simulador / Bandeja)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  const crearSimulacionMock = (
    overrides: Partial<SimulacionFacturaProveedorRespuestaDto> = {},
  ): SimulacionFacturaProveedorRespuestaDto => ({
    simulacionId: 'sim-5g-001',
    hashContenidoValidado: 'HASH_VALIDADO_SHA256',
    canalOrigen: 'XML',
    esDocumentoSimulado: false,
    estadoSimulacion: 'VIGENTE',
    expiraEnUtc: '2026-12-02T12:00:00Z',
    proveedorId: 10,
    rucEmisor: '20123456789',
    razonSocialProveedor: 'Proveedor Demo SAC',
    proveedorValido: true,
    duplicadoPorHash: false,
    duplicadoPorSerieNumero: false,
    tipoComprobanteCodigo: '01',
    serie: 'F001',
    numero: '00001234',
    fechaEmision: '2026-11-30',
    sucursalId: 2,
    sucursalNombre: 'Lima Centro',
    ordenCompraId: 50,
    numeroOrdenCompra: 'OC-2026-0050',
    recepcionIds: [101],
    numerosRecepcion: ['REC-2026-0101'],
    recepcionesPropuestas: [],
    monedaCodigo: 'PEN',
    tipoCambio: 1,
    baseGravada: 100,
    baseExonerada: 0,
    baseInafecta: 0,
    subtotal: 100,
    descuentoTotal: 0,
    impuesto: 18,
    importeTotal: 118,
    importeTotalMonedaBase: 118,
    igvValido: true,
    totalesCuadran: true,
    cantidadesValidas: true,
    preciosCoinciden: true,
    esFacturacionParcial: false,
    resultadoEsperadoTresVias: 'CONFORME',
    puedeConfirmar: true,
    nombreArchivoXml: 'factura.xml',
    tamanoBytesXml: 2048,
    hashSha256Xml: 'abcdef1234567890',
    contieneFirmaDigital: true,
    estadoFirmaDigital: 'PRESENTE_NO_VERIFICADA',
    firmaDigitalVerificadaCriptograficamente: false,
    estadoSunatCdr: 'SIN_EVIDENCIA_CDR',
    firmaCdrVerificadaCriptograficamente: false,
    lineas: [
      {
        numeroLinea: 1,
        codigoProducto: 'SKU-01',
        descripcion: 'Producto demo',
        cantidadDocumento: 5,
        saldoPendienteRecepcion: 5,
        cantidadOrdenadaOc: 5,
        precioDocumento: 20,
        precioOrdenCompra: 20,
        subtotal: 100,
        porcentajeImpuesto: 18,
        importeImpuesto: 18,
        importeTotal: 118,
        coincideCantidadExacta: true,
        excedeSaldoRecepcion: false,
        coincidePrecio: true,
      },
    ],
    diferencias: [],
    observaciones: [],
    ...overrides,
  });

  const crearConfirmacionMock = (
    overrides: Partial<ConfirmacionFacturaProveedorRespuestaDto> = {},
  ): ConfirmacionFacturaProveedorRespuestaDto => ({
    simulacionId: 'sim-5g-001',
    comprobanteProveedorId: 901,
    documentoProveedorRecibidoId: 77,
    tipoComprobanteCodigo: '01',
    serie: 'F001',
    numero: '00001234',
    serieNumero: 'F001-00001234',
    canalOrigen: 'XML',
    esDocumentoSimulado: false,
    sucursalId: 2,
    ordenCompraId: 50,
    recepcionPrincipalId: 101,
    recepcionIds: [101],
    estado: 'PENDIENTE_VALIDACION',
    estadoValidacionDocumentaria: 'PENDIENTE',
    estadoSunatCdr: 'SIN_EVIDENCIA_CDR',
    estadoFirmaDigital: 'PRESENTE_NO_VERIFICADA',
    siguienteAccion: 'VALIDAR_TRES_VIAS',
    rutaSiguienteAccion: '/contabilidad/cuentas-por-pagar/validaciones/901',
    esIdempotente: false,
    mensaje: 'Comprobante registrado correctamente.',
    resultadoConfirmacion: 'CREADO',
    ...overrides,
  });

  const crearRecepcionPendienteMock = (
    overrides: Partial<RecepcionPendienteFacturacionDto> = {},
  ): RecepcionPendienteFacturacionDto => ({
    recepcionId: 101,
    numero: 'REC-2026-0101',
    guia: 'T001-00099',
    sucursalId: 2,
    sucursalNombre: 'Lima Centro',
    ordenCompraId: 50,
    numeroOrdenCompra: 'OC-2026-0050',
    proveedorId: 10,
    proveedorRuc: '20123456789',
    proveedorRazonSocial: 'Proveedor Demo SAC',
    monedaCodigo: 'PEN',
    tipoCambioOc: 1,
    fechaLlegada: '2026-11-28',
    estadoRecepcion: 'CERRADA',
    estadoFacturacion: 'PENDIENTE_FACTURA',
    cantidadAceptadaTotal: 10,
    cantidadFacturadaTotal: 0,
    saldoPendienteTotal: 10,
    valorPendienteEstimado: 236,
    lineas: [
      {
        recepcionDetalleId: 501,
        ordenCompraDetalleId: 301,
        numeroLinea: 1,
        productoId: 800,
        sku: 'SKU-01',
        productoNombre: 'Producto demo',
        cantidadAceptada: 10,
        cantidadFacturada: 0,
        saldoPendienteFacturar: 10,
        precioUnitarioOc: 20,
        porcentajeImpuesto: 18,
      },
    ],
    ...overrides,
  });

  const crearAuthMock = (roles: string[]) => ({
    rolActual: () => roles[0] || '',
    roles: () => roles,
    usuario: () => ({ usuarioId: 1, nombre: 'Tester 5G', roles }),
    tieneRol: (...rolesPermitidos: string[]) => rolesPermitidos.some((r) => roles.includes(r)),
    tieneAlgunRol: (rolesPermitidos: string[]) => rolesPermitidos.some((r) => roles.includes(r)),
    sucursalActivaId: () => 2,
    sucursalActiva: () => ({
      sucursalId: 2,
      codigo: 'SUC-02',
      nombre: 'Lima Centro',
      puedeConsultar: true,
      puedeOperar: true,
    }),
    sucursales: () => [
      { sucursalId: 2, codigo: 'SUC-02', nombre: 'Lima Centro', puedeConsultar: true, puedeOperar: true },
      { sucursalId: 3, codigo: 'SUC-03', nombre: 'Arequipa', puedeConsultar: true, puedeOperar: true },
    ],
    alcanceSucursales: () => ({ alcanceGlobalConsulta: true, alcanceGlobalOperacion: true }),
  });

  it('1. Servicio: simularXml construye FormData multipart con nombres exactos del contrato y confirma CREADO/EXISTENTE', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ENTORNO_SIMULADOR_HABILITADO, useValue: true },
      ],
    });

    const service = TestBed.inject(IngresoFacturaProveedorService);
    const httpMock = TestBed.inject(HttpTestingController);

    const archivoXml = new File(['<FacturaPrueba></FacturaPrueba>'], 'factura.xml', { type: 'text/xml' });
    const archivoCdr = new File(['<ApplicationResponse/>'], 'cdr.xml', { type: 'text/xml' });

    let simRes: SimulacionFacturaProveedorRespuestaDto | undefined;
    service
      .simularXml(archivoXml, {
        archivoCdr,
        ordenCompraId: 50,
        recepcionIds: [101, 102],
        sucursalId: 2,
        tipoCambio: 3.75,
      })
      .subscribe((res) => (simRes = res));

    const reqSim = httpMock.expectOne(`${environment.apiUrl}/integraciones/proveedores/facturas/xml/simular`);
    expect(reqSim.request.method).toBe('POST');
    expect(reqSim.request.body instanceof FormData).toBe(true);
    const fd = reqSim.request.body as FormData;
    expect(fd.get('archivoXml')).toBeTruthy();
    expect(fd.get('archivoCdr')).toBeTruthy();
    expect(fd.get('ordenCompraId')).toBe('50');
    expect(fd.get('recepcionIds')).toBe('101,102');
    expect(fd.get('sucursalId')).toBe('2');
    expect(fd.get('tipoCambio')).toBe('3.75');
    reqSim.flush(crearSimulacionMock());
    expect(simRes?.simulacionId).toBe('sim-5g-001');

    let confCreado: ConfirmacionFacturaProveedorRespuestaDto | undefined;
    service
      .confirmarSimulacion('sim-5g-001', { hashContenidoValidado: 'HASH_VALIDADO_SHA256', sucursalId: 2 })
      .subscribe((r) => (confCreado = r));

    const req201 = httpMock.expectOne(
      `${environment.apiUrl}/integraciones/proveedores/facturas/simulaciones/sim-5g-001/confirmar`,
    );
    req201.flush(crearConfirmacionMock({ esIdempotente: false }), { status: 201, statusText: 'Created' });
    expect(confCreado?.resultadoConfirmacion).toBe('CREADO');

    let confExistente: ConfirmacionFacturaProveedorRespuestaDto | undefined;
    service
      .confirmarSimulacion('sim-5g-001', { hashContenidoValidado: 'HASH_VALIDADO_SHA256', sucursalId: 2 })
      .subscribe((r) => (confExistente = r));

    const req200 = httpMock.expectOne(
      `${environment.apiUrl}/integraciones/proveedores/facturas/simulaciones/sim-5g-001/confirmar`,
    );
    req200.flush(crearConfirmacionMock({ esIdempotente: true }), { status: 200, statusText: 'OK' });
    expect(confExistente?.resultadoConfirmacion).toBe('EXISTENTE');

    httpMock.verify();
  });

  it('2. Servicio: bloquea simulador con 403 cuando ENTORNO_SIMULADOR_HABILITADO es false y evalúa rol ACCESO_GENERAL_PRUEBAS', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ENTORNO_SIMULADOR_HABILITADO, useValue: false },
      ],
    });

    const service = TestBed.inject(IngresoFacturaProveedorService);
    expect(service.simuladorDisponibleEnEntorno).toBe(false);
    expect(service.puedeUsarSimulador([ROL_GENERAL_PRUEBAS])).toBe(false);

    let errCapturado: HttpErrorResponse | undefined;
    service
      .simularDesdeSimulador({
        rucProveedor: '20123456789',
        tipoComprobanteCodigo: '01',
        serie: 'SIM1',
        numero: '00000001',
        fechaEmision: '2026-11-30',
        monedaCodigo: 'PEN',
        subtotal: 100,
        descuentoTotal: 0,
        impuesto: 18,
        importeTotal: 118,
        lineas: [],
      })
      .subscribe({ error: (e) => (errCapturado = e) });

    expect(errCapturado?.status).toBe(403);
    expect(errCapturado?.error?.codigoError).toBe('SIMULADOR_BLOQUEADO_ENTORNO');
  });

  it('3. Servicio: listarRecepcionesPendientes envía filtros sucursalId, proveedorId, ordenCompraId y monedaCodigo', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ENTORNO_SIMULADOR_HABILITADO, useValue: true },
      ],
    });

    const service = TestBed.inject(IngresoFacturaProveedorService);
    const httpMock = TestBed.inject(HttpTestingController);

    let resultado: RecepcionPendienteFacturacionDto[] = [];
    service
      .listarRecepcionesPendientes({ sucursalId: 2, proveedorId: 10, ordenCompraId: 50, monedaCodigo: 'usd' })
      .subscribe((r) => (resultado = r));

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/recepciones/pendientes-facturacion` &&
        r.params.get('sucursalId') === '2' &&
        r.params.get('proveedorId') === '10' &&
        r.params.get('ordenCompraId') === '50' &&
        r.params.get('monedaCodigo') === 'USD',
    );
    req.flush([crearRecepcionPendienteMock({ estadoFacturacion: 'FACTURADA_PARCIAL', saldoPendienteTotal: 4 })]);
    expect(resultado.length).toBe(1);
    expect(resultado[0].estadoFacturacion).toBe('FACTURADA_PARCIAL');
    httpMock.verify();
  });

  it('4. Asistente XML: rechaza archivo vacío (0 B), extensión inválida y > 5 MB', () => {
    TestBed.configureTestingModule({
      imports: [AsistenteImportarXml],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    const fixture = TestBed.createComponent(AsistenteImportarXml);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    const simularInput = (archivo: File, cdr = false) => {
      const fakeInput = { files: [archivo], value: 'archivo' } as unknown as HTMLInputElement;
      const evt = { target: fakeInput } as unknown as Event;
      if (cdr) {
        comp.onArchivoCdrSeleccionado(evt);
      } else {
        comp.onArchivoXmlSeleccionado(evt);
      }
    };

    simularInput(new File([], 'vacia.xml', { type: 'text/xml' }));
    expect(comp.archivoXml).toBeNull();
    expect(comp.errorArchivoXml).toContain('vacío');

    simularInput(new File(['abc'], 'factura.pdf', { type: 'application/pdf' }));
    expect(comp.archivoXml).toBeNull();
    expect(comp.errorArchivoXml).toContain('.xml');

    const gigante = new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'grande.xml', { type: 'text/xml' });
    simularInput(gigante);
    expect(comp.archivoXml).toBeNull();
    expect(comp.errorArchivoXml).toContain('5 MB');

    simularInput(new File(['bad'], 'cdr.txt', { type: 'text/plain' }), true);
    expect(comp.archivoCdr).toBeNull();
    expect(comp.errorArchivoCdr).toContain('.xml o .zip');
  });

  it('5. Asistente XML: flujo 5 pasos, etiquetas honestas de firma/CDR, y recuperación ante 422 SIMULACION_EXPIRADA', () => {
    const simularSpy = vi
      .fn()
      .mockReturnValue(of(crearSimulacionMock({ estadoFirmaDigital: 'PRESENTE_NO_VERIFICADA', estadoSunatCdr: 'SIN_EVIDENCIA_CDR' })));
    const confirmarSpy = vi
      .fn()
      .mockReturnValueOnce(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 422,
              error: { codigoError: 'SIMULACION_EXPIRADA', mensaje: 'Simulación expirada' },
            }),
        ),
      )
      .mockReturnValueOnce(of(crearConfirmacionMock({ resultadoConfirmacion: 'CREADO' })));

    TestBed.configureTestingModule({
      imports: [AsistenteImportarXml],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            simularXml: simularSpy,
            confirmarSimulacion: confirmarSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AsistenteImportarXml);
    const comp = fixture.componentInstance;
    const archivo = new File(['<FacturaPrueba/>'], 'factura.xml', { type: 'text/xml' });
    comp.archivoXml = archivo;

    // Paso 1 -> Paso 2
    comp.interpretarXmlPaso1();
    expect(simularSpy).toHaveBeenCalledTimes(1);
    expect(comp.pasoActual).toBe(2);
    expect(comp.etiquetaFirmaDigital).toBe('Presente, no verificada');
    expect(comp.etiquetaEstadoCdr).toContain('no afirma aceptación por SUNAT');

    // Paso 3 -> Paso 4
    comp.irAPaso(3);
    comp.reSimularRelacionPaso3();
    expect(comp.pasoActual).toBe(4);

    // Intento 1 confirmar -> 422 SIMULACION_EXPIRADA conserva archivo y habilita re-simular
    comp.confirmarImportacion();
    expect(comp.simulacionExpiradaOConflicto).toBe(true);
    expect(comp.archivoXml).toBe(archivo);
    expect(comp.mensajeError).toContain('expiró');

    // Re-simular y confirmar con éxito -> Paso 5
    comp.volverASimular();
    comp.confirmarImportacion();
    expect(comp.pasoActual).toBe(5);
    expect(comp.confirmacion?.comprobanteProveedorId).toBe(901);
  });

  it('6. Asistente XML: evita doble envío mientras simula o confirma y muestra CDR documental sin inventar validación SUNAT', () => {
    const sujetoSim = new Subject<SimulacionFacturaProveedorRespuestaDto>();
    const simularSpy = vi.fn().mockReturnValue(sujetoSim.asObservable());
    const confirmarSpy = vi.fn();

    TestBed.configureTestingModule({
      imports: [AsistenteImportarXml],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            simularXml: simularSpy,
            confirmarSimulacion: confirmarSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AsistenteImportarXml);
    const comp = fixture.componentInstance;
    comp.archivoXml = new File(['<FacturaPrueba/>'], 'factura.xml', { type: 'text/xml' });
    comp.archivoCdr = new File(['<Zip/>'], 'R-factura.zip', { type: 'application/zip' });

    comp.interpretarXmlPaso1();
    comp.interpretarXmlPaso1(); // doble clic bloqueado
    expect(simularSpy).toHaveBeenCalledTimes(1);

    sujetoSim.next(
      crearSimulacionMock({
        estadoSunatCdr: 'CDR_ACEPTADO_CON_EVIDENCIA_DOCUMENTAL',
        codigoRespuestaCdr: '0',
      }),
    );
    sujetoSim.complete();

    expect(comp.etiquetaEstadoCdr).toContain('firma criptográfica no verificada');
  });

  it('7. ComprobantesProveedor: oculta Simular factura sin ACCESO_GENERAL_PRUEBAS y bloquea en Producción', () => {
    const scope$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 2,
      esConsolidado: false,
    });

    // Caso A: Sin ROL_GENERAL_PRUEBAS en Dev
    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ENTORNO_SIMULADOR_HABILITADO, useValue: true },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
        {
          provide: SucursalContextService,
          useValue: {
            sucursales: () => crearAuthMock([]).sucursales(),
            sucursalActivaId: () => 2,
            alcanceConsulta$: () => scope$.asObservable(),
            registrarProtectorCambios: vi.fn(),
          },
        },
        { provide: ComprobantesProveedorService, useValue: { listar: () => of([]) } },
        { provide: IngresoFacturaProveedorService, useValue: {
          puedeUsarSimulador: () => false,
          listarRecepcionesPendientes: () => of([]),
        } },
        { provide: CuentasPorPagarService, useValue: { listar: () => of([]) } },
        { provide: OrdenCompraService, useValue: { listar: () => of([]) } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    fixture.detectChanges();
    const html = fixture.nativeElement.textContent as string;
    expect(fixture.componentInstance.puedeUsarSimulador).toBe(false);
    expect(html).not.toContain('Simular factura');
    expect(html).not.toContain('no admite sucursalId');

    fixture.componentInstance.abrirSimulador();
    expect(fixture.componentInstance.mostrarSimulador).toBe(false);
    expect(fixture.componentInstance.mensajeError).toContain('Acceso denegado');
  });

  it('8. ComprobantesProveedor: muestra Simular factura con Dev + ACCESO_GENERAL_PRUEBAS y permite simular desde SimuladorFacturaProveedor', () => {
    const simularSpy = vi.fn().mockReturnValue(of(crearSimulacionMock({ canalOrigen: 'SIMULADOR', esDocumentoSimulado: true, serie: 'SIM1' })));
    const confirmarSpy = vi.fn().mockReturnValue(of(crearConfirmacionMock({ canalOrigen: 'SIMULADOR', esDocumentoSimulado: true, serie: 'SIM1' })));

    TestBed.configureTestingModule({
      imports: [SimuladorFacturaProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ENTORNO_SIMULADOR_HABILITADO, useValue: true },
        { provide: AuthService, useValue: crearAuthMock([ROL_GENERAL_PRUEBAS]) },
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            puedeUsarSimulador: (roles: string[]) => roles.includes(ROL_GENERAL_PRUEBAS),
            simularDesdeSimulador: simularSpy,
            confirmarSimulacion: confirmarSpy,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(SimuladorFacturaProveedor);
    const comp = fixture.componentInstance;
    comp.rucProveedor = '20123456789';
    comp.serie = 'f1'; // Se normaliza automáticamente a SIMF1
    comp.numero = '00000010';
    comp.lineas = [
      {
        codigoProducto: 'SKU-1',
        descripcion: 'Item',
        cantidad: 2,
        precioUnitario: 50,
        descuento: 0,
        subtotal: 100,
        porcentajeImpuesto: 18,
        importeImpuesto: 18,
        importeTotal: 118,
      },
    ];

    expect(comp.puedeUsarSimulador).toBe(true);
    comp.simular();
    expect(comp.serie).toBe('SIMF1');
    expect(simularSpy).toHaveBeenCalledTimes(1);
    expect(comp.simulacion?.canalOrigen).toBe('SIMULADOR');

    comp.confirmar();
    expect(confirmarSpy).toHaveBeenCalledTimes(1);
    expect(comp.confirmacion?.esDocumentoSimulado).toBe(true);
  });

  it('9. ComprobantesProveedor: Recibir factura desde Recepciones pendientes precarga sucursalId, ordenCompraId y recepcionIds sin crear factura automática', () => {
    const scope$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 2,
      esConsolidado: false,
    });
    const recepcionParcial = crearRecepcionPendienteMock({
      recepcionId: 777,
      sucursalId: 2,
      ordenCompraId: 50,
      estadoFacturacion: 'FACTURADA_PARCIAL',
      saldoPendienteTotal: 4,
    });

    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ENTORNO_SIMULADOR_HABILITADO, useValue: true },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP', ROL_GENERAL_PRUEBAS]) },
        {
          provide: SucursalContextService,
          useValue: {
            sucursales: () => crearAuthMock([]).sucursales(),
            sucursalActivaId: () => 2,
            alcanceConsulta$: () => scope$.asObservable(),
            registrarProtectorCambios: vi.fn(),
          },
        },
        { provide: ComprobantesProveedorService, useValue: { listar: () => of([]) } },
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            puedeUsarSimulador: () => true,
            listarRecepcionesPendientes: () => of([recepcionParcial]),
          },
        },
        { provide: CuentasPorPagarService, useValue: { listar: () => of([]) } },
        { provide: OrdenCompraService, useValue: { listar: () => of([]) } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.recepcionesPendientes.length).toBe(1);
    expect(comp.recepcionesPendientes[0].estadoFacturacion).toBe('FACTURADA_PARCIAL');

    comp.recibirFacturaDesdeRecepcion(recepcionParcial);
    expect(comp.mostrarAsistenteXml).toBe(true);
    expect(comp.precargaIngreso?.sucursalId).toBe(2);
    expect(comp.precargaIngreso?.ordenCompraId).toBe(50);
    expect(comp.precargaIngreso?.recepcionIds).toEqual([777]);
  });

  it('10. ComprobantesProveedor: cambio de sucursal limpia comprobantes, cancela consultas previas y reconsulta con sucursalId (y null en consolidado)', () => {
    const scope$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 2,
      esConsolidado: false,
    });

    const listarComp = vi.fn((sucursalId?: number | null) => {
      if (sucursalId === 2) {
        return of([{ comprobanteProveedorId: 1, serie: 'F001', numero: '1', sucursalId: 2 } as ComprobanteProveedorListaDto]).pipe(delay(20));
      }
      if (sucursalId === 3) {
        return of([{ comprobanteProveedorId: 2, serie: 'F003', numero: '9', sucursalId: 3 } as ComprobanteProveedorListaDto]);
      }
      return of([{ comprobanteProveedorId: 3, serie: 'F999', numero: '1', sucursalId: 99 } as ComprobanteProveedorListaDto]);
    });
    const listarRecep = vi.fn().mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
        {
          provide: SucursalContextService,
          useValue: {
            sucursales: () => crearAuthMock([]).sucursales(),
            sucursalActivaId: () => scope$.value.sucursalId,
            alcanceConsulta$: () => scope$.asObservable(),
            registrarProtectorCambios: vi.fn(),
          },
        },
        { provide: ComprobantesProveedorService, useValue: { listar: listarComp } },
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            puedeUsarSimulador: () => false,
            listarRecepcionesPendientes: listarRecep,
          },
        },
        { provide: CuentasPorPagarService, useValue: { listar: () => of([]) } },
        { provide: OrdenCompraService, useValue: { listar: () => of([]) } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    // Cambio rápido a sucursal 3 limpia y reemplaza sin dejar datos de sucursal 2
    scope$.next({ sucursalId: 3, esConsolidado: false });
    expect(listarComp).toHaveBeenCalledWith(3);
    expect(listarRecep).toHaveBeenCalledWith({ sucursalId: 3 });
    expect(comp.comprobantes.map((c) => c.comprobanteProveedorId)).toEqual([2]);

    // Cambio a modo consolidado (null)
    scope$.next({ sucursalId: null, esConsolidado: true });
    expect(listarComp).toHaveBeenCalledWith(null);
    expect(comp.comprobantes.map((c) => c.comprobanteProveedorId)).toEqual([3]);
  });

  it('11. ComprobantesProveedor: estados del proceso y acciones intuitivas (sin botón Validar cuando ya está VALIDADO o CXP_GENERADA)', () => {
    const scope$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 2,
      esConsolidado: false,
    });
    const baseComp = {
      tipoComprobanteCodigo: '01',
      tipoComprobanteNombre: 'Factura',
      fechaEmision: '2026-11-30',
      proveedorId: 10,
      proveedorNombre: 'Prov 1',
      proveedorRuc: '20111111111',
      monedaCodigo: 'PEN',
      subtotal: 100,
      impuesto: 18,
      importeTotal: 118,
      ordenCompraId: 50,
      recepcionId: 101,
      habilitado: true,
    };

    const comprobantesMock: ComprobanteProveedorListaDto[] = [
      {
        ...baseComp,
        comprobanteProveedorId: 11,
        serie: 'F001',
        numero: '0011',
        canalOrigen: 'XML',
        estadoProceso: 'PENDIENTE_VALIDACION',
      },
      {
        ...baseComp,
        comprobanteProveedorId: 12,
        serie: 'F001',
        numero: '0012',
        importeTotal: 200,
        canalOrigen: 'SIMULADOR',
        esDocumentoSimulado: true,
        estadoProceso: 'VALIDADO',
      },
      {
        ...baseComp,
        comprobanteProveedorId: 13,
        serie: 'F001',
        numero: '0013',
        importeTotal: 300,
        estadoProceso: 'OBSERVADO',
      },
      {
        ...baseComp,
        comprobanteProveedorId: 14,
        serie: 'F001',
        numero: '0014',
        importeTotal: 400,
        tieneCuentaPorPagar: true,
        cuentaPorPagarId: 88,
        estadoProceso: 'CXP_GENERADA',
      },
      {
        ...baseComp,
        comprobanteProveedorId: 15,
        serie: 'F001',
        numero: '0015',
        importeTotal: 500,
        asientoContableId: 55,
        estadoProceso: 'CONTABILIZADO',
      },
      {
        ...baseComp,
        comprobanteProveedorId: 16,
        serie: 'F001',
        numero: '0016',
        importeTotal: 600,
        habilitado: false,
      },
    ];

    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP', ROL_GENERAL_PRUEBAS]) },
        {
          provide: SucursalContextService,
          useValue: {
            sucursales: () => crearAuthMock([]).sucursales(),
            sucursalActivaId: () => 2,
            alcanceConsulta$: () => scope$.asObservable(),
            registrarProtectorCambios: vi.fn(),
          },
        },
        { provide: ComprobantesProveedorService, useValue: { listar: () => of(comprobantesMock) } },
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            puedeUsarSimulador: () => true,
            listarRecepcionesPendientes: () => of([]),
          },
        },
        { provide: CuentasPorPagarService, useValue: { listar: () => of([]) } },
        { provide: OrdenCompraService, useValue: { listar: () => of([]) } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.obtenerEstadoProceso(comprobantesMock[0])).toBe('PENDIENTE_VALIDACION');
    expect(comp.obtenerEstadoProceso(comprobantesMock[1])).toBe('VALIDADO');
    expect(comp.obtenerEstadoProceso(comprobantesMock[2])).toBe('OBSERVADO');
    expect(comp.obtenerEstadoProceso(comprobantesMock[3])).toBe('CXP_GENERADA');
    expect(comp.obtenerEstadoProceso(comprobantesMock[4])).toBe('CONTABILIZADO');
    expect(comp.obtenerEstadoProceso(comprobantesMock[5])).toBe('INACTIVO');

    const rows = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLElement[];
    expect(rows.length).toBe(6);
    expect(rows[0].textContent).toContain('Validar comprobante');
    expect(rows[1].textContent).toContain('Generar cuenta por pagar');
    expect(rows[1].textContent).not.toContain('Validar comprobante');
    expect(rows[2].textContent).toContain('Revisar observaciones');
    expect(rows[3].textContent).toContain('Ver CxP');
    expect(rows[4].textContent).toContain('Ver asiento');
    expect(rows[5].textContent).toContain('Inactivo / Anulado');
    expect(rows[5].querySelectorAll('button, a').length).toBe(0);
  });

  it('12. ComprobantesProveedor: validar idempotente ("ya fue validado") y generar CxP existente (409 EXISTENTE) no muestran error rojo', () => {
    const scope$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 2,
      esConsolidado: false,
    });
    const validarSpy = vi.fn().mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { mensaje: 'El comprobante ya fue validado previamente.', resultadoCodigo: 'CONFORME' },
          }),
      ),
    );
    const generarCxpSpy = vi.fn().mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              mensaje: 'El comprobante ya tiene una cuenta por pagar generada.',
              cuentaPorPagarId: 700,
              codigo: 'CXP-00700',
            },
          }),
      ),
    );

    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
        {
          provide: SucursalContextService,
          useValue: {
            sucursales: () => crearAuthMock([]).sucursales(),
            sucursalActivaId: () => 2,
            alcanceConsulta$: () => scope$.asObservable(),
            registrarProtectorCambios: vi.fn(),
          },
        },
        {
          provide: ComprobantesProveedorService,
          useValue: {
            listar: () =>
              of([
                {
                  comprobanteProveedorId: 20,
                  tipoComprobanteCodigo: '01',
                  serie: 'F001',
                  numero: '0020',
                  fechaEmision: '2026-11-30',
                  proveedorId: 10,
                  proveedorNombre: 'Prov 1',
                  proveedorRuc: '20111111111',
                  monedaCodigo: 'PEN',
                  importeTotal: 118,
                  habilitado: true,
                } as ComprobanteProveedorListaDto,
              ]),
            validar: validarSpy,
            generarCuentaPorPagar: generarCxpSpy,
          },
        },
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            puedeUsarSimulador: () => false,
            listarRecepcionesPendientes: () => of([]),
          },
        },
        { provide: CuentasPorPagarService, useValue: { listar: () => of([]) } },
        { provide: OrdenCompraService, useValue: { listar: () => of([]) } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.validarDocumento(20);
    expect(comp.mensajeError).toBe('');
    expect(comp.mensajeInfo).toContain('ya estaba validado');
    expect(comp.obtenerEstadoProceso(comp.comprobantes[0])).toBe('VALIDADO');

    comp.solicitarConfirmacionCxP(comp.comprobantes[0]);
    expect(comp.comprobanteConfirmarCxp?.comprobanteProveedorId).toBe(20);
    comp.confirmarGenerarCxP();

    expect(comp.mensajeError).toBe('');
    expect(comp.resultadoCxpTipo).toBe('EXISTENTE');
    expect(comp.resultadoCxpReciente?.codigo).toBe('CXP-00700');
    expect(comp.mensajeInfo).toContain('CxP existente');
  });

  it('13. ValidacionTresVias: maneja 409 EXISTENTE al generar CxP mostrando tarjeta de cuenta generada y enlace Ver CxP', () => {
    const validacionConforme = {
      validacionDocumentariaId: 10,
      comprobanteProveedorId: 44,
      resultadoCodigo: 'CONFORME',
      fechaValidacion: '2026-11-30',
      expedienteCompleto: true,
      proveedorValido: true,
      comprobanteValido: true,
      comprobanteDuplicado: false,
      documentosCoincidentes: true,
      observacionGeneral: 'Conforme',
      factura: {
        comprobanteProveedorId: 44,
        tipoComprobanteCodigo: '01',
        serie: 'F001',
        numero: '0044',
        fechaEmision: '2026-11-30',
        proveedorId: 10,
        proveedorNombre: 'Prov 1',
        proveedorRuc: '20111111111',
        monedaCodigo: 'PEN',
        importeTotal: 118,
        subtotal: 100,
        impuesto: 18,
      },
      ordenCompra: null,
      recepcion: null,
      lineas: [],
    };

    const generarSpy = vi.fn().mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              mensaje: 'Ya existe una cuenta por pagar para este comprobante.',
              cuentaPorPagarId: 999,
              codigo: 'CXP-00999',
            },
          }),
      ),
    );

    TestBed.configureTestingModule({
      imports: [ValidacionTresVias],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: '44' }) },
            paramMap: of(convertToParamMap({ id: '44' })),
          },
        },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
        {
          provide: ValidacionTresViasService,
          useValue: {
            obtener: () => of(validacionConforme),
            obtenerCuentaPorPagar: () => of({ existe: false, cuenta: null }),
            ejecutar: () => of(validacionConforme),
            generarCuentaPorPagar: generarSpy,
          },
        },
      ],
    });

    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const fixture = TestBed.createComponent(ValidacionTresVias);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.generarCuentaPorPagar();
    fixture.detectChanges();

    expect(comp.mensajeError).toBe('');
    expect(comp.cuentaGenerada?.cuentaPorPagarId).toBe(999);
    expect(comp.cuentaGenerada?.codigo).toBe('CXP-00999');
    expect(comp.mensajeExito).toContain('La cuenta por pagar ya existe');
    expect(fixture.nativeElement.textContent).toContain('Ver CxP');
  });

  it('14. ComprobantesProveedor: CONTADOR_GENERAL no invoca GET /api/ordenes-compra sin permiso funcional', () => {
    const scope$ = new BehaviorSubject<{ sucursalId: number | null; esConsolidado: boolean }>({
      sucursalId: 1,
      esConsolidado: false,
    });
    const listarOrdenesSpy = vi.fn().mockReturnValue(of([]));
    const listarRecepcionesSpy = vi.fn().mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [ComprobantesProveedor],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthMock(['CONTADOR_GENERAL']) },
        {
          provide: SucursalContextService,
          useValue: {
            sucursales: () => crearAuthMock(['CONTADOR_GENERAL']).sucursales(),
            sucursalActivaId: () => 1,
            alcanceConsulta$: () => scope$.asObservable(),
            registrarProtectorCambios: vi.fn(),
          },
        },
        { provide: ComprobantesProveedorService, useValue: { listar: () => of([]) } },
        {
          provide: IngresoFacturaProveedorService,
          useValue: {
            puedeUsarSimulador: () => false,
            listarRecepcionesPendientes: listarRecepcionesSpy,
          },
        },
        { provide: CuentasPorPagarService, useValue: { listar: () => of([]) } },
        { provide: OrdenCompraService, useValue: { listar: listarOrdenesSpy } },
        { provide: ProveedorService, useValue: { getProveedores: () => of([]) } },
      ],
    });

    const fixture = TestBed.createComponent(ComprobantesProveedor);
    fixture.detectChanges();

    expect(listarOrdenesSpy).not.toHaveBeenCalled();
    expect(listarRecepcionesSpy).toHaveBeenCalledWith({ sucursalId: 1 });
  });
});
