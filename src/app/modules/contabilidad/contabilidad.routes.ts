import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

const cargarPantallaBase = () =>
  import('../../layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase);

export const CONTABILIDAD_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/panel-contabilidad/panel-contabilidad').then(m => m.PanelContabilidad),
  },

  // =====================================================
  // CUENTAS POR PAGAR
  // =====================================================
  {
    path: 'cuentas-por-pagar/comprobantes',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/comprobantes-proveedor/comprobantes-proveedor').then(
        m => m.ComprobantesProveedor,
      ),
  },
  {
    path: 'cuentas-por-pagar/validaciones',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'cuentas-por-pagar/facturas/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/factura-recibida-detalle/factura-recibida-detalle').then(
        m => m.FacturaRecibidaDetalle,
      ),
  },
  {
    path: 'cuentas-por-pagar/validaciones/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/validacion-tres-vias/validacion-tres-vias').then(
        m => m.ValidacionTresVias,
      ),
  },
  {
    path: 'cuentas-por-pagar/cuentas',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/cuentas-por-pagar-lista/cuentas-por-pagar-lista').then(
        m => m.CuentasPorPagarLista,
      ),
  },
  {
    path: 'cuentas-por-pagar/cuentas/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/cuenta-por-pagar-detalle/cuenta-por-pagar-detalle').then(
        m => m.CuentaPorPagarDetalle,
      ),
  },
  {
    path: 'cuentas-por-pagar/programaciones',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/programaciones-pago-lista/programaciones-pago-lista').then(
        m => m.ProgramacionesPagoLista,
      ),
  },
  {
    path: 'cuentas-por-pagar/programaciones/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/programacion-pago-detalle/programacion-pago-detalle').then(
        m => m.ProgramacionPagoDetalle,
      ),
  },
  {
    path: 'cuentas-por-pagar/programar/:cuentaPorPagarId',
    canActivate: [roleGuard],
    data: {
      roles: ['PROGRAMADOR_PAGOS'],
      requiereEscritura: true,
    },
    loadComponent: () =>
      import('./pages/programar-pago/programar-pago').then(m => m.ProgramarPago),
  },
  {
    path: 'cuentas-por-pagar/seguimiento',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: cargarPantallaBase,
  },

  // =====================================================
  // COSTOS Y VALORIZACIÓN
  // =====================================================
  {
    path: 'costos/adquisicion',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'costos/kardex-valorizado',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },

  // =====================================================
  // CONTABILIDAD
  // =====================================================
  {
    path: 'contable/plan-cuentas',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/maestros-contables/maestros-contables').then(
        m => m.MaestrosContables,
      ),
  },
  {
    path: 'contable/periodos',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/maestros-contables/maestros-contables').then(
        m => m.MaestrosContables,
      ),
  },
  {
    path: 'contable/parametrizacion',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/maestros-contables/maestros-contables').then(
        m => m.MaestrosContables,
      ),
  },
  {
    path: 'contable/asientos',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/asientos-contables/asientos-contables').then(
        m => m.AsientosContables,
      ),
  },

  // =====================================================
  // PAGOS
  // =====================================================
  {
    path: 'pagos/autorizaciones',
    canActivate: [roleGuard],
    data: { roles: ['AUTORIZADOR_PAGOS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/autorizaciones-pago/autorizaciones-pago').then(
        m => m.AutorizacionesPago,
      ),
  },
  {
    path: 'pagos/ordenes',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/ordenes-pago/ordenes-pago').then(m => m.OrdenesPago),
  },
  {
    path: 'pagos/respuestas',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/ordenes-pago/ordenes-pago').then(m => m.OrdenesPago),
  },
  {
    path: 'pagos/proveedores',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/pagos-proveedor/pagos-proveedor').then(
        m => m.PagosProveedor,
      ),
  },
  {
    path: 'pagos/aplicaciones',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/pagos-proveedor/pagos-proveedor').then(
        m => m.PagosProveedor,
      ),
  },

  // =====================================================
  // CONFIGURACIÓN FINANCIERA (MAESTROS)
  // =====================================================
  {
    path: 'configuracion/entidades-bancarias',
    canActivate: [roleGuard],
    data: {
      roles: ['GESTOR_MAESTROS', 'CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/maestros-bancarios/maestros-bancarios').then(
        m => m.MaestrosBancarios,
      ),
  },
  {
    path: 'configuracion/cuentas-bancarias',
    canActivate: [roleGuard],
    data: {
      roles: ['GESTOR_MAESTROS', 'CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/maestros-bancarios/maestros-bancarios').then(
        m => m.MaestrosBancarios,
      ),
  },
  {
    path: 'configuracion/monedas',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/tipos-cambio',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/tipos-comprobante',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/condiciones-pago',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/centros-costo',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/motivos-bloqueo',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/motivos-rechazo',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },

  // =====================================================
  // RUTA NO ENCONTRADA
  // =====================================================
  {
    path: '**',
    redirectTo: '',
  },
];
