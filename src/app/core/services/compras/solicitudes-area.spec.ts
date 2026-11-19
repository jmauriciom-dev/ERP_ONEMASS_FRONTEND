import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { routes } from '../../../app.routes';
import { API_CONFIG } from '../../config/api.config';
import {
  CorregirSolicitudPedidoDto,
  CrearSolicitudPedidoDto,
} from '../../models/compras/solicitud-pedido';
import { CatalogosService } from './catalogos.service';
import { CatalogoServicioService } from './catalogo-servicio.service';
import { SolicitudPedidoService } from './solicitud-pedido.service';
import { sesionInterceptor } from '../../interceptors/jwt';
import { AuthService } from '../auth';

describe('Solicitudes de Compras en ambas rutas', () => {
  let area: EnvironmentInjector;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([sesionInterceptor])),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { token: () => 'sesion-prueba' } },
    ] });
    const ruta = routes.find(r => r.path === 'solicitudes-compra')!;
    area = createEnvironmentInjector(ruta.providers!, TestBed.inject(EnvironmentInjector));
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    area.destroy();
  });

  it('usa el mismo endpoint protegido en la ruta personal y en Compras', () => {
    area.get(SolicitudPedidoService).listar().subscribe();
    const personales = http.expectOne(API_CONFIG.baseUrl + '/solicitudes-pedido');
    expect(personales.request.headers.get('Authorization')).toBe('Bearer sesion-prueba');
    personales.flush([]);

    TestBed.inject(SolicitudPedidoService).listar().subscribe();
    http.expectOne(API_CONFIG.baseUrl + '/solicitudes-pedido').flush([]);
  });

  it('envía y corrige solicitudes personales sin enviar un identificador de usuario desde el navegador', () => {
    const solicitud: CrearSolicitudPedidoDto = {
      sucursalId: 1,
      areaSolicitante: 'Transporte',
      tipo: 'SERVICIO',
      detalles: [{ cantidad: 1, descripcion: 'Mantenimiento' }],
    };
    const servicio = area.get(SolicitudPedidoService);
    servicio.crear(solicitud).subscribe();
    const crear = http.expectOne(API_CONFIG.baseUrl + '/solicitudes-pedido');
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual(solicitud);
    expect(crear.request.body.sucursalId).toBe(1);
    expect('usuarioId' in crear.request.body).toBe(false);
    crear.flush({ id: 15 });

    const correccion: CorregirSolicitudPedidoDto = {
      areaSolicitante: solicitud.areaSolicitante,
      tipo: solicitud.tipo,
      detalles: solicitud.detalles,
    };
    servicio.corregir(15, correccion).subscribe();
    const corregir = http.expectOne(API_CONFIG.baseUrl + '/solicitudes-pedido/15');
    expect(corregir.request.method).toBe('PUT');
    expect('sucursalId' in corregir.request.body).toBe(false);
    corregir.flush({ id: 15 });
  });

  it('carga los catálogos de consulta del acceso compartido', () => {
    area.get(CatalogosService).productos().subscribe();
    http.expectOne(API_CONFIG.baseUrl + '/catalogos/productos').flush([]);
    area.get(CatalogoServicioService).listar().subscribe();
    http.expectOne(API_CONFIG.baseUrl + '/catalogo-servicios').flush([]);
  });

  it('mantiene el token fuera de otros destinos', () => {
    TestBed.inject(HttpClient).get('https://servicio-externo.invalid/api').subscribe();
    const otraRuta = http.expectOne('https://servicio-externo.invalid/api');
    expect(otraRuta.request.headers.has('Authorization')).toBe(false);
    otraRuta.flush({});
  });
});
