import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth';
import { ROL_GENERAL_PRUEBAS } from '../../core/config/acceso.config';

const solo = (...roles: string[]) => ({ canActivate: [authGuard], data: { roles: [...roles, ROL_GENERAL_PRUEBAS] } });

export const COMPRAS_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'solicitudes/bandeja',
    pathMatch: 'full',
  },
  {
    path: 'proveedores',
    redirectTo: '/maestros/proveedores',
  },
  {
    path: 'maestros/productos',
    redirectTo: '/maestros/productos',
  },
  {
    path: 'solicitudes/bandeja',
    loadComponent: () =>
      import('./pages/bandeja-solicitudes/bandeja-solicitudes').then((m) => m.BandejaSolicitudes),
  },
  {
    path: 'solicitudes/nueva',
    ...solo('SOLICITANTE_AREA'),
    loadComponent: () =>
      import('./pages/solicitud-pedido/solicitud-pedido').then((m) => m.SolicitudPedido),
  },
  {
    path: 'solicitudes/autorizacion',
    ...solo('JEFATURA_AREA'),
    loadComponent: () =>
      import('./pages/autorizacion-solicitudes/autorizacion-solicitudes').then(
        (m) => m.AutorizacionSolicitudes
      ),
  },
  {
    path: 'cotizaciones/consolidacion',
    ...solo('ANALISTA_COMPRAS'),
    loadComponent: () =>
      import('./pages/consolidacion-cotizaciones/consolidacion-cotizaciones').then(
        (m) => m.ConsolidacionCotizaciones
      ),
  },
  {
    path: 'cotizaciones/registro',
    ...solo('ANALISTA_COMPRAS'),
    loadComponent: () =>
      import('./pages/registro-cotizaciones/registro-cotizaciones').then(
        (m) => m.RegistroCotizaciones
      ),
  },
  {
    path: 'cotizaciones/comparativo',
    ...solo('ANALISTA_COMPRAS', 'COMITE_COMPRAS'),
    loadComponent: () =>
      import('./pages/cuadro-comparativo/cuadro-comparativo').then((m) => m.CuadroComparativo),
  },
  {
    path: 'ordenes/bandeja',
    ...solo('ANALISTA_COMPRAS', 'JEFATURA_AREA'),
    loadComponent: () =>
      import('./pages/bandeja-ordenes/bandeja-ordenes').then((m) => m.BandejaOrdenes),
  },
  {
    path: 'ordenes/emision',
    ...solo('ANALISTA_COMPRAS'),
    loadComponent: () =>
      import('./pages/orden-compra/orden-compra').then((m) => m.OrdenCompra),
  },
  {
    path: 'ordenes/detalle',
    ...solo('ANALISTA_COMPRAS', 'JEFATURA_AREA'),
    loadComponent: () =>
      import('./pages/orden-compra/orden-compra').then((m) => m.OrdenCompra),
  },
];
