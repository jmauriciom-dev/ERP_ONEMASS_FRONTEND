import { Routes } from '@angular/router';
import { PanelInventario } from './pages/panel-inventario/panel-inventario';

export const INVENTARIO_ROUTES: Routes = [
    { path: 'clasificacion', component: PanelInventario },
    { path: 'kardex', component: PanelInventario },
    { path: 'auditoria', component: PanelInventario },
    { path: 'activos', component: PanelInventario },
    { path: '', redirectTo: 'kardex', pathMatch: 'full' }
    ];