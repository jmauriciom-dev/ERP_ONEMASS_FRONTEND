import { Routes } from '@angular/router';
// Asegúrate de que la ruta del import coincida con el nombre de tu archivo
import { PanelInventario } from './pages/panel-inventario/panel-inventario'; 

export const INVENTARIO_ROUTES: Routes = [
    // Si entran a la base, los redirige a la primera pestaña
    { path: '', redirectTo: 'clasificacion', pathMatch: 'full' }, 
    // Las 3 rutas apuntan a tu mismo componente
    { path: 'clasificacion', component: PanelInventario},
    { path: 'kardex', component: PanelInventario },
    { path: 'auditoria', component: PanelInventario }
];