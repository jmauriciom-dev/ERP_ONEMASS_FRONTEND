import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth';
import { ROL_GENERAL_PRUEBAS } from '../../core/config/acceso.config';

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
  {
    path: 'proveedores/:id/precios',
    canActivate: [authGuard],
    data: { roles: ['GESTOR_MAESTROS', 'ANALISTA_COMPRAS', 'ADMIN_ERP', ROL_GENERAL_PRUEBAS] },
    loadComponent: () => import('./pages/proveedores/precios-proveedor').then((m) => m.PreciosProveedor),
  },
];
