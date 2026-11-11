import { Routes } from '@angular/router';

export const CONTABILIDAD_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import(
        './pages/panel-contabilidad/panel-contabilidad'
      ).then(
        m => m.PanelContabilidad
      ),
  },

  // =====================================================
  // CUENTAS POR PAGAR
  // =====================================================

  {
    path: 'cuentas-por-pagar/comprobantes',
    loadComponent: () =>
      import(
        './pages/comprobantes-proveedor/comprobantes-proveedor'
      ).then(
        m => m.ComprobantesProveedor
      ),
  },

  {
    path: 'cuentas-por-pagar/facturas/:id',
    loadComponent: () =>
      import(
        './pages/factura-recibida-detalle/factura-recibida-detalle'
      ).then(
        m => m.FacturaRecibidaDetalle
      ),
  },

  {
    path: 'cuentas-por-pagar/validaciones/:id',
    loadComponent: () =>
      import(
        './pages/validacion-tres-vias/validacion-tres-vias'
      ).then(
        m => m.ValidacionTresVias
      ),
  },

  {
    path: 'cuentas-por-pagar/cuentas',
    loadComponent: () =>
      import(
        './pages/cuentas-por-pagar-lista/cuentas-por-pagar-lista'
      ).then(
        m => m.CuentasPorPagarLista
      ),
  },

  {
    path: 'cuentas-por-pagar/cuentas/:id',
    loadComponent: () =>
      import(
        './pages/cuenta-por-pagar-detalle/cuenta-por-pagar-detalle'
      ).then(
        m => m.CuentaPorPagarDetalle
      ),
  },

  {
    path: 'cuentas-por-pagar/seguimiento',
    loadComponent: () =>
      import(
        '../../layout/pages/pantalla-base/pantalla-base'
      ).then(
        m => m.PantallaBase
      ),
  },

  // =====================================================
  // RUTA NO ENCONTRADA
  // Siempre debe permanecer al final.
  // =====================================================

  {
    path: '**',
    redirectTo: '',
  },
];
