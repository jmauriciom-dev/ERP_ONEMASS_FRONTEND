import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_CONFIG } from '../../config/api.config';
import {
  ActualizarUsuarioSucursalesDto,
  UsuarioSucursalesAdminDto,
} from '../../models/seguridad/usuario-sucursal';
import { UsuarioSucursalService } from './usuario-sucursal.service';

const RESPUESTA_ADMIN: UsuarioSucursalesAdminDto = {
  usuarioId: 1,
  correo: 'usuario@tiendasmass.pe',
  nombre: 'Nombre',
  apellidos: 'Apellidos',
  estado: 'ACTIVO',
  habilitado: true,
  roles: ['OPERADOR_TIENDA'],
  rowVersionUsuario: 'AAAAAAAACCw=',
  asignaciones: [
    {
      id: 1,
      usuarioId: 1,
      sucursalId: 2,
      sucursalCodigo: 'TDA-CARQUIN-01',
      sucursalNombre: 'Tienda Mass Carquín',
      tipoSucursal: 'TIENDA',
      esPrincipal: true,
      puedeConsultar: true,
      puedeOperar: true,
      fechaInicio: '2026-11-18T00:00:00Z',
      fechaFin: null,
      habilitado: true,
      rowVersion: 'BASE64',
    },
  ],
};

describe('UsuarioSucursalService', () => {
  let service: UsuarioSucursalService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UsuarioSucursalService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('obtenerAsignaciones ejecuta GET con la URL esperada', async () => {
    const promesa = firstValueFrom(service.obtenerAsignaciones(1));

    const req = httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`);
    expect(req.request.method).toBe('GET');
    req.flush(RESPUESTA_ADMIN);

    const resultado = await promesa;
    expect(resultado).toEqual(RESPUESTA_ADMIN);
  });

  it('actualizarAsignaciones ejecuta PUT con URL y payload exactos sin enviar actorId', async () => {
    const payload: ActualizarUsuarioSucursalesDto = {
      rowVersionUsuario: 'AAAAAAAACCw=',
      asignaciones: [
        {
          sucursalId: 2,
          esPrincipal: true,
          puedeConsultar: true,
          puedeOperar: true,
          fechaInicio: '2026-11-18T00:00:00Z',
          fechaFin: null,
          habilitado: true,
        },
      ],
    };

    const promesa = firstValueFrom(service.actualizarAsignaciones(1, payload));

    const req = httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    expect('actorId' in req.request.body).toBe(false);
    expect('actorId' in req.request.body.asignaciones[0]).toBe(false);
    req.flush(RESPUESTA_ADMIN);

    const resultado = await promesa;
    expect(resultado.rowVersionUsuario).toBe('AAAAAAAACCw=');
  });
});
