import { Routes } from '@angular/router';

export const PLANEAMIENTO_ROUTES: Routes = [
  { path: '', redirectTo: 'ciclos', pathMatch: 'full' },
  {
    path: 'ciclos',
    loadComponent: () =>
      import('./pages/ciclos-planeamiento/ciclos-planeamiento').then((m) => m.CiclosPlaneamiento),
  },
];
