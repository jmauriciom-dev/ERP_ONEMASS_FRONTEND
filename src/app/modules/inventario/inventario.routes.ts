import { Routes } from '@angular/router';
import { PanelInventario } from './pages/panel-inventario/panel-inventario';

export const INVENTARIO_ROUTES: Routes = [
    { path: 'clasificacion', loadComponent: () => import('./pages/ingreso-ubicacion/ingreso-ubicacion').then(m => m.IngresoUbicacion) },
    { path: 'kardex', component: PanelInventario },
    { path: 'auditoria', component: PanelInventario },
    { path: 'activos', component: PanelInventario },
    { path: 'reposicion', component: PanelInventario },
];
