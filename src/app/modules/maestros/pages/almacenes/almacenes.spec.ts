import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { API_CONFIG } from '../../../../core/config/api.config';
import { SucursalCatalogo } from '../../../../core/models/compras/catalogos';
import { AlmacenDto } from '../../../../core/models/maestros/almacen';
import { AuthService } from '../../../../core/services/auth';
import { Almacenes } from './almacenes';

const CATALOGO_SUCURSALES: SucursalCatalogo[] = [
  { id: 1, codigo: 'CEDI-CENTRAL', nombre: 'CEDI Central', tipoSucursal: 'CEDI', activo: true },
];

const ALM_CENTRAL: AlmacenDto = {
  id: 1,
  codigo: 'ALM-CENTRAL',
  nombre: 'Almacén Central',
  tipoAlmacen: 'CENTRAL',
  direccion: 'Av. Argentina 2500, Callao, Peru',
  ubigeo: '070101',
  tiendaId: null,
  capacidadTotalM3: 1500,
  activo: true,
  totalZonas: 3,
  totalUbicaciones: 24,
  sucursalId: 1,
  sucursalCodigo: 'CEDI-CENTRAL',
  sucursalNombre: 'CEDI Central',
  tipoSucursal: 'CEDI',
};

const ALM_SUR: AlmacenDto = {
  id: 6,
  codigo: 'ALM-SUR',
  nombre: 'Almacén Sur',
  tipoAlmacen: 'SUR',
  direccion: 'Av. Panamericana Sur Km 18',
  ubigeo: '150142',
  tiendaId: 12,
  capacidadTotalM3: 800,
  activo: true,
  totalZonas: 2,
  totalUbicaciones: 10,
  sucursalId: null,
  sucursalCodigo: null,
  sucursalNombre: null,
  tipoSucursal: null,
};

function crearAuthStub(roles: string[]) {
  return {
    tieneRol: (...permitidos: string[]) => roles.some((r) => permitidos.includes(r)),
    salir: vi.fn(() => of(null)),
  };
}

describe('Almacenes', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function configurar(
    roles: string[],
    almacenesIniciales: AlmacenDto[] = [ALM_CENTRAL, ALM_SUR],
  ) {
    await TestBed.configureTestingModule({
      imports: [Almacenes],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: crearAuthStub(roles) },
      ],
    }).compileComponents();

    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Almacenes);
    fixture.detectChanges();

    const reqCatalogo = httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`);
    expect(reqCatalogo.request.method).toBe('GET');
    reqCatalogo.flush(CATALOGO_SUCURSALES);

    const reqLista = httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes`);
    expect(reqLista.request.method).toBe('GET');
    reqLista.flush(almacenesIniciales);

    fixture.detectChanges();
    return { fixture, httpMock };
  }

  it('10. Muestra ALM-CENTRAL con CEDI Central', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('ALM-CENTRAL');
    expect(texto).toContain('Almacén Central');
    expect(texto).toContain('CEDI Central');
    expect(texto).toContain('CEDI-CENTRAL');
    httpMock.verify();
  });

  it('11. Muestra ALM-SUR como "Sin sucursal asignada"', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('ALM-SUR');
    expect(texto).toContain('Almacén Sur');
    expect(texto).toContain('Sin sucursal asignada');
    httpMock.verify();
  });

  it('12. Envía sucursalId null y no 0 al crear sin sucursal', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    comp.abrirNuevo();
    comp.almacenForm.patchValue({
      codigo: 'ALM-TEMP',
      nombre: 'Almacén Temporal',
      tipoAlmacen: 'RESERVA',
      direccion: 'Jr. Prueba 123',
      ubigeo: '150101',
      capacidadTotalM3: 100,
      sucursalId: 0 as unknown as null, // incluso si llegara 0, debe normalizarse a null
    });
    comp.guardarAlmacen();

    const reqPost = httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes`);
    expect(reqPost.request.method).toBe('POST');
    expect(reqPost.request.body.sucursalId).toBeNull();
    reqPost.flush({ ...ALM_SUR, id: 9, codigo: 'ALM-TEMP', nombre: 'Almacén Temporal', tipoAlmacen: 'RESERVA' });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes`).flush([ALM_CENTRAL, ALM_SUR]);
    httpMock.verify();
  });

  it('13. Conserva tipoAlmacen CENTRAL al editar ALM-CENTRAL', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    comp.abrirEditar(ALM_CENTRAL);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes/1`).flush(ALM_CENTRAL);
    fixture.detectChanges();

    expect(comp.almacenForm.getRawValue().tipoAlmacen).toBe('CENTRAL');
    comp.guardarAlmacen();

    const reqPut = httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes/1`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body.tipoAlmacen).toBe('CENTRAL');
    reqPut.flush(ALM_CENTRAL);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes`).flush([ALM_CENTRAL, ALM_SUR]);
    httpMock.verify();
  });

  it('14. Conserva tipoAlmacen SUR al editar ALM-SUR sin vincular sucursal automáticamente', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    comp.abrirEditar(ALM_SUR);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes/6`).flush(ALM_SUR);
    fixture.detectChanges();

    expect(comp.almacenForm.getRawValue().tipoAlmacen).toBe('SUR');
    expect(comp.almacenForm.getRawValue().sucursalId).toBeNull();
    comp.guardarAlmacen();

    const reqPut = httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes/6`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body.tipoAlmacen).toBe('SUR');
    expect(reqPut.request.body.sucursalId).toBeNull();
    reqPut.flush(ALM_SUR);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes`).flush([ALM_CENTRAL, ALM_SUR]);
    httpMock.verify();
  });

  it('15. Filtra por sucursal enviando sucursalId en GET /api/almacenes', async () => {
    const { fixture, httpMock } = await configurar(['ANALISTA_COMPRAS']);
    const comp = fixture.componentInstance;

    comp.cambiarFiltroSucursal('1');
    const reqFiltro = httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes?sucursalId=1`);
    expect(reqFiltro.request.method).toBe('GET');
    reqFiltro.flush([ALM_CENTRAL]);
    fixture.detectChanges();

    expect(comp.almacenesFiltrados().map((a) => a.codigo)).toEqual(['ALM-CENTRAL']);
    httpMock.verify();
  });

  it('16. No pierde propiedades (como tiendaId) al ejecutar PUT', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    comp.abrirEditar(ALM_SUR);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes/6`).flush(ALM_SUR);
    fixture.detectChanges();

    comp.almacenForm.patchValue({ nombre: 'Almacén Sur Actualizado' });
    comp.guardarAlmacen();

    const reqPut = httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes/6`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body).toEqual({
      codigo: 'ALM-SUR',
      nombre: 'Almacén Sur Actualizado',
      tipoAlmacen: 'SUR',
      direccion: 'Av. Panamericana Sur Km 18',
      ubigeo: '150142',
      tiendaId: 12,
      sucursalId: null,
      capacidadTotalM3: 800,
      activo: true,
    });
    reqPut.flush({ ...ALM_SUR, nombre: 'Almacén Sur Actualizado' });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/almacenes`).flush([ALM_CENTRAL, ALM_SUR]);
    httpMock.verify();
  });
});
