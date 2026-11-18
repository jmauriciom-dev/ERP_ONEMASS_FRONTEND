import { Routes } from '@angular/router';

export const COMPRAS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'solicitudes/bandeja',
    pathMatch: 'full',
  },
  {
    path: 'proveedores',
    loadComponent: () =>
      import('./pages/proveedores/proveedor-list').then((m) => m.ProveedorListComponent),
  },
  {
    path: 'maestros/productos',
    loadComponent: () =>
      import('./pages/maestro-productos/maestro-productos').then((m) => m.MaestroProductos),
  },
  {
    path: 'solicitudes/bandeja',
    loadComponent: () =>
      import('./pages/bandeja-solicitudes/bandeja-solicitudes').then((m) => m.BandejaSolicitudes),
  },
  {
    path: 'solicitudes/nueva',
    loadComponent: () =>
      import('./pages/solicitud-pedido/solicitud-pedido').then((m) => m.SolicitudPedido),
  },
  {
    path: 'solicitudes/autorizacion',
    loadComponent: () =>
      import('./pages/autorizacion-solicitudes/autorizacion-solicitudes').then(
        (m) => m.AutorizacionSolicitudes
      ),
  },
  {
    path: 'cotizaciones/consolidacion',
    loadComponent: () =>
      import('./pages/consolidacion-cotizaciones/consolidacion-cotizaciones').then(
        (m) => m.ConsolidacionCotizaciones
      ),
  },
  {
    path: 'cotizaciones/registro',
    loadComponent: () =>
      import('./pages/registro-cotizaciones/registro-cotizaciones').then(
        (m) => m.RegistroCotizaciones
      ),
  },
  {
    path: 'cotizaciones/comparativo',
    loadComponent: () =>
      import('./pages/cuadro-comparativo/cuadro-comparativo').then((m) => m.CuadroComparativo),
  },
  {
    path: 'ordenes/emision',
    loadComponent: () =>
      import('./pages/orden-compra/orden-compra').then((m) => m.OrdenCompra),
  },
];
