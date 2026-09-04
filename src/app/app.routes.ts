import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./modules/auth/pages/login/login').then(m => m.Login) },
  { path: 'dashboard', loadComponent: () => import('./layout/pages/dashboard/dashboard').then(m => m.Dashboard) }
];