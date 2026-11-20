import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../../../core/services/auth';
import { ValidacionTresViasService } from '../../services/validacion-tres-vias.service';
import { ValidacionTresVias } from './validacion-tres-vias';
import { ValidacionTresVias as ValidacionTresViasModel } from '../../models/validacion-tres-vias';

describe('ValidacionTresVias (Componente Diagnóstico Detallado)', () => {
  const crearAuthMock = (roles: string[]) => ({
    rolActual: () => roles[0] || '',
    roles: () => roles,
    usuario: () => ({ usuarioId: 1, nombre: 'Analista CxP', roles }),
    tieneRol: (...rolesPermitidos: string[]) => rolesPermitidos.some((r) => roles.includes(r)),
    tieneAlgunRol: (rolesPermitidos: string[]) => rolesPermitidos.some((r) => roles.includes(r)),
    sucursalActivaId: () => 1,
    sucursalActiva: () => ({ sucursalId: 1, nombre: 'Principal', puedeConsultar: true, puedeOperar: true }),
    sucursales: () => [{ sucursalId: 1, nombre: 'Principal', puedeConsultar: true, puedeOperar: true }],
    alcanceSucursales: () => ({ alcanceGlobalConsulta: false, alcanceGlobalOperacion: false }),
  });

  const caso10Dto: ValidacionTresViasModel = {
    validacionDocumentariaId: 10,
    comprobanteProveedorId: 10,
    resultadoCodigo: 'OBSERVADO',
    fechaValidacion: '2026-11-19T12:00:00Z',
    expedienteCompleto: true,
    proveedorValido: true,
    comprobanteValido: false,
    comprobanteDuplicado: false,
    documentosCoincidentes: false,
    observacionGeneral: 'La suma de los subtotales de las líneas no coincide con el subtotal del comprobante.',
    factura: {
      serie: 'E123',
      numero: '4444',
      proveedorId: 4,
      monedaCodigo: 'PEN',
      subtotal: 3813.56,
      impuesto: 686.44,
      importeTotal: 4500.0,
    },
    ordenCompra: {
      id: 9,
      numero: 'OC-2026-0005',
      proveedorId: 4,
      monedaCodigo: 'PEN',
    },
    recepcion: {
      id: 9,
      numero: 'REC-2026-000005',
      proveedorId: 4,
      ordenCompraId: 9,
    },
    lineas: [
      {
        numeroLinea: 1,
        productoId: 17,
        codigoProductoProveedor: 'ACT-002',
        descripcion: 'Congeladora horizontal comercial',
        cantidadOrdenada: 2.0,
        cantidadRecibida: 2.0,
        cantidadFacturada: 2.0,
        precioOrden: 1750.0,
        precioFactura: 1750.0,
        subtotalFactura: 3500.0,
        impuestoFactura: 630.0,
        totalFactura: 4130.0,
        productoCoincide: true,
        cantidadCoincide: true,
        precioCoincide: true,
      },
    ],
  };

  it('1. Caso #10 renderiza diferencias detalladas, explicaciones, bloqueo de CxP y sin undefined/NaN', () => {
    const mockValService = {
      obtener: vi.fn().mockReturnValue(of(caso10Dto)),
      obtenerCuentaPorPagar: vi.fn().mockReturnValue(of({ existe: false, cuenta: null })),
    };

    TestBed.configureTestingModule({
      imports: [ValidacionTresVias],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ValidacionTresViasService, useValue: mockValService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(ValidacionTresVias);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const text = el.textContent || '';

    // 1. Producto y cantidades coincidentes
    expect(text).toContain('ACT-002');
    expect(text).toContain('Congeladora horizontal comercial');
    expect(text).toContain('Coincide');

    // 2. Explicaciones en tarjetas de resumen
    expect(text).toContain('Los totales declarados no coinciden con la suma de las líneas.');
    expect(text).toContain('Orden, recepción y cantidades coinciden, pero existen diferencias monetarias en la factura.');

    // 3. Nueva sección Diferencias detectadas y valores PEN formateados con S/
    expect(text).toContain('Diferencias detectadas');
    expect(text).toContain('S/ 3,500.00');
    expect(text).toContain('S/ 3,813.56');
    expect(text).toContain('S/ 313.56');
    expect(text).toContain('S/ 630.00');
    expect(text).toContain('S/ 686.44');
    expect(text).toContain('S/ 56.44');
    expect(text).toContain('S/ 4,130.00');
    expect(text).toContain('S/ 4,500.00');
    expect(text).toContain('S/ 370.00');

    // 4. Posibles causas informativas
    expect(text).toContain('Posibles causas');
    expect(text).toContain('Los totales de cabecera fueron registrados incorrectamente.');

    // 5. Mensaje de cierre generado desde los datos
    expect(text).toContain(
      'Validación observada. Las cantidades y precios unitarios coinciden entre la orden, la recepción y la factura. Sin embargo, la suma de las líneas resulta en S/ 4,130.00 y la cabecera declara S/ 4,500.00. Diferencia total: S/ 370.00.'
    );

    // 6. Estado Observado bloquea Generar CxP
    expect(text).toContain('No se puede generar la Cuenta por Pagar hasta corregir o reemplazar el comprobante.');
    const btnGenerar = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Aprobar y generar cuenta por pagar')
    );
    expect(btnGenerar).toBeUndefined();

    // 7. Accesibilidad y responsive
    expect(el.querySelectorAll('.table-responsive').length).toBeGreaterThanOrEqual(2);
    expect(el.querySelector('[aria-live="polite"]')).not.toBeNull();
    expect(el.querySelector('[role="alert"]')).not.toBeNull();

    // 8. Sin undefined, NaN o formato PEN pegado
    expect(text).not.toContain('undefined');
    expect(text).not.toContain('NaN');
    expect(text).not.toContain('PEN3500');
    expect(text).not.toContain('PEN4500');

    // 9. No altera la decisión del Backend ni invoca endpoints nuevos
    expect(fixture.componentInstance.validacion?.resultadoCodigo).toBe('OBSERVADO');
    expect(mockValService.obtener).toHaveBeenCalledTimes(1);
    expect(mockValService.obtenerCuentaPorPagar).toHaveBeenCalledTimes(1);
  });

  it('2. Estado Conforme no muestra sección de diferencias ni posibles causas y habilita Generar CxP', () => {
    const casoConforme: ValidacionTresViasModel = {
      ...caso10Dto,
      resultadoCodigo: 'CONFORME',
      comprobanteValido: true,
      documentosCoincidentes: true,
      observacionGeneral: 'Validación conforme.',
      factura: {
        ...caso10Dto.factura,
        subtotal: 3500.0,
        impuesto: 630.0,
        importeTotal: 4130.0,
      },
    };

    const mockValService = {
      obtener: vi.fn().mockReturnValue(of(casoConforme)),
      obtenerCuentaPorPagar: vi.fn().mockReturnValue(of({ existe: false, cuenta: null })),
    };

    TestBed.configureTestingModule({
      imports: [ValidacionTresVias],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ValidacionTresViasService, useValue: mockValService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(ValidacionTresVias);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const text = el.textContent || '';

    expect(text).not.toContain('Diferencias detectadas');
    expect(text).not.toContain('Posibles causas');
    expect(text).not.toContain('Generación de Cuenta por Pagar bloqueada');

    const btnGenerar = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Aprobar y generar cuenta por pagar')
    );
    expect(btnGenerar).toBeDefined();
    expect(fixture.componentInstance.puedeGenerarCuentaPorPagar).toBe(true);
  });

  it('3. Valores null en líneas muestran "—" en lugar de undefined o NaN', () => {
    const casoConNulls: ValidacionTresViasModel = {
      ...caso10Dto,
      lineas: [
        {
          numeroLinea: 1,
          productoId: 17,
          codigoProductoProveedor: 'ACT-002',
          descripcion: 'Sin OC ni recepción',
          cantidadOrdenada: null,
          cantidadRecibida: null,
          cantidadFacturada: 2,
          precioOrden: null,
          precioFactura: 1750,
          subtotalFactura: 3500,
          impuestoFactura: 630,
          totalFactura: 4130,
          productoCoincide: true,
          cantidadCoincide: false,
          precioCoincide: false,
        },
      ],
    };

    const mockValService = {
      obtener: vi.fn().mockReturnValue(of(casoConNulls)),
      obtenerCuentaPorPagar: vi.fn().mockReturnValue(of({ existe: false, cuenta: null })),
    };

    TestBed.configureTestingModule({
      imports: [ValidacionTresVias],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ValidacionTresViasService, useValue: mockValService },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '10' }) } } },
        { provide: AuthService, useValue: crearAuthMock(['ANALISTA_CXP']) },
      ],
    });

    const fixture = TestBed.createComponent(ValidacionTresVias);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent || '';

    expect(text).toContain('—');
    expect(text).toContain('Información insuficiente');
    expect(text).not.toContain('undefined');
    expect(text).not.toContain('NaN');
  });
});
