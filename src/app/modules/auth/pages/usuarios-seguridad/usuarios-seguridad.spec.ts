import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { API_CONFIG } from '../../../../core/config/api.config';
import { SucursalCatalogo } from '../../../../core/models/compras/catalogos';
import { UsuarioSucursalesAdminDto } from '../../../../core/models/seguridad/usuario-sucursal';
import { AuthService, UsuarioErp } from '../../../../core/services/auth';
import {
  MENSAJE_AUTOASIGNACION,
  MENSAJE_AUTORESET,
  MENSAJE_CONCURRENCIA_RESET,
  MENSAJE_CONCURRENCIA_SUCURSALES,
  MENSAJE_USUARIO_INACTIVO_RESET,
  UsuariosSeguridad,
} from './usuarios-seguridad';

const ADMIN_ACTUAL: UsuarioErp = {
  usuarioId: 10,
  correo: 'admin@tiendasmass.pe',
  nombre: 'Admin',
  apellidos: 'Principal',
  estado: 'ACTIVO',
  roles: ['ADMIN_ERP'],
};

const OPERADOR_TIENDA: UsuarioErp = {
  usuarioId: 1,
  correo: 'usuario@tiendasmass.pe',
  nombre: 'Lucia',
  apellidos: 'Tienda',
  estado: 'ACTIVO',
  roles: ['OPERADOR_TIENDA'],
};

const AUDITOR_GLOBAL: UsuarioErp = {
  usuarioId: 2,
  correo: 'auditor@tiendasmass.pe',
  nombre: 'Carlos',
  apellidos: 'Auditor',
  estado: 'ACTIVO',
  roles: ['AUDITOR'],
};

const CATALOGO_SUCURSALES: SucursalCatalogo[] = [
  { id: 1, codigo: 'CEDI-CENTRAL', nombre: 'CEDI Central', tipoSucursal: 'CEDI', activo: true },
  {
    id: 2,
    codigo: 'TDA-CARQUIN-01',
    nombre: 'Tienda Mass Carquín',
    tipoSucursal: 'TIENDA',
    activo: true,
  },
];

