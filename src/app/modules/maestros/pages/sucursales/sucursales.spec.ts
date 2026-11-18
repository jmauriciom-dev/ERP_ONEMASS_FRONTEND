import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { API_CONFIG } from '../../../../core/config/api.config';
import { SucursalDetalleDto, SucursalListaDto } from '../../../../core/models/maestros/sucursal';
import { AuthService } from '../../../../core/services/auth';
import { Sucursales } from './sucursales';

const CEDI_LISTA: SucursalListaDto = {
  id: 1,
  codigo: 'CEDI-CENTRAL',
  nombre: 'CEDI Central',
  tipoSucursal: 'CEDI',
  codigoEstablecimientoSunat: '0001',
  direccion: 'Av. Argentina 2500, Callao, Peru',
  ubigeo: '070101',
  telefono: '01-555-0100',
  centroCostoId: null,
  centroCostoCodigo: null,
  centroCostoNombre: null,
  cantidadAlmacenes: 1,
  activo: true,
  habilitado: true,
  rowVersion: 'AAAAAAAAB9E=',
};

const CEDI_DETALLE: SucursalDetalleDto = {
  id: 1,
  codigo: 'CEDI-CENTRAL',
  nombre: 'CEDI Central',
  tipoSucursal: 'CEDI',
  codigoEstablecimientoSunat: '0001',
  direccion: 'Av. Argentina 2500, Callao, Peru',
  ubigeo: '070101',
  telefono: '01-555-0100',
  centroCostoId: null,
  centroCostoCodigo: null,
  centroCostoNombre: null,
  activo: true,
  habilitado: true,
  fechaCreacion: '2026-11-10T10:00:00Z',
  creadoPorUsuarioId: 1,
  fechaModificacion: null,
  modificadoPorUsuarioId: null,
  rowVersion: 'AAAAAAAAB9E=',
  almacenes: [
    {
      almacenId: 1,
      codigo: 'ALM-CENTRAL',
      nombre: 'Almacén Central',
      tipoAlmacen: 'CENTRAL',
      direccion: 'Av. Argentina 2500, Callao, Peru',
      ubigeo: '070101',
      capacidadTotalM3: 1500,
      activo: true,
      habilitado: true,
      rowVersion: 'AAAAAAAAB9I=',
    },
  ],
};

function crearAuthStub(roles: string[]) {
  return {
    tieneRol: (...permitidos: string[]) => roles.some((r) => permitidos.includes(r)),
    salir: vi.fn(() => of(null)),
  };
}

