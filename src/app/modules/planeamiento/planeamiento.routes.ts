import { Routes } from '@angular/router';

export const PLANEAMIENTO_ROUTES: Routes = [
  { path: '', redirectTo: 'ciclos', pathMatch: 'full' },
  {
    path: 'ciclos',
    loadComponent: () =>
      import('./pages/ciclos-planeamiento/ciclos-planeamiento').then((m) => m.CiclosPlaneamiento),
  },
  // PE.01.01.01 - Extracción y consolidación
  {
    path: 'datasets',
    loadComponent: () =>
      import('./pages/datasets-logisticos/datasets-logisticos').then((m) => m.DatasetsLogisticos),
  },
  {
    path: 'datasets/:id',
    loadComponent: () =>
      import('./pages/dataset-detalle/dataset-detalle').then((m) => m.DatasetDetalle),
  },
  {
    path: 'calendario',
    loadComponent: () =>
      import('./pages/calendario-analitico/calendario-analitico').then((m) => m.CalendarioAnalitico),
  },
  // PE.01.01.02 - Limpieza e ingeniería de variables
  {
    path: 'features-demanda',
    loadComponent: () =>
      import('./pages/features-demanda/features-demanda').then((m) => m.FeaturesDemanda),
  },
  // PE.01.02.01 - Entrenamiento de modelos
  {
    path: 'modelos',
    loadComponent: () =>
      import('./pages/modelos-demanda/modelos-demanda').then((m) => m.ModelosDemanda),
  },
  {
    path: 'modelos/:id',
    loadComponent: () =>
      import('./pages/modelo-detalle/modelo-detalle').then((m) => m.ModeloDetalle),
  },
  // PE.01.02.02 - Validación y selección del modelo
  {
    path: 'seleccion',
    loadComponent: () =>
      import('./pages/seleccion-modelo/seleccion-modelo').then((m) => m.SeleccionModelo),
  },
    // PE.01.03.01 - Clasificación ABC y rotación
  {
    path: 'clasificacion-abc',
    loadComponent: () =>
      import('./pages/clasificacion-abc/clasificacion-abc').then((m) => m.ClasificacionAbcPagina),
  },
    // PE.01.03.02 - Políticas de stock
  {
    path: 'politicas-stock',
    loadComponent: () =>
      import('./pages/politicas-stock/politicas-stock').then((m) => m.PoliticasStock),
  },
    // PE.01.04.01 - Necesidades netas de reposición
  {
    path: 'necesidades-reposicion',
    loadComponent: () =>
      import('./pages/necesidades-reposicion/necesidades-reposicion').then(
        (m) => m.NecesidadesReposicion,
      ),
  },
    // PE.01.04.02 - Emisión y programación de órdenes
  {
    path: 'ordenes-reposicion',
    loadComponent: () =>
      import('./pages/ordenes-reposicion/ordenes-reposicion').then((m) => m.OrdenesReposicion),
  },
];
