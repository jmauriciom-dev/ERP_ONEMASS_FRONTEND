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
    path: 'cuentas-por-pagar/validaciones',
    loadComponent: () =>
      import(
        '../../layout/pages/pantalla-base/pantalla-base'
      ).then(
        m => m.PantallaBase
      ),
  },

  {
    path: 'cuentas-por-pagar/cuentas',
    loadComponent: () =>
      import(
        '../../layout/pages/pantalla-base/pantalla-base'
      ).then(
        m => m.PantallaBase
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
  // RUTA NO ENCONTRADA DEL MÓDULO
  // Siempre debe permanecer al final.
  // =====================================================

  {
    path: '**',
    redirectTo: '',
  },
];
