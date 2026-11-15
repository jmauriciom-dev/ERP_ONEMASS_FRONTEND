import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./modules/auth/pages/login/login').then((m) => m.Login),
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./layout/pages/dashboard/dashboard').then((m) => m.Dashboard),
  },
  // Módulos
  {
    path: 'compras',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    loadChildren: () =>
      import('./modules/compras/compras.routes').then((m) => m.COMPRAS_ROUTES),
  },
  {
    path: 'inventarios',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/logistica/pages/dashboard-logistica/dashboard-logistica.component').then(
            (m) => m.DashboardLogisticaComponent
          ),
      },
      // Al poner path: '', Angular leerá directamente:
      // /inventarios/clasificacion
      // /inventarios/kardex
      // /inventarios/auditoria
      // /inventarios/activos
      // tal como están escritos en tu inventario.routes.ts
      {
        path: '',
        loadChildren: () =>
          import('./modules/inventario/inventario.routes').then(
            (m) => m.INVENTARIO_ROUTES,
          ),
      },
      {
        path: 'transporte',
        loadComponent: () =>
          import('./modules/logistica/operacion/operacion-logistica').then((m) => m.OperacionLogistica),
      },
      {
        path: 'cadena-frio',
        data: { cadenaFrio: true },
        loadComponent: () =>
          import('./modules/logistica/operacion/operacion-logistica').then((m) => m.OperacionLogistica),
      },
      {
        path: 'distribucion',
        loadChildren: () =>
          import('./modules/distribucion/distribucion.routes').then((m) => m.DISTRIBUCION_ROUTES),
      },
      // PO.02 Recepción y control de mercadería (Jhonatan)
      { path: 'recepcion', redirectTo: 'recepcion/documental', pathMatch: 'full' },
      {
        path: 'recepcion/:etapa',
        loadComponent: () =>
          import('./modules/logistica/pages/recepcion-mercaderia/recepcion-mercaderia').then(
            (m) => m.RecepcionMercaderia,
          ),
      },
    ],
  },
  {
    path: 'ventas',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/ventas/pages/panel-venta/panel-venta').then((m) => m.PanelVenta),
      },
      {
        path: 'precios/listas',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'precios/promociones',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'pos/nueva',
        loadComponent: () =>
          import('./modules/ventas/pages/nueva-venta/nueva-venta').then((m) => m.NuevaVenta),
      },
      {
        path: 'pos/dia',
        loadComponent: () =>
          import('./modules/ventas/pages/ventas-dia/ventas-dia').then((m) => m.VentasDia),
      },
      {
        path: 'caja/apertura',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'caja/cierre',
        loadComponent: () =>
          import('./modules/ventas/pages/cierre-caja/cierre-caja').then((m) => m.CierreCaja),
      },
      {
        path: 'cpe/emitir',
        loadComponent: () =>
          import('./modules/ventas/pages/emitir-cpe/emitir-cpe').then((m) => m.EmitirCpe),
      },
      {
        path: 'cpe/estado',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'cpe/notas',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'devoluciones/nueva',
        loadComponent: () =>
          import('./modules/ventas/pages/nueva-devolucion/nueva-devolucion').then(
            (m) => m.NuevaDevolucion,
          ),
      },
      {
        path: 'devoluciones/autorizaciones',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'maestros/clientes',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'maestros/productos',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'maestros/series',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
    ],
  },
  {
    path: 'crm',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/crm/pages/panel-cmr/panel-cmr').then((m) => m.PanelCmr),
      },
      {
        path: 'clientes/ficha',
        loadComponent: () =>
          import('./modules/crm/pages/ficha-cliente/ficha-cliente').then((m) => m.FichaCliente),
      },
      {
        path: 'clientes/fidelizacion',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'reclamos/registrar',
        loadComponent: () =>
          import('./modules/crm/pages/registrar-reclamo/registrar-reclamo').then(
            (m) => m.RegistrarReclamo,
          ),
      },
      {
        path: 'reclamos/bandeja',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'seguimiento/consulta',
        loadComponent: () =>
          import('./modules/crm/pages/consulta-ventas/consulta-ventas').then(
            (m) => m.ConsultaVentas,
          ),
      },
      {
        path: 'seguimiento/historial',
        loadComponent: () =>
          import('./modules/crm/pages/consulta-ventas/consulta-ventas').then(
            (m) => m.ConsultaVentas,
          ),
      },
      {
        path: 'campanas/segmentos',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'campanas/lista',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
    ],
  },
  {
    path: 'contabilidad',
    loadComponent: () =>
      import('./layout/pages/marco-app/marco-app').then(
        (m) => m.MarcoApp
      ),
    loadChildren: () =>
      import(
        './modules/contabilidad/contabilidad.routes'
      ).then(
        (m) => m.CONTABILIDAD_ROUTES
      ),
  },
  {
    path: 'planeamiento',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    loadChildren: () =>
      import('./modules/planeamiento/planeamiento.routes').then((m) => m.PLANEAMIENTO_ROUTES),
  },
  {
    path: 'rrhh',
    loadComponent: () =>
      import('./modules/rrhh/pages/panel-rrhh/panel-rrhh').then((m) => m.PanelRrhh),
  },
  {
    path: 'mantenimiento',
    loadComponent: () =>
      import('./modules/mantenimiento/pages/panel-mantenimiento/panel-mantenimiento').then(
        (m) => m.PanelMantenimiento,
      ),
  },
  {
    path: 'reportes',
    loadComponent: () =>
      import('./modules/reportes/pages/panel-reportes/panel-reportes').then((m) => m.PanelReportes),
  },
];