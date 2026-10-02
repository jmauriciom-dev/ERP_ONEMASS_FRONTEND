
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./modules/auth/pages/login/login').then(m => m.Login) },
  { path: 'dashboard', loadComponent: () => import('./layout/pages/dashboard/dashboard').then(m => m.Dashboard) },

  //Modulos
  {path: 'compras', loadComponent: ()=> import('./modules/compras/pages/panelCompra/panelCompra').then(m=>m.PanelCompra)},
  {path: 'inventarios', loadComponent: ()=> import('./modules/inventario/pages/panel-inventario/panel-inventario').then(m => m.PanelInventario)},
  {
  path: 'ventas',
  loadComponent: () => import('./layout/pages/marco-app/marco-app').then(m => m.MarcoApp),
  children: [
    { path: '', loadComponent: () => import('./modules/venta/pages/panel-venta/panel-venta').then(m => m.PanelVenta) },

    { path: 'precios/listas',        loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
    { path: 'precios/promociones',   loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },

    { path: 'pos/nueva',             loadComponent: () => import('./modules/venta/pages/nueva-venta/nueva-venta').then(m => m.NuevaVenta) },
    { path: 'pos/dia',               loadComponent: () => import('./modules/venta/pages/ventas-dia/ventas-dia').then(m => m.VentasDia) },

    { path: 'caja/apertura',         loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
    { path: 'caja/cierre',           loadComponent: () => import('./modules/venta/pages/cierre-caja/cierre-caja').then(m => m.CierreCaja) },

    { path: 'cpe/emitir',            loadComponent: () => import('./modules/venta/pages/emitir-cpe/emitir-cpe').then(m => m.EmitirCpe) },
    { path: 'cpe/estado',            loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
    { path: 'cpe/notas',             loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },

    { path: 'devoluciones/nueva',    loadComponent: () => import('./modules/venta/pages/nueva-devolucion/nueva-devolucion').then(m => m.NuevaDevolucion) },
    { path: 'devoluciones/autorizaciones', loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },

    { path: 'maestros/clientes',     loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
    { path: 'maestros/productos',    loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
    { path: 'maestros/series',       loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
  ],
},
  {
  path: 'crm',
  loadComponent: () => import('./layout/pages/marco-app/marco-app').then(m => m.MarcoApp),
  children: [
    { path: '', loadComponent: () => import('./modules/cmr/pages/panel-cmr/panel-cmr').then(m => m.PanelCmr) },

    { path: 'clientes/ficha',          loadComponent: () => import('./modules/cmr/pages/ficha-cliente/ficha-cliente').then(m => m.FichaCliente) },
    { path: 'clientes/fidelizacion',   loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },

    { path: 'reclamos/registrar',      loadComponent: () => import('./modules/cmr/pages/registrar-reclamo/registrar-reclamo').then(m => m.RegistrarReclamo) },
    { path: 'reclamos/bandeja',        loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },

    { path: 'seguimiento/consulta',    loadComponent: () => import('./modules/cmr/pages/consulta-ventas/consulta-ventas').then(m => m.ConsultaVentas) },
    { path: 'seguimiento/historial',   loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },

    { path: 'campanas/segmentos',      loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
    { path: 'campanas/lista',          loadComponent: () => import('./layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase) },
  ],
},
  {path: 'contabilidad', loadComponent: ()=> import('./modules/contabilidad/pages/panel-contabilidad/panel-contabilidad').then(m=>m.PanelContabilidad)},
  {path: 'rrhh', loadComponent: ()=> import('./modules/rrhh/pages/panel-rrhh/panel-rrhh').then(m=> m.PanelRrhh)},
  {path: 'mantenimiento', loadComponent: ()=> import('./modules/mantenimiento/pages/panel-mantenimiento/panel-mantenimiento').then(m=>m.PanelMantenimiento)},
  {path: 'reportes', loadComponent: ()=> import('./modules/reportes/pages/panel-reportes/panel-reportes').then(m=>m.PanelReportes)}

];
