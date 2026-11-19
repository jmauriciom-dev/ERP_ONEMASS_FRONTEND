import { HttpErrorResponse } from '@angular/common/http';
import { computed, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProductoCatalogo } from '../../../../core/models/compras/catalogos';
import {
  CrearSolicitudPedidoDto,
  SolicitudPedido as SolicitudPedidoModelo,
} from '../../../../core/models/compras/solicitud-pedido';
import { SucursalAutorizadaDto } from '../../../../core/models/seguridad/sucursal-contexto';
import { AuthService } from '../../../../core/services/auth';
import { CatalogosService } from '../../../../core/services/compras/catalogos.service';
import { CatalogoServicioService } from '../../../../core/services/compras/catalogo-servicio.service';
import { SolicitudPedidoService } from '../../../../core/services/compras/solicitud-pedido.service';
import { SolicitudPedido } from './solicitud-pedido';

const PRODUCTOS: ProductoCatalogo[] = [
  { id: 25, sku: 'PROD-025', nombre: 'Producto de prueba', tipoCatalogo: 'MATERIAL', unidad: 'UND', pesoKg: 1 },
  { id: 26, sku: 'ACT-026', nombre: 'Activo de prueba', tipoCatalogo: 'ACTIVO', unidad: 'UND', pesoKg: 3 },
];

const SUCURSAL_OPERATIVA: SucursalAutorizadaDto = {
  sucursalId: 1,
  codigo: 'CEDI-CENTRAL',
  nombre: 'CEDI Central OneMASS',
  tipoSucursal: 'CEDI',
  esPrincipal: true,
  puedeConsultar: true,
  puedeOperar: true,
};

function respuestaSolicitud(overrides: Partial<SolicitudPedidoModelo> = {}): SolicitudPedidoModelo {
  return {
    id: 1,
    numero: 'SP-2026-0001',
    sucursalId: SUCURSAL_OPERATIVA.sucursalId,
    sucursalCodigo: SUCURSAL_OPERATIVA.codigo,
    sucursalNombre: SUCURSAL_OPERATIVA.nombre,
    tipoSucursal: SUCURSAL_OPERATIVA.tipoSucursal,
    areaSolicitante: 'Mantenimiento',
    centroCostoId: null,
    tipo: 'MATERIAL',
    fechaSolicitud: '2026-11-19',
    observacion: null,
    estado: 'PENDIENTE_AUTORIZACION',
    fechaDecision: null,
    motivoRechazo: null,
    detalles: [],
    creadoPorUsuarioId: 42,
    ...overrides,
  };
}

