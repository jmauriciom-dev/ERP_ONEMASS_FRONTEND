
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./modules/auth/pages/login/login').then(m => m.Login) },
  { path: 'dashboard', loadComponent: () => import('./layout/pages/dashboard/dashboard').then(m => m.Dashboard) },

  //Modulos
  {path: 'compras', loadComponent: ()=> import('./modules/compras/pages/panelCompra/panelCompra').then(m=>m.PanelCompra)},
  {path: 'inventarios', loadComponent: ()=> import('./modules/inventario/pages/panel-inventario/panel-inventario').then(m => m.PanelInventario)},
  {path: 'ventas', loadComponent: ()=> import('./modules/venta/pages/panel-venta/panel-venta').then(m => m.PanelVenta)},
  {path: 'crm', loadComponent: () => import('./modules/cmr/pages/panel-cmr/panel-cmr').then(m => m.PanelCmr)},
  {path: 'contabilidad', loadComponent: ()=> import('./modules/contabilidad/pages/panel-contabilidad/panel-contabilidad').then(m=>m.PanelContabilidad)},
  {path: 'rrhh', loadComponent: ()=> import('./modules/rrhh/pages/panel-rrhh/panel-rrhh').then(m=> m.PanelRrhh)},
  {path: 'rrhh', loadComponent: ()=> import('./modules/rrhh/pages/panel-rrhh/panel-rrhh').then(m=>m.PanelRrhh)},
  {path: 'mantenimiento', loadComponent: ()=> import('./modules/mantenimiento/pages/panel-mantenimiento/panel-mantenimiento').then(m=>m.PanelMantenimiento)},
  {path: 'reportes', loadComponent: ()=> import('./modules/reportes/pages/panel-reportes/panel-reportes').then(m=>m.PanelReportes)}

];
