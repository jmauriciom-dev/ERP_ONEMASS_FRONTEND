import { Routes } from '@angular/router';
import { authGuard, cambioContrasenaObligatorioGuard } from './core/guards/auth';
import { ROLES_MODULO, ROL_GENERAL_PRUEBAS } from './core/config/acceso.config';
import { SOLICITUDES_PERSONALES } from './core/config/solicitudes.config';
import { SolicitudPedidoService } from './core/services/compras/solicitud-pedido.service';
import { CatalogosService } from './core/services/compras/catalogos.service';
import { CatalogoServicioService } from './core/services/compras/catalogo-servicio.service';

const cargarOperacionLogistica = () =>
  import('./modules/logistica/operacion/operacion-logistica').then((m) => m.OperacionLogistica);

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./modules/auth/pages/login/login').then((m) => m.Login),
  },
  {
    path: 'cambiar-contrasena-obligatorio',
    canActivate: [cambioContrasenaObligatorioGuard],
    loadComponent: () =>
      import('./modules/auth/pages/cambiar-contrasena-obligatorio/cambiar-contrasena-obligatorio').then(
        (m) => m.CambiarContrasenaObligatorio,
      ),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/pages/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'acceso-denegado',
    canActivate: [authGuard],
    loadComponent: () => import('./modules/auth/pages/acceso-denegado/acceso-denegado').then(m => m.AccesoDenegado),
  },
  {
    path: 'seguridad',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['seguridad'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then(m => m.MarcoApp),
    children: [
      { path: '', redirectTo: 'usuarios', pathMatch: 'full' },
      { path: 'usuarios', loadComponent: () => import('./modules/auth/pages/usuarios-seguridad/usuarios-seguridad').then(m => m.UsuariosSeguridad) },
    ],
  },
  {
    path: 'seguimiento-pedido',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then(m => m.MarcoApp),
    children: [{
      path: '',
      loadComponent: () => import('./modules/compras/pages/seguimiento-pedido/seguimiento-pedido').then(m => m.SeguimientoPedidoPage),
    }],
  },
  {
    path: 'solicitudes-compra',
    canActivate: [authGuard],
    data: { roles: ['SOLICITANTE_AREA', ROL_GENERAL_PRUEBAS] },
    providers: [
      { provide: SOLICITUDES_PERSONALES, useValue: true },
      SolicitudPedidoService, CatalogosService, CatalogoServicioService,
    ],
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then(m => m.MarcoApp),
    children: [
      { path: '', redirectTo: 'mis-solicitudes', pathMatch: 'full' },
      {
        path: 'mis-solicitudes',
        loadComponent: () => import('./modules/compras/pages/bandeja-solicitudes/bandeja-solicitudes').then(m => m.BandejaSolicitudes),
      },
      {
        path: 'nueva',
        loadComponent: () => import('./modules/compras/pages/solicitud-pedido/solicitud-pedido').then(m => m.SolicitudPedido),
      },
    ],
  },
  // Módulos
  {
    path: 'maestros',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['maestros'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    loadChildren: () =>
      import('./modules/maestros/maestros.routes').then((m) => m.MAESTROS_ROUTES),
  },
  {
    path: 'compras',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['compras'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    loadChildren: () =>
      import('./modules/compras/compras.routes').then((m) => m.COMPRAS_ROUTES),
  },
  {
    path: 'inventarios',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['inventarios'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/logistica/pages/dashboard-logistica/dashboard-logistica.component').then(
            (m) => m.DashboardLogisticaComponent
          ),
      },
      // Al poner path: '', Angular leerá directamente:
      // /inventarios/clasificacion
      // /inventarios/kardex
      // /inventarios/auditoria
      // /inventarios/activos
      // tal como están escritos en tu inventario.routes.ts
      {
        path: '',
        loadChildren: () =>
          import('./modules/inventario/inventario.routes').then(
            (m) => m.INVENTARIO_ROUTES,
          ),
      },
      {
        path: 'transporte',
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'viajes' },
          { path: 'viajes', data: { seccion: 'viajes' }, loadComponent: cargarOperacionLogistica },
          { path: 'vehiculos', data: { seccion: 'vehiculos' }, loadComponent: cargarOperacionLogistica },
          { path: 'conductores', data: { seccion: 'conductores' }, loadComponent: cargarOperacionLogistica },
          { path: 'rutas', data: { seccion: 'rutas' }, loadComponent: cargarOperacionLogistica },
        ],
      },
      {
        path: 'cadena-frio',
        data: { seccion: 'camaras' },
        loadComponent: cargarOperacionLogistica,
      },
      {
        path: 'distribucion',
        loadChildren: () =>
          import('./modules/distribucion/distribucion.routes').then((m) => m.DISTRIBUCION_ROUTES),
      },
      // PO.02 Recepción y control de mercadería (Jhonatan)
      { path: 'recepcion', redirectTo: 'recepcion/documental', pathMatch: 'full' },
      {
        path: 'recepcion/:etapa',
        loadComponent: () =>
          import('./modules/logistica/pages/recepcion-mercaderia/recepcion-mercaderia').then(
            (m) => m.RecepcionMercaderia,
          ),
      },
    ],
  },
  {
    path: 'ventas',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['ventas'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/ventas/pages/panel-venta/panel-venta').then((m) => m.PanelVenta),
      },
      {
        path: 'precios/listas',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'precios/promociones',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'pos/nueva',
        loadComponent: () =>
          import('./modules/ventas/pages/nueva-venta/nueva-venta').then((m) => m.NuevaVenta),
      },
      {
        path: 'pos/dia',
        loadComponent: () =>
          import('./modules/ventas/pages/ventas-dia/ventas-dia').then((m) => m.VentasDia),
      },
      {
        path: 'caja/apertura',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'caja/cierre',
        loadComponent: () =>
          import('./modules/ventas/pages/cierre-caja/cierre-caja').then((m) => m.CierreCaja),
      },
      {
        path: 'cpe/emitir',
        loadComponent: () =>
          import('./modules/ventas/pages/emitir-cpe/emitir-cpe').then((m) => m.EmitirCpe),
      },
      {
        path: 'cpe/estado',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'cpe/notas',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'devoluciones/nueva',
        loadComponent: () =>
          import('./modules/ventas/pages/nueva-devolucion/nueva-devolucion').then(
            (m) => m.NuevaDevolucion,
          ),
      },
      {
        path: 'devoluciones/autorizaciones',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'maestros/clientes',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'maestros/productos',
        loadComponent: () =>
          import('./modules/maestros/pages/maestro-productos/maestro-productos').then((m) => m.MaestroProductos),
      },
      {
        path: 'maestros/series',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
    ],
  },
  {
    path: 'crm',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['crm'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/crm/pages/panel-cmr/panel-cmr').then((m) => m.PanelCmr),
      },
      {
        path: 'clientes/ficha',
        loadComponent: () =>
          import('./modules/crm/pages/ficha-cliente/ficha-cliente').then((m) => m.FichaCliente),
      },
      {
        path: 'clientes/fidelizacion',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'reclamos/registrar',
        loadComponent: () =>
          import('./modules/crm/pages/registrar-reclamo/registrar-reclamo').then(
            (m) => m.RegistrarReclamo,
          ),
      },
      {
        path: 'reclamos/bandeja',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'seguimiento/consulta',
        loadComponent: () =>
          import('./modules/crm/pages/consulta-ventas/consulta-ventas').then(
            (m) => m.ConsultaVentas,
          ),
      },
      {
        path: 'seguimiento/historial',
        loadComponent: () =>
          import('./modules/crm/pages/consulta-ventas/consulta-ventas').then(
            (m) => m.ConsultaVentas,
          ),
      },
      {
        path: 'campanas/segmentos',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
      {
        path: 'campanas/lista',
        loadComponent: () =>
          import('./layout/pages/pantalla-base/pantalla-base').then((m) => m.PantallaBase),
      },
    ],
  },
  {
    path: 'contabilidad',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['contabilidad'] },
    loadComponent: () =>
      import('./layout/pages/marco-app/marco-app').then(
        (m) => m.MarcoApp
      ),
    loadChildren: () =>
      import(
        './modules/contabilidad/contabilidad.routes'
      ).then(
        (m) => m.CONTABILIDAD_ROUTES
      ),
  },
  {
    path: 'planeamiento',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['planeamiento'] },
    loadComponent: () => import('./layout/pages/marco-app/marco-app').then((m) => m.MarcoApp),
    loadChildren: () =>
      import('./modules/planeamiento/planeamiento.routes').then((m) => m.PLANEAMIENTO_ROUTES),
  },
  {
    path: 'rrhh',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['rrhh'] },
    loadComponent: () =>
      import('./modules/rrhh/pages/panel-rrhh/panel-rrhh').then((m) => m.PanelRrhh),
  },
  {
    path: 'mantenimiento',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['mantenimiento'] },
    loadComponent: () =>
      import('./modules/mantenimiento/pages/panel-mantenimiento/panel-mantenimiento').then(
        (m) => m.PanelMantenimiento,
      ),
  },
  {
    path: 'reportes',
    canActivate: [authGuard],
    data: { roles: ROLES_MODULO['reportes'] },
    loadComponent: () =>
      import('./modules/reportes/pages/panel-reportes/panel-reportes').then((m) => m.PanelReportes),
  },
];