describe('Formulario de solicitud de pedido', () => {
  let fixture: ComponentFixture<SolicitudPedido>;
  let pagina: SolicitudPedido;
  let idSucursalActiva: WritableSignal<number | null>;
  let sucursales: WritableSignal<SucursalAutorizadaDto[]>;
  let roles: string[];
  let crear: ReturnType<typeof vi.fn>;
  let corregir: ReturnType<typeof vi.fn>;
  let salir: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    roles = ['SOLICITANTE_AREA'];
    idSucursalActiva = signal<number | null>(SUCURSAL_OPERATIVA.sucursalId);
    sucursales = signal<SucursalAutorizadaDto[]>([SUCURSAL_OPERATIVA]);
    crear = vi.fn((_dto: CrearSolicitudPedidoDto) => of(respuestaSolicitud()));
    corregir = vi.fn((_id: number, _dto: object) => of(respuestaSolicitud()));
    salir = vi.fn(() => of(null));

    await TestBed.configureTestingModule({
      imports: [SolicitudPedido],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } },
        },
        { provide: CatalogosService, useValue: { productos: () => of(PRODUCTOS) } },
        { provide: CatalogoServicioService, useValue: { listar: () => of([]) } },
        {
          provide: SolicitudPedidoService,
          useValue: {
            crear,
            corregir,
            obtener: () => of(respuestaSolicitud({ estado: 'RECHAZADA' })),
          },
        },
        {
          provide: AuthService,
          useValue: {
            sucursalActivaId: idSucursalActiva,
            sucursales,
            sucursalActiva: computed(
              () => sucursales().find(sucursal => sucursal.sucursalId === idSucursalActiva()) ?? null,
            ),
            tieneRol: (...permitidos: string[]) => permitidos.some(rol => roles.includes(rol)),
            usuario: () => ({ usuarioId: 42 }),
            salir,
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SolicitudPedido);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
  });

  function prepararFormulario(): void {
    pagina.cambiarArea('Mantenimiento');
    pagina.lineas.set([
      {
        clave: 'P25',
        productoId: 25,
        sku: 'PROD-025',
        descripcion: 'Producto de prueba',
        unidad: 'UND',
        cantidad: 1,
      },
    ]);
  }

  it('separa materiales y activos e impide agregar un producto del tipo equivocado', () => {
    expect(pagina.itemsCatalogo().map(item => item.valor)).toEqual(['25']);
    pagina.cambiarTipo('ACTIVO');
    expect(pagina.itemsCatalogo().map(item => item.valor)).toEqual(['26']);

    pagina.cambiarItem('25');
    pagina.cambiarCantidad(1);
    pagina.agregar();
    expect(pagina.lineas()).toEqual([]);

    pagina.cambiarItem('26');
    pagina.agregar();
    expect(pagina.lineas().map(linea => linea.productoId)).toEqual([26]);
  });

  it('crea con la sucursal operativa de AuthService y no envía datos territoriales de salida', () => {
    prepararFormulario();
    expect(pagina.puedeEnviar()).toBe(true);

    pagina.enviar();

    expect(crear).toHaveBeenCalledWith({
      sucursalId: SUCURSAL_OPERATIVA.sucursalId,
      areaSolicitante: 'Mantenimiento',
      tipo: 'MATERIAL',
      observacion: undefined,
      detalles: [{ productoId: 25, cantidad: 1 }],
    });
    const body = crear.mock.calls[0][0];
    for (const prohibido of [
      'usuarioId',
      'actorId',
      'puedeConsultar',
      'puedeOperar',
      'esPrincipal',
      'sucursalCodigo',
      'sucursalNombre',
      'tipoSucursal',
      'sucursal',
    ]) {
      expect(prohibido in body).toBe(false);
    }
  });

  it('muestra la sucursal solicitante y estado territorial', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Sucursal solicitante');
    expect(texto).toContain('CEDI-CENTRAL - CEDI Central OneMASS');
    expect(texto).toContain('Operación permitida');
  });

  it('bloquea envío si no hay sucursal activa, si el ID es null o si es cero', () => {
    prepararFormulario();
    idSucursalActiva.set(null);
    sucursales.set([]);
    fixture.detectChanges();

    pagina.enviar();

    expect(crear).not.toHaveBeenCalled();
    expect(pagina.error()).toBe('Seleccione una sucursal antes de registrar la solicitud.');
    const boton = (fixture.nativeElement as HTMLElement).querySelector(
      '.btn-registrar',
    ) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    expect(boton.title).toBe('Seleccione una sucursal antes de registrar la solicitud.');

    idSucursalActiva.set(0);
    sucursales.set([{ ...SUCURSAL_OPERATIVA, sucursalId: 0 }]);
    pagina.enviar();
    expect(crear).not.toHaveBeenCalled();

    idSucursalActiva.set(2);
    sucursales.set([SUCURSAL_OPERATIVA]);
    pagina.enviar();
    expect(crear).not.toHaveBeenCalled();
    expect(pagina.error()).toBe('Seleccione una sucursal antes de registrar la solicitud.');
  });

  it('permite lectura pero no POST cuando la sucursal no permite operar', () => {
    prepararFormulario();
    sucursales.set([{ ...SUCURSAL_OPERATIVA, puedeOperar: false }]);
    fixture.detectChanges();

    pagina.enviar();

    expect(crear).not.toHaveBeenCalled();
    expect(pagina.error()).toBe('La sucursal seleccionada está disponible solo para consulta.');
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Solo consulta');
    expect(texto).toContain('CEDI-CENTRAL - CEDI Central OneMASS');
    expect((fixture.nativeElement as HTMLElement).querySelector('.btn-registrar')?.hasAttribute('disabled')).toBe(true);
  });

  it('detecta el cambio de sucursal, conserva ítems y requiere adopción explícita', () => {
    prepararFormulario();
    const lineasAntes = pagina.lineas();
    const nuevaSucursal: SucursalAutorizadaDto = {
      ...SUCURSAL_OPERATIVA,
      sucursalId: 2,
      codigo: 'TDA-02',
      nombre: 'Tienda 2',
      tipoSucursal: 'TIENDA',
    };
    sucursales.set([SUCURSAL_OPERATIVA, nuevaSucursal]);
    idSucursalActiva.set(2);
    fixture.detectChanges();

    pagina.enviar();

    expect(crear).not.toHaveBeenCalled();
    expect(pagina.lineas()).toEqual(lineasAntes);
    expect(pagina.error()).toBe('La sucursal activa cambió. Revise la solicitud antes de continuar.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Adoptar sucursal activa');

    pagina.adoptarSucursalActiva();
    pagina.enviar();
    expect(crear).toHaveBeenCalledWith(expect.objectContaining({ sucursalId: 2 }));
  });

  it('no adopta silenciosamente una sucursal activa al enviar un formulario iniciado sin contexto', () => {
    prepararFormulario();
    pagina.sucursalFormularioId.set(null);

    pagina.enviar();

    expect(crear).not.toHaveBeenCalled();
    expect(pagina.error()).toBe('La sucursal activa cambió. Revise la solicitud antes de continuar.');

    pagina.adoptarSucursalActiva();
    pagina.enviar();
    expect(crear).toHaveBeenCalledWith(expect.objectContaining({ sucursalId: 1 }));
  });

  it('deshabilita controles durante el envío y evita un segundo POST', () => {
    prepararFormulario();
    const respuesta = new Subject<SolicitudPedidoModelo>();
    crear.mockImplementation(() => respuesta.asObservable());

    pagina.enviar();
    pagina.enviar();
    fixture.detectChanges();

    expect(crear).toHaveBeenCalledTimes(1);
    expect(pagina.enviando()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('.btn-registrar')?.hasAttribute('disabled')).toBe(true);

    respuesta.next(respuestaSolicitud());
    fixture.detectChanges();
    expect(pagina.enviada()?.sucursalId).toBe(SUCURSAL_OPERATIVA.sucursalId);
  });

  it('conserva el contexto de la solicitud original al corregirla', () => {
    prepararFormulario();
    const solicitudRechazada = respuestaSolicitud({ estado: 'RECHAZADA', sucursalId: 1 });
    pagina.corrigiendoId.set(solicitudRechazada.id);
    pagina.original.set(solicitudRechazada);

    pagina.enviar();

    expect(crear).not.toHaveBeenCalled();
    expect(corregir).toHaveBeenCalledTimes(1);
    expect('sucursalId' in corregir.mock.calls[0][1]).toBe(false);
  });

  it('muestra solo lectura y no envía la corrección de una solicitud ajena', () => {
    prepararFormulario();
    pagina.corrigiendoId.set(1);
    pagina.original.set(respuestaSolicitud({ estado: 'RECHAZADA', creadoPorUsuarioId: 99 }));

    expect(pagina.puedeCorregirSolicitud()).toBe(false);
    pagina.enviar();
    expect(corregir).not.toHaveBeenCalled();
  });

  it('mantiene solicitudes históricas sin sucursal en modo solo lectura', () => {
    const historica = respuestaSolicitud({
      estado: 'RECHAZADA',
      sucursalId: null,
      sucursalCodigo: null,
      sucursalNombre: null,
      tipoSucursal: null,
    });
    pagina.corrigiendoId.set(historica.id);
    pagina.original.set(historica);
    fixture.detectChanges();

    pagina.enviar();

    expect(pagina.puedeCorregirSolicitud()).toBe(false);
    expect(corregir).not.toHaveBeenCalled();
    expect(pagina.error()).toBe('Solicitud histórica sin sucursal. Solo lectura.');
  });

  it('maneja 400, 403 y 401; en 401 limpia sesión y navega al flujo de ingreso', () => {
    prepararFormulario();
    crear.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 400, error: { mensaje: 'Datos inválidos.' } })),
    );
    pagina.enviar();
    expect(pagina.error()).toBe('Datos inválidos.');

    crear.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 403, error: { mensaje: 'Forbidden' } })),
    );
    pagina.enviar();
    expect(pagina.error()).toBe('No tiene permiso para operar en la sucursal seleccionada.');

    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    crear.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 401, error: {} })),
    );
    pagina.enviar();
    expect(salir).toHaveBeenCalledTimes(1);
    expect(navegar).toHaveBeenCalledWith(['/']);
    expect(pagina.error()).toBe('Tu sesión expiró. Inicia sesión nuevamente.');
  });

  it('no envía detalles inválidos', () => {
    pagina.cambiarArea('Mantenimiento');
    pagina.lineas.set([
      {
        clave: 'P0',
        productoId: 0,
        sku: '',
        descripcion: 'Producto inválido',
        unidad: 'UND',
        cantidad: 0,
      },
    ]);
    expect(pagina.detallesValidos()).toBe(false);
    pagina.enviar();
    expect(crear).not.toHaveBeenCalled();
  });

  it('rechaza cantidades fraccionarias en la solicitud', () => {
    const fixture = TestBed.createComponent(SolicitudPedido);
    fixture.detectChanges();
    const pagina = fixture.componentInstance;
    pagina.itemSel.set(String(PRODUCTOS[0].id));
    pagina.cantidad.set(1.5);
    expect(pagina.puedeAgregar()).toBe(false);
    pagina.agregar();
    expect(pagina.lineas()).toEqual([]);
    pagina.cantidad.set(2);
    pagina.agregar();
    expect(pagina.lineas().map(x => x.cantidad)).toEqual([2]);
    pagina.cantidad.set(2);
    const campo = { value: '2.5' } as HTMLInputElement;
    pagina.escribirCantidad({ target: campo } as unknown as Event);
    expect(campo.value).toBe('2');
    expect(pagina.cantidad()).toBe(2);
  });
});
