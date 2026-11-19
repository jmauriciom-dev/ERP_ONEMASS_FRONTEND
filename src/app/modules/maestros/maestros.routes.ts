import { Routes } from '@angular/router';

export const MAESTROS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'sucursales',
    pathMatch: 'full',
  },
  {
    path: 'sucursales',
    loadComponent: () => import('./pages/sucursales/sucursales').then((m) => m.Sucursales),
  },
  {
    path: 'almacenes',
    loadComponent: () => import('./pages/almacenes/almacenes').then((m) => m.Almacenes),
  },
  {
    path: 'productos',
    loadComponent: () => import('./pages/maestro-productos/maestro-productos').then((m) => m.MaestroProductos),
  },
  {
    path: 'proveedores',
    loadComponent: () => import('./pages/proveedores/proveedor-list').then((m) => m.ProveedorListComponent),
  },
];
