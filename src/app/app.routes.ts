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

  //Modulos
  {
    path: 'compras',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/compras/pages/panelCompra/panelCompra').then((m) => m.PanelCompra),
      },
      {
        path: 'solicitudes/bandeja',
        loadComponent: () =>
          import('./modules/compras/pages/bandeja-solicitudes/bandeja-solicitudes').then(
            (m) => m.BandejaSolicitudes,
          ),
      },
      {
        path: 'solicitudes/nueva',
        loadComponent: () =>
          import('./modules/compras/pages/solicitud-pedido/solicitud-pedido').then(
            (m) => m.SolicitudPedido,
          ),
      },
      {
        path: 'solicitudes/autorizacion',
        loadComponent: () =>
          import('./modules/compras/pages/autorizacion-solicitudes/autorizacion-solicitudes').then(
            (m) => m.AutorizacionSolicitudes,
          ),
      },
      {
        path: 'cotizaciones/consolidacion',
        loadComponent: () =>
          import('./modules/compras/pages/consolidacion-cotizaciones/consolidacion-cotizaciones').then(
            (m) => m.ConsolidacionCotizaciones,
          ),
      },
      {
        path: 'cotizaciones/registro',
        loadComponent: () =>
          import('./modules/compras/pages/registro-cotizaciones/registro-cotizaciones').then(
            (m) => m.RegistroCotizaciones,
          ),
      },
      {
        path: 'cotizaciones/comparativo',
        loadComponent: () =>
          import('./modules/compras/pages/cuadro-comparativo/cuadro-comparativo').then(
            (m) => m.CuadroComparativo,
          ),
      },
      {
        path: 'ordenes/emision',
        loadComponent: () =>
          import('./modules/compras/pages/orden-compra/orden-compra').then((m) => m.OrdenCompra),
      },
    ],
  },
  {
        path: 'distribucion',
        loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./modules/distribucion/pages/panel-distribucion/panel-distribucion').then(
                (m) => m.PanelDistribucion,
              ),
          },
          {
            path: 'pedidos/nuevo',
            loadComponent: () =>
              import('./modules/distribucion/pages/pedido-reposicion/pedido-reposicion').then(
                (m) => m.PedidoReposicion,
              ),
          },
          {
            path: 'pedidos/validacion',
            loadComponent: () =>
              import('./modules/distribucion/pages/validacion-stock/validacion-stock').then(
                (m) => m.ValidacionStock,
              ),
          },
          {
            path: 'picking/hoja',
            loadComponent: () =>
              import('./modules/distribucion/pages/hoja-picking/hoja-picking').then(
                (m) => m.HojaPicking,
              ),
          },
          {
            path: 'picking/packing',
            loadComponent: () =>
              import('./modules/distribucion/pages/packing-verificacion/packing-verificacion').then(
                (m) => m.PackingVerificacion,
              ),
          },
          {
            path: 'despacho/guia',
            loadComponent: () =>
              import('./modules/distribucion/pages/guia-remision/guia-remision').then(
                (m) => m.GuiaRemision,
              ),
          },
          {
            path: 'despacho/transporte',
            loadComponent: () =>
              import('./modules/distribucion/pages/despacho-transporte/despacho-transporte').then(
                (m) => m.DespachoTransporte,
              ),
          },
          {
            path: 'recepcion/tienda',
            loadComponent: () =>
              import('./modules/distribucion/pages/recepcion-tienda/recepcion-tienda').then(
                (m) => m.RecepcionTienda,
              ),
          },
        ],
      },
  {
    path: 'inventarios',
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/inventario/pages/panel-inventario/panel-inventario').then(
            (m) => m.PanelInventario,
          ),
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
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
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
      import('./modules/contabilidad/pages/panel-contabilidad/panel-contabilidad').then(
        (m) => m.PanelContabilidad,
      ),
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
