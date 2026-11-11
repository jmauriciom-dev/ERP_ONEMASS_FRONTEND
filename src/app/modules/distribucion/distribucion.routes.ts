import { Routes } from '@angular/router';

export const DISTRIBUCION_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./pages/panel-distribucion/panel-distribucion').then((m) => m.PanelDistribucion) },
  { path: 'pedidos/nuevo', loadComponent: () => import('./pages/pedido-reposicion/pedido-reposicion').then((m) => m.PedidoReposicion) },
  { path: 'pedidos/validacion', loadComponent: () => import('./pages/validacion-stock/validacion-stock').then((m) => m.ValidacionStock) },
  { path: 'picking/hoja', loadComponent: () => import('./pages/hoja-picking/hoja-picking').then((m) => m.HojaPicking) },
  { path: 'picking/packing', loadComponent: () => import('./pages/packing-verificacion/packing-verificacion').then((m) => m.PackingVerificacion) },
  { path: 'despacho/guia', loadComponent: () => import('./pages/guia-remision/guia-remision').then((m) => m.GuiaRemision) },
  { path: 'despacho/transporte', loadComponent: () => import('./pages/despacho-transporte/despacho-transporte').then((m) => m.DespachoTransporte) },
  { path: 'recepcion/tienda', loadComponent: () => import('./pages/recepcion-tienda/recepcion-tienda').then((m) => m.RecepcionTienda) },
];