function crearDetalleUsuario(
  overrides: Partial<UsuarioSucursalesAdminDto> = {},
): UsuarioSucursalesAdminDto {
  return {
    usuarioId: 1,
    correo: 'usuario@tiendasmass.pe',
    nombre: 'Lucia',
    apellidos: 'Tienda',
    estado: 'ACTIVO',
    habilitado: true,
    roles: ['OPERADOR_TIENDA'],
    rowVersionUsuario: 'AAAAAAAACCw=',
    asignaciones: [
      {
        id: 11,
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
    ...overrides,
  };
}

describe('Administración de usuarios del ERP', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('impide combinar roles transversales con roles operativos', () => {
    const componente = Object.create(UsuariosSeguridad.prototype) as UsuariosSeguridad;
    componente.nuevo = {
      correo: '',
      contrasena: '',
      nombre: '',
      apellidos: '',
      tipoDocumento: 'DNI',
      numeroDocumento: '',
      roles: ['AUDITOR'],
    };
    expect(componente.rolIncompatible('SOLICITANTE_AREA')).toBe(true);
    expect(componente.rolIncompatible('AUDITOR')).toBe(false);
    componente.nuevo.roles = ['SOLICITANTE_AREA'];
    expect(componente.rolIncompatible('GERENCIA')).toBe(true);
    expect(componente.rolIncompatible('JEFATURA_AREA')).toBe(false);
  });

  it('exige un rol antes de crear una cuenta y muestra el usuario registrado', async () => {
    const crearUsuario = vi.fn(dto =>
      of({
        usuarioId: 2,
        correo: dto.correo,
        nombre: dto.nombre,
        apellidos: dto.apellidos,
        estado: 'ACTIVO',
        roles: dto.roles,
      }),
    );
    await TestBed.configureTestingModule({
      imports: [UsuariosSeguridad],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarios: () => of([]),
            roles: () => of([{ codigo: 'AUDITOR', nombre: 'Auditor' }]),
            crearUsuario,
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(UsuariosSeguridad);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;
    pagina.nuevo = {
      correo: 'auditor@mass.pe',
      contrasena: 'contraseña-segura',
      nombre: 'Ana',
      apellidos: 'Prueba',
      tipoDocumento: 'DNI',
      numeroDocumento: '90000003',
      roles: [],
    };
    pagina.crear();
    expect(crearUsuario).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('.roles-modal')).toBeNull();
    pagina.abrirRolesNuevo();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Roles del nuevo usuario');
    pagina.cambiarRol('AUDITOR', true);
    pagina.crear();
    fixture.detectChanges();
    expect(crearUsuario).toHaveBeenCalledWith(expect.objectContaining({ roles: ['AUDITOR'] }));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('auditor@mass.pe');
    expect((fixture.nativeElement as HTMLElement).querySelector('.roles-modal')).toBeNull();
  });

  it('permite asignar el acceso general a una única cuenta de simulación', async () => {
    const simulacion = {
      usuarioId: 3,
      correo: 'simulacion@mass.pe',
      nombre: 'Usuario',
      apellidos: 'Simulación',
      estado: 'ACTIVO',
      roles: [] as string[],
    };
    const asignarRoles = vi.fn((_id: number, roles: string[]) => of({ ...simulacion, roles }));
    await TestBed.configureTestingModule({
      imports: [UsuariosSeguridad],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarios: () => of([simulacion]),
            roles: () =>
              of([{ codigo: 'ACCESO_GENERAL_PRUEBAS', nombre: 'Acceso general de pruebas' }]),
            asignarRoles,
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(UsuariosSeguridad);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;
    pagina.editar(simulacion);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Roles a seleccionar');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('simulacion@mass.pe');
    expect(pagina.accesoGeneralDisponible(true)).toBe(true);
    pagina.seleccionarAccesoGeneral(true);
    expect(pagina.rolesEdicion()).toEqual(['ACCESO_GENERAL_PRUEBAS']);
    pagina.guardarRoles();
    expect(asignarRoles).toHaveBeenCalledWith(3, ['ACCESO_GENERAL_PRUEBAS']);
    expect(pagina.accesoGeneralDisponible()).toBe(false);
  });

  async function configurarConSucursales(opciones: {
    actual?: UsuarioErp;
    lista?: UsuarioErp[];
    roles?: { codigo: string; nombre: string }[];
  } = {}) {
    const actual = opciones.actual ?? ADMIN_ACTUAL;
    const lista = opciones.lista ?? [actual, OPERADOR_TIENDA, AUDITOR_GLOBAL];
    const roles = opciones.roles ?? [];
    const salir = vi.fn(() => of(null));

    await TestBed.configureTestingModule({
      imports: [UsuariosSeguridad],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuario: () => actual,
            tieneRol: (...permitidos: string[]) =>
              actual.roles.some(rol => permitidos.includes(rol)),
            usuarios: () => of(lista),
            roles: () => of(roles),
            salir,
            cambiarEstadoUsuario: (id: number, activar: boolean) => of({
              ...lista.find(usuario => usuario.usuarioId === id)!,
              estado: activar ? 'ACTIVO' : 'INACTIVO',
            }),
          },
        },
      ],
    }).compileComponents();

    const httpMock = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(UsuariosSeguridad);
    fixture.detectChanges();
    return { fixture, httpMock, router, salir, pagina: fixture.componentInstance };
  }

  it('renderiza botón Asignar sucursales para rol autorizado, muestra indicadores globales y evita N+1', async () => {
    const { fixture, httpMock } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    const botones = Array.from(el.querySelectorAll('.btn-sucursales')) as HTMLButtonElement[];
    expect(botones.length).toBe(3);
    expect(el.textContent).toContain('Alcance global');
    expect(el.textContent).toContain('Consulta global');
    expect(el.textContent).toContain('Administrar');
    httpMock.expectNone(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`);
    httpMock.verify();
  });

  it('confirma la desactivación de otra cuenta y permite reactivarla', async () => {
    const { fixture, pagina, httpMock } = await configurarConSucursales();
    const botones = fixture.nativeElement.querySelectorAll('.btn-estado') as NodeListOf<HTMLButtonElement>;
    expect(botones[0].disabled).toBe(true);
    expect(botones[1].disabled).toBe(false);
    botones[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Se conservarán sus registros');
    pagina.confirmarEstado();
    expect(pagina.usuarios().find(u => u.usuarioId === OPERADOR_TIENDA.usuarioId)?.estado).toBe('INACTIVO');
    pagina.abrirEstado(pagina.usuarios().find(u => u.usuarioId === OPERADOR_TIENDA.usuarioId)!);
    pagina.confirmarEstado();
    expect(pagina.usuarios().find(u => u.usuarioId === OPERADOR_TIENDA.usuarioId)?.estado).toBe('ACTIVO');
    httpMock.verify();
  });

  it('oculta botón Asignar sucursales cuando el usuario no tiene rol autorizado', async () => {
    const sinPermiso: UsuarioErp = { ...AUDITOR_GLOBAL, usuarioId: 99 };
    const { fixture, pagina, httpMock } = await configurarConSucursales({
      actual: sinPermiso,
      lista: [OPERADOR_TIENDA],
    });
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.btn-sucursales')).toBeNull();
    pagina.abrirSucursales(OPERADOR_TIENDA);
    expect(pagina.modalAbierto()).toBeNull();
    expect(pagina.error()).toBe('No tienes permiso para administrar sucursales.');
    httpMock.verify();
  });

  it('bloquea autoasignación en el propio usuario autenticado', async () => {
    const { fixture, pagina, httpMock } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    const botones = Array.from(el.querySelectorAll('.btn-sucursales')) as HTMLButtonElement[];
    expect(botones[0].disabled).toBe(true);
    expect(el.textContent).toContain(MENSAJE_AUTOASIGNACION);

    pagina.abrirSucursales(ADMIN_ACTUAL);
    expect(pagina.modalAbierto()).toBeNull();
    expect(pagina.error()).toBe(MENSAJE_AUTOASIGNACION);
    httpMock.verify();
  });

  it('abre modal, muestra estado de carga y combina catálogo con asignaciones existentes', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    const btnOperador = el.querySelectorAll('.btn-sucursales')[1] as HTMLButtonElement;
    btnOperador.click();
    fixture.detectChanges();

    expect(pagina.modalAbierto()).toBe('sucursales');
    expect(el.querySelector('.sucursales-modal')?.textContent).toContain('Cargando asignaciones…');

    const reqAdmin = httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`);
    const reqCat = httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`);
    reqAdmin.flush(
      crearDetalleUsuario({
        asignaciones: [
          {
            id: 11,
            usuarioId: 1,
            sucursalId: 2,
            sucursalCodigo: 'TDA-CARQUIN-01',
            sucursalNombre: 'Tienda Mass Carquín',
            tipoSucursal: 'TIENDA',
            esPrincipal: true,
            puedeConsultar: true,
            puedeOperar: true,
            fechaInicio: '2026-10-05T00:00:00Z',
            fechaFin: '2026-12-31T00:00:00Z',
            habilitado: false,
            rowVersion: 'BASE64',
          },
        ],
      }),
    );
    reqCat.flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    expect(pagina.filasSucursales().length).toBe(2);
    const filaExistente = pagina.filasSucursales().find(f => f.sucursalId === 2)!;
    expect(filaExistente.asignada).toBe(false);
    expect(filaExistente.fechaInicio).toBe('2026-10-05');
    expect(filaExistente.fechaFin).toBe('2026-12-31');
    expect(filaExistente.puedeOperar).toBe(true);

    // Reactivar conserva fechas y permisos existentes
    pagina.cambiarAsignada(2, true);
    const reactivada = pagina.filasSucursales().find(f => f.sucursalId === 2)!;
    expect(reactivada.habilitado).toBe(true);
    expect(reactivada.fechaInicio).toBe('2026-10-05');
    expect(reactivada.puedeOperar).toBe(true);
    httpMock.verify();
  });

  it('cierra el modal sin aplicar una respuesta de carga tardía', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    pagina.abrirSucursales(OPERADOR_TIENDA);
    const reqAdmin = httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`);
    const reqCat = httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`);

    pagina.cerrarModal();
    expect(pagina.modalAbierto()).toBeNull();
    reqAdmin.flush(crearDetalleUsuario());
    reqCat.flush(CATALOGO_SUCURSALES);

    expect(pagina.usuarioSucursales()).toBeNull();
    expect(pagina.filasSucursales()).toEqual([]);
    httpMock.verify();
  });

  it('muestra estado vacío cuando no hay sucursales activas en el catálogo', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    const btnAuditor = el.querySelectorAll('.btn-sucursales')[2] as HTMLButtonElement;
    btnAuditor.click();
    fixture.detectChanges();

    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/2/sucursales`)
      .flush(
        crearDetalleUsuario({
          usuarioId: 2,
          roles: ['AUDITOR'],
          asignaciones: [
            {
              id: 12,
              usuarioId: 2,
              sucursalId: 88,
              sucursalCodigo: 'TDA-CERRADA',
              sucursalNombre: 'Tienda cerrada',
              tipoSucursal: 'TIENDA',
              esPrincipal: false,
              puedeConsultar: true,
              puedeOperar: false,
              fechaInicio: '2026-01-01T00:00:00Z',
              fechaFin: null,
              habilitado: false,
              rowVersion: 'BASE64',
            },
          ],
        }),
      );
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush([]);
    fixture.detectChanges();

    const modalTexto = el.querySelector('.sucursales-modal')?.textContent ?? '';
    expect(modalTexto).toContain(
      'No hay sucursales activas disponibles.',
    );
    expect(modalTexto).toContain('Cuenta con alcance global por rol');
    expect(modalTexto).toContain('No disponible en el catálogo activo');
    expect(pagina.filasSucursales()).toHaveLength(1);
    expect(pagina.filasSucursales()[0].asignada).toBe(false);
    httpMock.verify();
  });

  it('aplica reglas de única principal, PuedeOperar implica PuedeConsultar y quitar consulta limpia operación y principal', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario());
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    // Regla 1 y 2: Marcar CEDI (1) como principal desmarca sucursal 2 y marca PuedeConsultar
    pagina.cambiarAsignada(1, true);
    pagina.cambiarPuedeConsultar(1, false);
    pagina.cambiarPrincipal(1, true);

    let fila1 = pagina.filasSucursales().find(f => f.sucursalId === 1)!;
    let fila2 = pagina.filasSucursales().find(f => f.sucursalId === 2)!;
    expect(fila1.esPrincipal).toBe(true);
    expect(fila1.puedeConsultar).toBe(true);
    expect(fila2.esPrincipal).toBe(false);

    // Regla 4: Desmarcar PuedeConsultar desmarca PuedeOperar y Principal
    pagina.cambiarPuedeOperar(1, true);
    expect(pagina.filasSucursales().find(f => f.sucursalId === 1)!.puedeOperar).toBe(true);
    pagina.cambiarPuedeConsultar(1, false);
    fila1 = pagina.filasSucursales().find(f => f.sucursalId === 1)!;
    expect(fila1.puedeConsultar).toBe(false);
    expect(fila1.puedeOperar).toBe(false);
    expect(fila1.esPrincipal).toBe(false);

    // Regla 3: Marcar PuedeOperar vuelve a marcar PuedeConsultar
    pagina.cambiarPuedeOperar(1, true);
    fila1 = pagina.filasSucursales().find(f => f.sucursalId === 1)!;
    expect(fila1.puedeOperar).toBe(true);
    expect(fila1.puedeConsultar).toBe(true);
    httpMock.verify();
  });

  it('valida fechas y bloquea el PUT si fechaFin es anterior a fechaInicio', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario());
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    pagina.cambiarFechaInicio(2, '2026-11-20');
    pagina.cambiarFechaFin(2, '2026-11-10');
    fixture.detectChanges();

    expect(pagina.tieneErroresFecha()).toBe(true);
    pagina.guardarSucursales();

    httpMock.expectNone(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`);
    expect(pagina.errorSucursalesModal()).toContain('fecha de fin');
    httpMock.verify();
  });

  it('construye payload PUT con rowVersionUsuario y sin campos de salida, actualiza estado y evita doble envío', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario({ asignaciones: [] }));
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    pagina.cambiarAsignada(2, true);
    pagina.cambiarPrincipal(2, true);
    pagina.cambiarPuedeOperar(2, true);
    pagina.cambiarFechaInicio(2, '2026-11-18');
    fixture.detectChanges();

    pagina.guardarSucursales();
    pagina.guardarSucursales(); // segundo intento bloqueado mientras guarda
    fixture.detectChanges();

    const btnGuardar = el.querySelector('.btn-guardar-sucursales') as HTMLButtonElement;
    expect(btnGuardar.disabled).toBe(true);
    expect(btnGuardar.textContent).toContain('Guardando asignaciones…');
    const controles = Array.from(
      el.querySelectorAll('.sucursales-modal input'),
    ) as HTMLInputElement[];
    expect(controles.length).toBeGreaterThan(0);
    expect(controles.every(control => control.disabled)).toBe(true);

    const reqPut = httpMock.expectOne(
      r => r.method === 'PUT' && r.url === `${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`,
    );
    expect(reqPut.request.body).toEqual({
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
    });
    const item = reqPut.request.body.asignaciones[0];
    for (const prohibido of [
      'id',
      'usuarioId',
      'sucursalCodigo',
      'sucursalNombre',
      'tipoSucursal',
      'rowVersion',
      'actorId',
    ]) {
      expect(prohibido in item).toBe(false);
    }
    expect('actorId' in reqPut.request.body).toBe(false);

    reqPut.flush(crearDetalleUsuario({ rowVersionUsuario: 'AAAAAAAACC0=' }));
    fixture.detectChanges();

    expect(pagina.modalAbierto()).toBeNull();
    expect(pagina.mensaje()).toBe('Sucursales asignadas correctamente.');
    expect(pagina.indicadorTerritorial(OPERADOR_TIENDA)).toBe('1 sucursal');
    expect(pagina.usuarioSucursales()?.rowVersionUsuario).toBe('AAAAAAAACC0=');
    httpMock.verify();
  });

  it('maneja 409 de concurrencia, 403 de autoasignación y 401 limpiando sesión', async () => {
    const { fixture, httpMock, pagina, router, salir } = await configurarConSucursales();
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario());
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    // 409 concurrencia
    pagina.guardarSucursales();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(
        { mensaje: 'Conflicto con la sucursal principal.' },
        { status: 409, statusText: 'Conflict' },
      );
    fixture.detectChanges();
    expect(pagina.errorSucursalesModal()).toBe(MENSAJE_CONCURRENCIA_SUCURSALES);
    expect(pagina.necesitaRecargarSucursales()).toBe(true);

    // 403 autoasignación
    pagina.guardarSucursales();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(
        { mensaje: 'No puedes modificar tus propias asignaciones de sucursal.' },
        { status: 403, statusText: 'Forbidden' },
      );
    expect(pagina.errorSucursalesModal()).toBe(MENSAJE_AUTOASIGNACION);

    // 401 sesión expirada
    pagina.guardarSucursales();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(salir).toHaveBeenCalledTimes(1);
    expect(navSpy).toHaveBeenCalledWith(['/']);
    expect(pagina.modalAbierto()).toBeNull();
    httpMock.verify();
  });

  it('muestra errores seguros para 400, 403, 404, 422 y 500', async () => {
    const { httpMock, pagina } = await configurarConSucursales();
    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario({ asignaciones: [] }));
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);

    const guardarConError = (status: number, mensaje: string) => {
      pagina.guardarSucursales();
      httpMock
        .expectOne(
          req =>
            req.method === 'PUT' &&
            req.url === `${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`,
        )
        .flush({ mensaje }, { status, statusText: 'Error' });
    };

    guardarConError(400, 'RowVersion inválida.');
    expect(pagina.errorSucursalesModal()).toBe('RowVersion inválida.');

    guardarConError(403, 'Forbidden');
    expect(pagina.errorSucursalesModal()).toBe('No tienes permiso para administrar sucursales.');

    guardarConError(404, 'No encontrado');
    expect(pagina.errorSucursalesModal()).toBe('El usuario o la sucursal seleccionada no existe.');

    guardarConError(422, 'La fecha de inicio no es válida.');
    expect(pagina.errorSucursalesModal()).toBe('La fecha de inicio no es válida.');

    guardarConError(500, 'System.Data.SqlClient: SELECT secret FROM usuarios');
    expect(pagina.errorSucursalesModal()).toBe(
      'Ocurrió un error en el servidor. Intente nuevamente en unos minutos.',
    );
    httpMock.verify();
  });

  it('distingue error 403 al consultar y no muestra estado de catálogo vacío', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario());
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`)
      .flush({ mensaje: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    const modalTexto = el.querySelector('.sucursales-modal')?.textContent ?? '';
    expect(pagina.errorSucursalesModal()).toBe('No tienes permiso para administrar sucursales.');
    expect(modalTexto).toContain('No tienes permiso para administrar sucursales.');
    expect(modalTexto).not.toContain('No hay sucursales activas disponibles.');
    expect(el.querySelector('.estado-vacio')).toBeNull();
    httpMock.verify();
  });

  it('distingue error 401 al consultar mostrando La sesión expiró', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario());
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`)
      .flush({ mensaje: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    const modalTexto = el.querySelector('.sucursales-modal')?.textContent ?? '';
    expect(pagina.errorSucursalesModal()).toBe('La sesión expiró.');
    expect(modalTexto).toContain('La sesión expiró.');
    expect(modalTexto).not.toContain('No hay sucursales activas disponibles.');
    expect(el.querySelector('.estado-vacio')).toBeNull();
    httpMock.verify();
  });

  it('distingue error 500 al consultar mostrando No fue posible consultar las sucursales', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario());
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`)
      .flush({ mensaje: 'Internal Error' }, { status: 500, statusText: 'Internal Server Error' });
    fixture.detectChanges();

    const modalTexto = el.querySelector('.sucursales-modal')?.textContent ?? '';
    expect(pagina.errorSucursalesModal()).toBe('No fue posible consultar las sucursales.');
    expect(modalTexto).toContain('No fue posible consultar las sucursales.');
    expect(modalTexto).not.toContain('No hay sucursales activas disponibles.');
    expect(el.querySelector('.estado-vacio')).toBeNull();
    httpMock.verify();
  });

  it('muestra el campo de búsqueda y la lista completa inicialmente sin botón limpiar', async () => {
    const { fixture, httpMock } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    const input = el.querySelector('#busqueda-usuarios') as HTMLInputElement | null;
    expect(input).not.toBeNull();
    expect(el.querySelector('.btn-limpiar-busqueda')).toBeNull();
    expect(el.querySelector('.panel-cabecera p')?.textContent?.trim()).toBe('3 cuentas registradas');
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
    httpMock.verify();
  });

  it('filtra usuarios por nombre y apellidos sin distinguir tildes, mayúsculas ni orden multipalabra', async () => {
    const { fixture, httpMock } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('#busqueda-usuarios') as HTMLInputElement;

    const escribir = (valor: string) => {
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };

    escribir('lucía');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('Lucia Tienda');
    expect(el.querySelector('.panel-cabecera p')?.textContent?.trim()).toBe('Mostrando 1 de 3 cuentas');

    escribir('  tienda   LUCIA  ');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('usuario@tiendasmass.pe');
    httpMock.verify();
  });

  it('filtra usuarios por correo, código o nombre de rol, estado y alcance territorial', async () => {
    const inactivo: UsuarioErp = {
      usuarioId: 4,
      correo: 'inactivo@tiendasmass.pe',
      nombre: 'Mario',
      apellidos: 'Cesado',
      estado: 'INACTIVO',
      roles: ['VENDEDOR_CAJERO'],
    };
    const { fixture, httpMock } = await configurarConSucursales({
      lista: [ADMIN_ACTUAL, OPERADOR_TIENDA, AUDITOR_GLOBAL, inactivo],
      roles: [
        { codigo: 'OPERADOR_TIENDA', nombre: 'Operador de tienda' },
        { codigo: 'VENDEDOR_CAJERO', nombre: 'Vendedor / Cajero' },
      ],
    });
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('#busqueda-usuarios') as HTMLInputElement;

    const escribir = (valor: string) => {
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };

    escribir('auditor@tiendasmass.pe');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('Carlos Auditor');

    escribir('OPERADOR_TIENDA');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('Lucia Tienda');

    escribir('Operador de tienda');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('Lucia Tienda');

    escribir('INACTIVO');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('Mario Cesado');

    escribir('Consulta global');
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody')?.textContent).toContain('Carlos Auditor');
    httpMock.verify();
  });

  it('muestra mensaje sin resultados y permite restablecer desde el botón Limpiar búsqueda', async () => {
    const { fixture, httpMock } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('#busqueda-usuarios') as HTMLInputElement;

    input.value = 'usuario-inexistente-xyz';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(el.querySelector('.panel-cabecera p')?.textContent?.trim()).toBe('Mostrando 0 de 3 cuentas');
    expect(el.querySelector('tbody')?.textContent).toContain(
      'No se encontraron usuarios para "usuario-inexistente-xyz".',
    );
    expect(el.querySelector('tbody')?.textContent).not.toContain('No hay usuarios registrados.');

    const btnLimpiarFiltro = el.querySelector('.btn-limpiar-filtro') as HTMLButtonElement;
    btnLimpiarFiltro.click();
    fixture.detectChanges();

    expect(input.value).toBe('');
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
    expect(el.querySelector('.panel-cabecera p')?.textContent?.trim()).toBe('3 cuentas registradas');
    httpMock.verify();
  });

  it('limpia con botón × o Escape y conserva las acciones sobre el usuario filtrado', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('#busqueda-usuarios') as HTMLInputElement;

    input.value = 'Lucia';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const btnLimpiar = el.querySelector('.btn-limpiar-busqueda') as HTMLButtonElement | null;
    expect(btnLimpiar).not.toBeNull();

    // Las acciones operan sobre el usuario filtrado correcto
    const btnEditar = el.querySelector('tbody tr .fila-acciones button') as HTMLButtonElement;
    btnEditar.click();
    fixture.detectChanges();
    expect(pagina.modalAbierto()).toBe('editar');
    expect(pagina.editando()?.usuarioId).toBe(OPERADOR_TIENDA.usuarioId);
    pagina.cerrarModal();
    fixture.detectChanges();

    const btnSucursales = el.querySelector('tbody tr .btn-sucursales') as HTMLButtonElement;
    btnSucursales.click();
    fixture.detectChanges();
    expect(pagina.modalAbierto()).toBe('sucursales');
    expect(pagina.usuarioSeleccionadoSucursales()?.usuarioId).toBe(OPERADOR_TIENDA.usuarioId);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`).flush(crearDetalleUsuario());
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    pagina.cerrarModal();
    fixture.detectChanges();

    // Limpiar con botón ×
    (el.querySelector('.btn-limpiar-busqueda') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(3);

    // Filtrar nuevamente y limpiar con Escape
    input.value = 'Carlos';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(3);
    expect(el.querySelector('.btn-limpiar-busqueda')).toBeNull();
    httpMock.verify();
  });

  // =========================================================================
  // Restablecer contraseña por administrador (ADMIN_ERP) — Casos 1 al 15
  // =========================================================================

  const CAJERO_ACTIVO: UsuarioErp = {
    usuarioId: 20,
    usuarioName: 'cajero.uno',
    correo: 'cajero@tiendasmass.pe',
    nombre: 'Cajero',
    apellidos: 'Uno',
    estado: 'ACTIVO',
    habilitado: true,
    roles: ['CAJERO_TESORERIA'],
    rowVersion: 'AQAAAAAAAAE=',
  };

  const USUARIO_INACTIVO: UsuarioErp = {
    usuarioId: 21,
    usuarioName: 'inactivo.user',
    correo: 'inactivo@tiendasmass.pe',
    nombre: 'Inactivo',
    apellidos: 'Cuenta',
    estado: 'INACTIVO',
    habilitado: false,
    roles: ['OPERADOR_TIENDA'],
    rowVersion: 'AQAAAAAAAAI=',
  };

  async function configurarRestablecimientoReal(opciones: {
    actual?: UsuarioErp;
    lista?: UsuarioErp[];
  } = {}) {
    sessionStorage.clear();
    localStorage.clear();
    sessionStorage.setItem('erp_sesion', 'token-admin-erp');
    TestBed.resetTestingModule();

    const actual = opciones.actual ?? ADMIN_ACTUAL;
    const lista = opciones.lista ?? [actual, CAJERO_ACTIVO, USUARIO_INACTIVO];

    await TestBed.configureTestingModule({
      imports: [UsuariosSeguridad],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.usuario.set(actual);

    const httpMock = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(UsuariosSeguridad);
    fixture.detectChanges();

    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios`).flush(lista);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/roles`).flush([]);
    fixture.detectChanges();

    return { fixture, auth, httpMock, router, pagina: fixture.componentInstance };
  }

  it('1-4. ADMIN_ERP visualiza Restablecer contraseña; sin ADMIN_ERP se oculta; deshabilita propia cuenta e inactivos', async () => {
    // 1, 3 y 4 con ADMIN_ERP
    const { fixture, httpMock } = await configurarRestablecimientoReal();
    const el = fixture.nativeElement as HTMLElement;
    const botones = Array.from(el.querySelectorAll('.btn-restablecer')) as HTMLButtonElement[];

    expect(botones.length).toBe(3);
    expect(botones[0].disabled).toBe(true); // propia cuenta ADMIN_ACTUAL
    expect(botones[0].title).toBe(MENSAJE_AUTORESET);
    expect(botones[1].disabled).toBe(false); // CAJERO_ACTIVO
    expect(botones[2].disabled).toBe(true); // USUARIO_INACTIVO
    expect(botones[2].title).toBe(MENSAJE_USUARIO_INACTIVO_RESET);
    httpMock.verify();

    // 2 sin ADMIN_ERP (ej. ACCESO_GENERAL_PRUEBAS)
    const sinAdmin = await configurarRestablecimientoReal({
      actual: { ...ADMIN_ACTUAL, roles: ['ACCESO_GENERAL_PRUEBAS'] },
    });
    expect(
      (sinAdmin.fixture.nativeElement as HTMLElement).querySelectorAll('.btn-restablecer').length,
    ).toBe(0);
    sinAdmin.httpMock.verify();
  });

  it('5-9. Modal muestra nombre/correo, checkboxes activos por defecto, valida política 12-64 y coincidencia exacta', async () => {
    const { fixture, httpMock, pagina } = await configurarRestablecimientoReal();
    const el = fixture.nativeElement as HTMLElement;

    const btnCajero = (el.querySelectorAll('.btn-restablecer') as NodeListOf<HTMLButtonElement>)[1];
    btnCajero.click();
    fixture.detectChanges();

    const modal = el.querySelector('.restablecer-modal') as HTMLElement;
    expect(modal).not.toBeNull();
    expect(modal.textContent).toContain('Restablecer contraseña');
    expect(modal.textContent).toContain('Cajero Uno');
    expect(modal.textContent).toContain('cajero@tiendasmass.pe');
    expect(pagina.debeCambiarContrasenaReset()).toBe(true);
    expect(pagina.cerrarSesionesReset()).toBe(true);
    expect(pagina.puedeEnviarRestablecer()).toBe(false);

    // Contraseña corta (< 12)
    pagina.nuevaContrasenaReset.set('Corta#123');
    pagina.confirmarContrasenaReset.set('Corta#123');
    fixture.detectChanges();
    expect(pagina.evaluacionPoliticaReset().esValida).toBe(false);
    expect(pagina.puedeEnviarRestablecer()).toBe(false);

    // Contraseña contiene parte local del correo ("cajero")
    pagina.nuevaContrasenaReset.set('Clave#cajero2026');
    pagina.confirmarContrasenaReset.set('Clave#cajero2026');
    fixture.detectChanges();
    expect(pagina.evaluacionPoliticaReset().esValida).toBe(false);
    expect(pagina.puedeEnviarRestablecer()).toBe(false);

    // Contraseñas distintas
    pagina.nuevaContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarContrasenaReset.set('OtraClaveDistinta#2026');
    fixture.detectChanges();
    expect(pagina.evaluacionPoliticaReset().esValida).toBe(true);
    expect(pagina.errorConfirmacionReset()).toContain('no coinciden');
    expect(pagina.puedeEnviarRestablecer()).toBe(false);

    // Contraseña válida y coincidente
    pagina.confirmarContrasenaReset.set('TemporalReset#2026');
    fixture.detectChanges();
    expect(pagina.puedeEnviarRestablecer()).toBe(true);
    httpMock.verify();
  });

  it('10-12 y 14-15. Envía contrato exacto + rowVersionUsuario, evita doble envío, actualiza fila, limpia modal y no persiste contraseñas', async () => {
    const { fixture, httpMock, pagina } = await configurarRestablecimientoReal();
    pagina.abrirRestablecerContrasena(CAJERO_ACTIVO);
    pagina.nuevaContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarContrasenaReset.set('TemporalReset#2026');
    pagina.motivoReset.set('Soporte sucursal');
    fixture.detectChanges();

    pagina.confirmarRestablecerContrasena();
    pagina.confirmarRestablecerContrasena(); // doble envío bloqueado

    const req = httpMock.expectOne(
      `${API_CONFIG.baseUrl}/seguridad/usuarios/20/restablecer-contrasena`,
    );
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      nuevaContrasena: 'TemporalReset#2026',
      confirmarContrasena: 'TemporalReset#2026',
      debeCambiarContrasena: true,
      cerrarSesiones: true,
      motivo: 'Soporte sucursal',
      rowVersionUsuario: 'AQAAAAAAAAE=',
    });

    req.flush({
      usuarioId: 20,
      usuarioName: 'cajero.uno',
      correo: 'cajero@tiendasmass.pe',
      debeCambiarPassword: true,
      requiereCambioContrasena: true,
      passwordActualizadaEnUtc: '2026-12-02T06:10:00Z',
      fechaModificacionUtc: '2026-12-02T06:10:00Z',
      modificadoPorUsuarioId: 10,
      cerrarSesionesSolicitado: true,
      sesionesRevocadas: 1,
      rowVersionUsuario: 'AAAAAAAAAAM=',
      mensaje: 'Contraseña restablecida correctamente y sesiones previas revocadas.',
    });
    fixture.detectChanges();

    expect(pagina.modalAbierto()).toBeNull();
    expect(pagina.nuevaContrasenaReset()).toBe('');
    expect(pagina.confirmarContrasenaReset()).toBe('');
    expect(pagina.motivoReset()).toBe('');
    expect(pagina.mensaje()).toBe(
      'Contraseña restablecida correctamente y sesiones previas revocadas.',
    );

    const actualizado = pagina.usuarios().find(u => u.usuarioId === 20);
    expect(actualizado?.requiereCambioContrasena).toBe(true);
    expect(actualizado?.rowVersion).toBe('AAAAAAAAAAM=');

    expect(sessionStorage.getItem('erp_sesion')).toBe('token-admin-erp');
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain(
      'TemporalReset#2026',
    );
    httpMock.verify();
  });

  it('13. Maneja errores 400, 403, 404, 409 (RowVersion e inactivo) y 401 sin reenviar contraseñas', async () => {
    const { fixture, httpMock, pagina, router, auth } = await configurarRestablecimientoReal();

    // 400
    pagina.abrirRestablecerContrasena(CAJERO_ACTIVO);
    pagina.nuevaContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarRestablecerContrasena();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/20/restablecer-contrasena`)
      .flush({ mensaje: 'La contraseña coincide con una anterior.' }, { status: 400, statusText: 'Bad Request' });
    expect(pagina.errorRestablecerModal()).toBe('La contraseña coincide con una anterior.');

    // 403
    pagina.confirmarRestablecerContrasena();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/20/restablecer-contrasena`)
      .flush({ mensaje: 'Solo ADMIN_ERP autorizado.' }, { status: 403, statusText: 'Forbidden' });
    expect(pagina.errorRestablecerModal()).toBe('Solo ADMIN_ERP autorizado.');

    // 409 RowVersion: limpia contraseñas, recarga lista con nuevo rowVersion y nunca reenvía
    pagina.confirmarRestablecerContrasena();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/20/restablecer-contrasena`)
      .flush({ mensaje: 'Concurrencia RowVersion.' }, { status: 409, statusText: 'Conflict' });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios`).flush([
      ADMIN_ACTUAL,
      { ...CAJERO_ACTIVO, rowVersion: 'NUEVO_RV==' },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/roles`).flush([]);
    expect(pagina.errorRestablecerModal()).toBe(MENSAJE_CONCURRENCIA_RESET);
    expect(pagina.nuevaContrasenaReset()).toBe('');
    expect(pagina.confirmarContrasenaReset()).toBe('');
    expect(pagina.usuarioRestablecer()?.rowVersion).toBe('NUEVO_RV==');

    // 409 Usuario inactivo: limpia contraseñas y bloquea envío
    pagina.nuevaContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarRestablecerContrasena();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/20/restablecer-contrasena`)
      .flush({ mensaje: 'Usuario inactivo o deshabilitado.' }, { status: 409, statusText: 'Conflict' });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios`).flush([
      ADMIN_ACTUAL,
      { ...CAJERO_ACTIVO, estado: 'INACTIVO', habilitado: false },
    ]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/roles`).flush([]);
    expect(pagina.nuevaContrasenaReset()).toBe('');
    expect(pagina.puedeEnviarRestablecer()).toBe(false);

    // 404 con otro usuario activo: cierra modal y recarga
    const otroActivo: UsuarioErp = { ...CAJERO_ACTIVO, usuarioId: 30, estado: 'ACTIVO', habilitado: true };
    pagina.usuarios.set([ADMIN_ACTUAL, otroActivo]);
    pagina.cerrarModal();
    pagina.abrirRestablecerContrasena(otroActivo);
    pagina.nuevaContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarRestablecerContrasena();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/30/restablecer-contrasena`)
      .flush({ mensaje: 'No existe' }, { status: 404, statusText: 'Not Found' });
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios`).flush([ADMIN_ACTUAL]);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/roles`).flush([]);
    expect(pagina.modalAbierto()).toBeNull();
    expect(pagina.error()).toContain('ya no existe');

    // 401: cierra sesión local y redirige al login
    pagina.usuarios.set([ADMIN_ACTUAL, otroActivo]);
    pagina.abrirRestablecerContrasena(otroActivo);
    pagina.nuevaContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarContrasenaReset.set('TemporalReset#2026');
    pagina.confirmarRestablecerContrasena();
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/30/restablecer-contrasena`)
      .flush({ mensaje: 'Expirada' }, { status: 401, statusText: 'Unauthorized' });
    expect(pagina.modalAbierto()).toBeNull();
    expect(pagina.nuevaContrasenaReset()).toBe('');
    expect(auth.token()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
    fixture.detectChanges();
    httpMock.verify();
  });

  it('detecta asignaciones vencidas en el modal, limpia fechaFin vencida al reactivar y envía fechaFin al cierre del día (T23:59:59Z)', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();
    const el = fixture.nativeElement as HTMLElement;

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock.expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`).flush(
      crearDetalleUsuario({
        asignaciones: [
          {
            id: 11,
            usuarioId: 1,
            sucursalId: 1,
            sucursalCodigo: 'CEDI-CENTRAL',
            sucursalNombre: 'CEDI Central',
            tipoSucursal: 'CEDI',
            esPrincipal: true,
            puedeConsultar: true,
            puedeOperar: true,
            fechaInicio: '2026-11-18T00:00:00Z',
            fechaFin: '2026-11-23T00:00:00Z',
            habilitado: true,
            rowVersion: 'BASE64',
          },
          {
            id: 12,
            usuarioId: 1,
            sucursalId: 2,
            sucursalCodigo: 'TDA-CARQUIN-01',
            sucursalNombre: 'Tienda Mass Carquín',
            tipoSucursal: 'TIENDA',
            esPrincipal: false,
            puedeConsultar: true,
            puedeOperar: false,
            fechaInicio: '2026-11-18T00:00:00Z',
            fechaFin: '2026-11-20T00:00:00Z',
            habilitado: false,
            rowVersion: 'BASE64',
          },
        ],
      }),
    );
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    const filaCedi = pagina.filasSucursales().find(f => f.sucursalId === 1)!;
    expect(pagina.estaVencida(filaCedi)).toBe(true);
    expect(pagina.estadoFilaTexto(filaCedi)).toBe('Vencida');
    expect(pagina.sucursalesAsignadasCount()).toBe(0);
    expect(pagina.indicadorTerritorial(OPERADOR_TIENDA)).toBe('Sin asignaciones');
    expect(el.querySelector('.aviso-vigencia')?.textContent).toContain('Vigencia fuera de fecha actual');

    // Reactivar fila 2 cuya fechaFin estaba vencida limpia fechaFin automáticamente
    pagina.cambiarAsignada(2, true);
    const filaTienda = pagina.filasSucursales().find(f => f.sucursalId === 2)!;
    expect(filaTienda.fechaFin).toBe('');

    // Fijar fechaFin vigente para CEDI y guardar -> envía T23:59:59Z
    pagina.cambiarFechaFin(1, '2026-12-31');
    fixture.detectChanges();
    expect(pagina.estaVencida(pagina.filasSucursales().find(f => f.sucursalId === 1)!)).toBe(false);

    pagina.guardarSucursales();
    const reqPut = httpMock.expectOne(
      r => r.method === 'PUT' && r.url === `${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`,
    );
    const itemCedi = reqPut.request.body.asignaciones.find(
      (a: { sucursalId: number }) => a.sucursalId === 1,
    );
    expect(itemCedi.fechaFin).toBe('2026-12-31T23:59:59Z');
    reqPut.flush(crearDetalleUsuario());
    httpMock.verify();
  });

  it('al marcar Asignada en una sucursal nueva habilita operar y principal por defecto en roles operativos', async () => {
    const { fixture, httpMock, pagina } = await configurarConSucursales();

    pagina.abrirSucursales(OPERADOR_TIENDA);
    httpMock
      .expectOne(`${API_CONFIG.baseUrl}/seguridad/usuarios/1/sucursales`)
      .flush(crearDetalleUsuario({ asignaciones: [] }));
    httpMock.expectOne(`${API_CONFIG.baseUrl}/catalogos/sucursales`).flush(CATALOGO_SUCURSALES);
    fixture.detectChanges();

    pagina.cambiarAsignada(1, true);
    const filaCedi = pagina.filasSucursales().find(f => f.sucursalId === 1)!;
    expect(filaCedi.asignada).toBe(true);
    expect(filaCedi.puedeConsultar).toBe(true);
    expect(filaCedi.puedeOperar).toBe(true);
    expect(filaCedi.esPrincipal).toBe(true);

    // Al marcar una segunda sucursal nueva mantiene la primera como principal
    pagina.cambiarAsignada(2, true);
    const filaTienda = pagina.filasSucursales().find(f => f.sucursalId === 2)!;
    expect(filaTienda.puedeOperar).toBe(true);
    expect(filaTienda.esPrincipal).toBe(false);
    httpMock.verify();
  });
});
