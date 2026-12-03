import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG } from '../../config/api.config';
import { CrearSolicitudPedidoDto, SolicitudPedido } from '../../models/compras/solicitud-pedido';
import { SolicitudPedidoService } from './solicitud-pedido.service';

describe('SolicitudPedidoService', () => {
  let service: SolicitudPedidoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SolicitudPedidoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('envía el DTO completo de creación, incluido sucursalId, sin datos de actor o permisos', () => {
    const dto: CrearSolicitudPedidoDto = {
      sucursalId: 7,
      areaSolicitante: 'Mantenimiento',
      tipo: 'MATERIAL',
      observacion: 'Revisión preventiva',
      detalles: [{ productoId: 25, cantidad: 1 }],
    };

    const recibidas: SolicitudPedido[] = [];
    service.crear(dto).subscribe(respuesta => { recibidas.push(respuesta); });

    const req = http.expectOne(`${API_CONFIG.baseUrl}/solicitudes-pedido`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    expect(req.request.body.sucursalId).toBe(7);
    for (const prohibido of ['usuarioId', 'actorId', 'puedeConsultar', 'puedeOperar', 'sucursal']) {
      expect(prohibido in req.request.body).toBe(false);
    }

    const respuesta: SolicitudPedido = {
      id: 1,
      numero: 'SP-2026-0001',
      sucursalId: 7,
      sucursalCodigo: 'CEDI-CENTRAL',
      sucursalNombre: 'CEDI Central OneMASS',
      tipoSucursal: 'CEDI',
      areaSolicitante: 'Mantenimiento',
      centroCostoId: null,
      tipo: 'MATERIAL',
      fechaSolicitud: '2026-11-19',
      observacion: 'Revisión preventiva',
      estado: 'PENDIENTE_AUTORIZACION',
      fechaDecision: null,
      motivoRechazo: null,
      detalles: [],
    };
    req.flush(respuesta);
    expect(recibidas[0].sucursalId).toBe(7);
    expect(recibidas[0].sucursalCodigo).toBe('CEDI-CENTRAL');
    expect(recibidas[0].tipoSucursal).toBe('CEDI');
  });

  it('conserva los datos territoriales null en respuestas históricas', () => {
    const respuesta = {
      id: 2,
      numero: 'SP-2024-0001',
      sucursalId: null,
      sucursalCodigo: null,
      sucursalNombre: null,
      tipoSucursal: null,
      areaSolicitante: 'Mantenimiento',
      tipo: 'MATERIAL',
      fechaSolicitud: '2024-01-01',
      cantidadItems: 1,
      estado: 'APROBADA',
      solicitudCotizacionId: null,
      ordenCompraId: null,
    };

    service.listar().subscribe(solicitudes => {
      expect(solicitudes[0]).toEqual(respuesta);
      expect(solicitudes[0].sucursalId).toBeNull();
    });

    const req = http.expectOne(`${API_CONFIG.baseUrl}/solicitudes-pedido`);
    expect(req.request.method).toBe('GET');
    req.flush([respuesta]);
  });

  it('envía ?sucursalId cuando se indica sucursal y lo omite en consulta consolidada', () => {
    service.listar(undefined, 7).subscribe();
    const reqSucursal = http.expectOne(
      r =>
        r.url === `${API_CONFIG.baseUrl}/solicitudes-pedido` &&
        r.params.get('sucursalId') === '7' &&
        !r.params.has('estado'),
    );
    expect(reqSucursal.request.method).toBe('GET');
    reqSucursal.flush([]);

    service.listar('PENDIENTE_AUTORIZACION', 7).subscribe();
    const reqCombinado = http.expectOne(
      r =>
        r.url === `${API_CONFIG.baseUrl}/solicitudes-pedido` &&
        r.params.get('estado') === 'PENDIENTE_AUTORIZACION' &&
        r.params.get('sucursalId') === '7',
    );
    expect(reqCombinado.request.method).toBe('GET');
    reqCombinado.flush([]);

    service.listar(undefined, null).subscribe();
    const reqConsolidado = http.expectOne(
      r => r.url === `${API_CONFIG.baseUrl}/solicitudes-pedido` && !r.params.has('sucursalId'),
    );
    expect(reqConsolidado.request.method).toBe('GET');
    reqConsolidado.flush([]);
  });
});