describe('Sucursales', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function configurar(roles: string[], listaInicial: SucursalListaDto[] = [CEDI_LISTA]) {
    const authStub = crearAuthStub(roles);
    await TestBed.configureTestingModule({
      imports: [Sucursales],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: authStub },
      ],
    }).compileComponents();

    const httpMock = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(Sucursales);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales`);
    expect(req.request.method).toBe('GET');
    req.flush(listaInicial);
    fixture.detectChanges();

    return { fixture, httpMock, authStub, router };
  }

  it('1. Renderiza CEDI-CENTRAL en la tabla', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('CEDI-CENTRAL');
    expect(texto).toContain('CEDI Central');
    expect(texto).toContain('CEDI');
    expect(texto).toContain('070101');
    httpMock.verify();
  });

  it('2. Muestra ALM-CENTRAL asociado en el detalle de CEDI-CENTRAL', async () => {
    const { fixture, httpMock } = await configurar(['ANALISTA_COMPRAS']);
    fixture.componentInstance.verDetalle(CEDI_LISTA);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales/1`);
    expect(req.request.method).toBe('GET');
    req.flush(CEDI_DETALLE);
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('ALM-CENTRAL');
    expect(texto).toContain('Almacén Central');
    expect(texto).toContain('CENTRAL');
    httpMock.verify();
  });

  it('3. Oculta botones de escritura a rol solo lectura (ANALISTA_COMPRAS)', async () => {
    const { fixture, httpMock } = await configurar(['ANALISTA_COMPRAS']);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Ver');
    expect(texto).not.toContain('Nueva sucursal');
    expect(texto).not.toContain('Editar');
    expect(texto).not.toContain('Deshabilitar');
    httpMock.verify();
  });

  it('4. Muestra botones de escritura a GESTOR_MAESTROS', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Nueva sucursal');
    expect(texto).toContain('Editar');
    expect(texto).toContain('Deshabilitar');
    httpMock.verify();
  });

  it('5. Muestra botones de escritura a ACCESO_GENERAL_PRUEBAS', async () => {
    const { fixture, httpMock } = await configurar(['ACCESO_GENERAL_PRUEBAS']);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Nueva sucursal');
    expect(texto).toContain('Editar');
    expect(texto).toContain('Deshabilitar');
    httpMock.verify();
  });

  it('6. Envía RowVersion en actualización (PUT)', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    comp.abrirEditar(CEDI_LISTA);
    const reqGet = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales/1`);
    reqGet.flush(CEDI_DETALLE);
    fixture.detectChanges();

    comp.sucursalForm.patchValue({ nombre: 'CEDI Central Actualizado' });
    comp.guardarSucursal();

    const reqPut = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales/1`);
    expect(reqPut.request.method).toBe('PUT');
    expect(reqPut.request.body).toEqual(
      expect.objectContaining({
        codigo: 'CEDI-CENTRAL',
        nombre: 'CEDI Central Actualizado',
        rowVersion: 'AAAAAAAAB9E=',
      }),
    );
    reqPut.flush({ ...CEDI_DETALLE, nombre: 'CEDI Central Actualizado', rowVersion: 'AAAAAAAAB9Q=' });

    const reqReload = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales`);
    reqReload.flush([{ ...CEDI_LISTA, nombre: 'CEDI Central Actualizado', rowVersion: 'AAAAAAAAB9Q=' }]);
    httpMock.verify();
  });

  it('7. Maneja 409: conflicto de RowVersion recarga detalle y bloquea deshabilitación con almacenes activos', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    // 7a. Conflicto de RowVersion al editar -> recarga el detalle vigente
    comp.abrirEditar(CEDI_LISTA);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales/1`).flush(CEDI_DETALLE);
    fixture.detectChanges();

    comp.guardarSucursal();
    const reqPut = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales/1`);
    reqPut.flush(
      { mensaje: 'La sucursal fue modificada por otro usuario. Recarga la información e inténtalo nuevamente.' },
      { status: 409, statusText: 'Conflict' },
    );

    const detalleRecargado = { ...CEDI_DETALLE, nombre: 'CEDI Editado Otro', rowVersion: 'AAAAAAAACAA=' };
    httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales/1`).flush(detalleRecargado);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales`).flush([{ ...CEDI_LISTA, rowVersion: 'AAAAAAAACAA=' }]);
    fixture.detectChanges();

    expect(comp.errorModal()).toContain('Otro usuario modificó el registro');
    expect(comp.sucursalEditando()?.rowVersion).toBe('AAAAAAAACAA=');
    comp.cerrarModal();

    // 7b. Conflicto 409 por almacenes activos al deshabilitar (RowVersion va por query string)
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    comp.deshabilitar(CEDI_LISTA);

    const reqDel = httpMock.expectOne(
      `${API_CONFIG.baseUrl}/sucursales/1?rowVersion=${encodeURIComponent(CEDI_LISTA.rowVersion)}`,
    );
    expect(reqDel.request.method).toBe('DELETE');
    reqDel.flush(
      { mensaje: 'No se puede deshabilitar la sucursal porque tiene almacenes activos habilitados.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(comp.mensajeAccion()).toBe(
      'No se puede deshabilitar una sucursal con almacenes activos vinculados.',
    );
    httpMock.verify();
  });

  it('8. Maneja lista vacía correctamente', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS'], []);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No se encontraron sucursales registradas');
    httpMock.verify();
  });

  it('9. Deshabilita botones durante el guardado', async () => {
    const { fixture, httpMock } = await configurar(['GESTOR_MAESTROS']);
    const comp = fixture.componentInstance;

    comp.abrirNueva();
    comp.sucursalForm.patchValue({
      codigo: 'TDA-001',
      nombre: 'Tienda Lima',
      tipoSucursal: 'TIENDA',
      direccion: 'Av. Javier Prado 100',
      ubigeo: '150131',
    });
    fixture.detectChanges();

    comp.guardarSucursal();
    fixture.detectChanges();

    expect(comp.guardando()).toBe(true);
    const submitBtn = (fixture.nativeElement as HTMLElement).querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(submitBtn.textContent).toContain('Guardando...');

    const reqPost = httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales`);
    expect(reqPost.request.method).toBe('POST');
    reqPost.flush({ ...CEDI_DETALLE, id: 2, codigo: 'TDA-001', nombre: 'Tienda Lima', tipoSucursal: 'TIENDA' });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/sucursales`).flush([CEDI_LISTA]);
    fixture.detectChanges();

    expect(comp.guardando()).toBe(false);
    httpMock.verify();
  });
});
