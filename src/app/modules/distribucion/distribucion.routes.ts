import { Routes } from '@angular/router';

const flujo = () => import('./pages/flujo-distribucion/flujo-distribucion').then(m => m.FlujoDistribucion);

export const DISTRIBUCION_ROUTES: Routes = [
  { path: '', loadComponent: flujo },
  { path: 'pedidos/nuevo', loadComponent: flujo },
  { path: 'pedidos/validacion', loadComponent: flujo },
  { path: 'picking/hoja', loadComponent: flujo },
  { path: 'picking/packing', loadComponent: flujo },
  { path: 'despacho/guia', loadComponent: flujo },
  { path: 'despacho/transporte', loadComponent: flujo },
  { path: 'recepcion/tienda', loadComponent: flujo },
];
