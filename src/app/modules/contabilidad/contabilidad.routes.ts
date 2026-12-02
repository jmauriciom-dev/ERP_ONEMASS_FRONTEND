import { Routes } from '@angular/router';
import {
  MATRIZ_ACCESO_FASE4A,
  MATRIZ_ACCESO_FASE4B,
  MATRIZ_ACCESO_FASE4C,
  MATRIZ_ACCESO_FASE4D,
  MATRIZ_ACCESO_FASE5A,
  MATRIZ_ACCESO_FASE5B,
  MATRIZ_ACCESO_FASE5C,
  MATRIZ_ACCESO_FASE5D,
  MATRIZ_ACCESO_FASE5E,
} from '../../core/config/acceso.config';
import { roleGuard } from '../../core/guards/role.guard';

const cargarPantallaBase = () =>
  import('../../layout/pages/pantalla-base/pantalla-base').then(m => m.PantallaBase);

export const CONTABILIDAD_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/panel-contabilidad/panel-contabilidad').then(m => m.PanelContabilidad),
  },

  // =====================================================
  // CUENTAS POR PAGAR
  // =====================================================
  {
    path: 'cuentas-por-pagar/comprobantes',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'OPERADOR_RECEPCION',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/comprobantes-proveedor/comprobantes-proveedor').then(
        m => m.ComprobantesProveedor,
      ),
  },
  {
    path: 'cuentas-por-pagar/validaciones',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'cuentas-por-pagar/facturas/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'OPERADOR_RECEPCION',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/factura-recibida-detalle/factura-recibida-detalle').then(
        m => m.FacturaRecibidaDetalle,
      ),
  },
  {
    path: 'cuentas-por-pagar/validaciones/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/validacion-tres-vias/validacion-tres-vias').then(
        m => m.ValidacionTresVias,
      ),
  },
  {
    path: 'cuentas-por-pagar/cuentas',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/cuentas-por-pagar-lista/cuentas-por-pagar-lista').then(
        m => m.CuentasPorPagarLista,
      ),
  },
  {
    path: 'cuentas-por-pagar/cuentas/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/cuenta-por-pagar-detalle/cuenta-por-pagar-detalle').then(
        m => m.CuentaPorPagarDetalle,
      ),
  },
  {
    path: 'cuentas-por-pagar/programaciones',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/programaciones-pago-lista/programaciones-pago-lista').then(
        m => m.ProgramacionesPagoLista,
      ),
  },
  {
    path: 'cuentas-por-pagar/programaciones/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/programacion-pago-detalle/programacion-pago-detalle').then(
        m => m.ProgramacionPagoDetalle,
      ),
  },
  {
    path: 'cuentas-por-pagar/programar/:cuentaPorPagarId',
    canActivate: [roleGuard],
    data: {
      roles: ['PROGRAMADOR_PAGOS'],
      requiereEscritura: true,
    },
    loadComponent: () =>
      import('./pages/programar-pago/programar-pago').then(m => m.ProgramarPago),
  },
  {
    path: 'cuentas-por-pagar/seguimiento',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXP',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: cargarPantallaBase,
  },

  // =====================================================
  // COSTOS Y VALORIZACIÓN
  // =====================================================
  {
    path: 'costos/adquisicion',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'costos/kardex-valorizado',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },

  // =====================================================
  // TESORERÍA, CAJA, FONDO FIJO Y BANCOS (FASE 3)
  // =====================================================
  {
    path: 'tesoreria/ingresos',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_INGRESOS',
        'EJECUTOR_TESORERIA',
        'CAJERO_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/ingresos-tesoreria/ingresos-tesoreria').then(
        m => m.IngresosTesoreria,
      ),
  },
  {
    path: 'tesoreria/solicitudes-egreso',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_EGRESOS',
        'SOLICITANTE_AREA',
        'APROBADOR_EGRESOS',
        'AUTORIZADOR_PAGOS',
        'JEFATURA_AREA',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/solicitudes-egreso/solicitudes-egreso').then(
        m => m.SolicitudesEgreso,
      ),
  },
  {
    path: 'tesoreria/aprobaciones-egreso',
    canActivate: [roleGuard],
    data: {
      roles: [
        'APROBADOR_EGRESOS',
        'AUTORIZADOR_PAGOS',
        'JEFATURA_AREA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/aprobaciones-egreso/aprobaciones-egreso').then(
        m => m.AprobacionesEgreso,
      ),
  },
  {
    path: 'tesoreria/egresos',
    canActivate: [roleGuard],
    data: {
      roles: [
        'EJECUTOR_TESORERIA',
        'CAJERO_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/egresos-tesoreria/egresos-tesoreria').then(
        m => m.EgresosTesoreria,
      ),
  },
  {
    path: 'caja/cajas',
    canActivate: [roleGuard],
    data: {
      roles: [
        'CAJERO_TESORERIA',
        'EJECUTOR_TESORERIA',
        'GESTOR_MAESTROS',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/cajas-operacion/cajas-operacion').then(m => m.CajasOperacion),
  },
  {
    path: 'caja/cajas/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'CAJERO_TESORERIA',
        'EJECUTOR_TESORERIA',
        'GESTOR_MAESTROS',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/cajas-operacion/cajas-operacion').then(m => m.CajasOperacion),
  },
  {
    path: 'fondo-fijo/fondos',
    canActivate: [roleGuard],
    data: {
      tab: 'fondos',
      roles: [
        'RESPONSABLE_FONDO_FIJO',
        'CAJERO_TESORERIA',
        'EJECUTOR_TESORERIA',
        'APROBADOR_EGRESOS',
        'JEFATURA_AREA',
        'GESTOR_MAESTROS',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/fondos-fijos/fondos-fijos').then(m => m.FondosFijos),
  },
  {
    path: 'fondo-fijo/rendiciones',
    canActivate: [roleGuard],
    data: {
      tab: 'rendiciones',
      roles: [
        'RESPONSABLE_FONDO_FIJO',
        'APROBADOR_EGRESOS',
        'JEFATURA_AREA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/fondos-fijos/fondos-fijos').then(m => m.FondosFijos),
  },
  {
    path: 'fondo-fijo/reposiciones',
    canActivate: [roleGuard],
    data: {
      tab: 'reposiciones',
      roles: [
        'EJECUTOR_TESORERIA',
        'CAJERO_TESORERIA',
        'RESPONSABLE_FONDO_FIJO',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/fondos-fijos/fondos-fijos').then(m => m.FondosFijos),
  },
  {
    path: 'bancos/movimientos',
    canActivate: [roleGuard],
    data: {
      roles: [
        'EJECUTOR_TESORERIA',
        'CAJERO_TESORERIA',
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'ANALISTA_INGRESOS',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/movimientos-bancarios/movimientos-bancarios').then(
        m => m.MovimientosBancarios,
      ),
  },
  {
    path: 'bancos/transferencias',
    canActivate: [roleGuard],
    data: {
      roles: [
        'PROGRAMADOR_PAGOS',
        'AUTORIZADOR_PAGOS',
        'APROBADOR_EGRESOS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/transferencias-bancarias/transferencias-bancarias').then(
        m => m.TransferenciasBancarias,
      ),
  },
  {
    path: 'bancos/caja-banco',
    canActivate: [roleGuard],
    data: {
      roles: [
        'CAJERO_TESORERIA',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/operaciones-caja-banco/operaciones-caja-banco').then(
        m => m.OperacionesCajaBanco,
      ),
  },
  {
    path: 'bancos/comisiones',
    canActivate: [roleGuard],
    data: {
      roles: [
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'CONTADOR_GENERAL',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase3/comisiones-bancarias/comisiones-bancarias').then(
        m => m.ComisionesBancarias,
      ),
  },
  {
    path: 'bancos/conciliacion',
    canActivate: [roleGuard],
    data: {
      roles: [...MATRIZ_ACCESO_FASE4A.CONCILIACION_LECTURA],
    },
    loadComponent: () =>
      import('./pages/fase4/conciliacion-bancaria/conciliacion-bancaria-lista/conciliacion-bancaria-lista').then(
        m => m.ConciliacionBancariaLista,
      ),
  },
  {
    path: 'bancos/conciliacion/:id',
    canActivate: [roleGuard],
    data: {
      roles: [...MATRIZ_ACCESO_FASE4A.CONCILIACION_LECTURA],
    },
    loadComponent: () =>
      import('./pages/fase4/conciliacion-bancaria/conciliacion-bancaria-detalle/conciliacion-bancaria-detalle').then(
        m => m.ConciliacionBancariaDetalle,
      ),
  },

  // =====================================================
  // CONTABILIDAD
  // =====================================================
  {
    path: 'contable/plan-cuentas',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/maestros-contables/maestros-contables').then(
        m => m.MaestrosContables,
      ),
  },
  {
    path: 'contable/periodos',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4C.PERIODOS_LECTURA },
    loadComponent: () =>
      import('./pages/fase4/periodos-cierre/periodos-cierre-bandeja/periodos-cierre-bandeja').then(
        m => m.PeriodosCierreBandeja,
      ),
  },
  {
    path: 'contable/parametrizacion',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/maestros-contables/maestros-contables').then(
        m => m.MaestrosContables,
      ),
  },
  {
    path: 'contable/asientos',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4B.ASIENTOS_LECTURA },
    loadComponent: () =>
      import('./pages/fase4/asientos-manuales/asientos-bandeja/asientos-bandeja').then(
        m => m.AsientosBandeja,
      ),
  },
  {
    path: 'contable/asientos/:id',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4B.ASIENTOS_LECTURA },
    loadComponent: () =>
      import('./pages/fase4/asientos-manuales/asientos-bandeja/asientos-bandeja').then(
        m => m.AsientosBandeja,
      ),
  },
  {
    path: 'contable/operaciones-venta',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/fase2/operaciones-contables-fase2/operaciones-contables-fase2').then(
        m => m.OperacionesContablesFase2,
      ),
  },
  {
    path: 'contable/operaciones-tesoreria',
    canActivate: [roleGuard],
    data: { roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/fase3/operaciones-contables-fase3/operaciones-contables-fase3').then(
        m => m.OperacionesContablesFase3,
      ),
  },
  {
    path: 'contable/estados-financieros',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4D.ESTADOS_FINANCIEROS_LECTURA, reporte: 'situacion-financiera' },
    loadComponent: () =>
      import('./pages/fase4/estados-financieros/estados-financieros-page/estados-financieros-page').then(
        m => m.EstadosFinancierosPage,
      ),
  },
  {
    path: 'contable/estado-situacion-financiera',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4D.ESTADOS_FINANCIEROS_LECTURA, reporte: 'situacion-financiera' },
    loadComponent: () =>
      import('./pages/fase4/estados-financieros/estados-financieros-page/estados-financieros-page').then(
        m => m.EstadosFinancierosPage,
      ),
  },
  {
    path: 'contable/estado-resultados',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4D.ESTADOS_FINANCIEROS_LECTURA, reporte: 'estado-resultados' },
    loadComponent: () =>
      import('./pages/fase4/estados-financieros/estados-financieros-page/estados-financieros-page').then(
        m => m.EstadosFinancierosPage,
      ),
  },
  {
    path: 'contable/flujo-efectivo',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE4D.ESTADOS_FINANCIEROS_LECTURA, reporte: 'flujo-efectivo' },
    loadComponent: () =>
      import('./pages/fase4/estados-financieros/estados-financieros-page/estados-financieros-page').then(
        m => m.EstadosFinancierosPage,
      ),
  },
  {
    path: 'contable/activos-fijos',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE5A.ACTIVOS_LECTURA },
    loadComponent: () =>
      import('./pages/fase5/activos-fijos/activos-fijos-contables-page/activos-fijos-contables-page').then(
        m => m.ActivosFijosContablesPage,
      ),
  },
  {
    path: 'contable/notas-credito-debito',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE5B.NOTAS_LECTURA },
    loadComponent: () =>
      import('./pages/fase5/notas-credito-debito/notas-credito-debito-page/notas-credito-debito-page').then(
        m => m.NotasCreditoDebitoPage,
      ),
  },
  {
    path: 'contable/liquidacion-igv',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE5C.IGV_LECTURA },
    loadComponent: () =>
      import('./pages/fase5/liquidacion-igv/liquidacion-igv-page/liquidacion-igv-page').then(
        m => m.LiquidacionIgvPage,
      ),
  },
  {
    path: 'contable/detracciones',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE5D.DETRACCIONES_LECTURA },
    loadComponent: () =>
      import('./pages/fase5/detracciones/detracciones-page/detracciones-page').then(
        m => m.DetraccionesPage,
      ),
  },
  {
    path: 'contable/libros-electronicos',
    canActivate: [roleGuard],
    data: { roles: MATRIZ_ACCESO_FASE5E.LIBROS_ELECTRONICOS_LECTURA },
    loadComponent: () =>
      import('./pages/fase5/libros-electronicos/libros-electronicos-page/libros-electronicos-page').then(
        m => m.LibrosElectronicosPage,
      ),
  },
  {
    path: 'contable/libro-diario',
    canActivate: [roleGuard],
    data: {
      roles: [
        'CONTADOR',
        'CONTADOR_GENERAL',
        'ANALISTA_CXP',
        'ANALISTA_CXC',
        'EJECUTOR_TESORERIA',
        'ANALISTA_INGRESOS',
        'ANALISTA_EGRESOS',
        'CAJERO_TESORERIA',
        'RESPONSABLE_FONDO_FIJO',
        'APROBADOR_EGRESOS',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/libro-diario/libro-diario').then(m => m.LibroDiario),
  },
  {
    path: 'contable/libro-mayor',
    canActivate: [roleGuard],
    data: {
      roles: [
        'CONTADOR',
        'CONTADOR_GENERAL',
        'ANALISTA_CXP',
        'ANALISTA_CXC',
        'EJECUTOR_TESORERIA',
        'ANALISTA_INGRESOS',
        'ANALISTA_EGRESOS',
        'CAJERO_TESORERIA',
        'RESPONSABLE_FONDO_FIJO',
        'APROBADOR_EGRESOS',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/libro-mayor/libro-mayor').then(m => m.LibroMayor),
  },
  {
    path: 'contable/balance-comprobacion',
    canActivate: [roleGuard],
    data: {
      roles: [
        'CONTADOR',
        'CONTADOR_GENERAL',
        'ANALISTA_CXP',
        'ANALISTA_CXC',
        'EJECUTOR_TESORERIA',
        'ANALISTA_INGRESOS',
        'ANALISTA_EGRESOS',
        'CAJERO_TESORERIA',
        'RESPONSABLE_FONDO_FIJO',
        'APROBADOR_EGRESOS',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/balance-comprobacion/balance-comprobacion').then(
        m => m.BalanceComprobacion,
      ),
  },

  // =====================================================
  // VENTAS Y CUENTAS POR COBRAR (FASE 2)
  // =====================================================
  {
    path: 'ventas-cxc/clientes',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXC',
        'VENDEDOR_CAJERO',
        'GESTOR_MAESTROS',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/clientes/clientes-fase2').then(m => m.ClientesFase2),
  },
  {
    path: 'ventas-cxc/ventas',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXC',
        'VENDEDOR_CAJERO',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/ventas/ventas-fase2').then(m => m.VentasFase2),
  },
  {
    path: 'ventas-cxc/ventas/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXC',
        'VENDEDOR_CAJERO',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/venta-detalle/venta-detalle-fase2').then(
        m => m.VentaDetalleFase2,
      ),
  },
  {
    path: 'ventas-cxc/comprobantes',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXC',
        'VENDEDOR_CAJERO',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/comprobantes-venta/comprobantes-venta').then(
        m => m.ComprobantesVenta,
      ),
  },
  {
    path: 'ventas-cxc/comprobantes/:id',
    canActivate: [roleGuard],
    data: {
      roles: [
        'ANALISTA_CXC',
        'VENDEDOR_CAJERO',
        'EJECUTOR_TESORERIA',
        'CONTADOR',
        'AUDITOR',
        'GERENCIA',
      ],
    },
    loadComponent: () =>
      import('./pages/fase2/comprobante-venta-detalle/comprobante-venta-detalle').then(
        m => m.ComprobanteVentaDetalle,
      ),
  },
  {
    path: 'ventas-cxc/cuentas-por-cobrar',
    canActivate: [roleGuard],
    data: {
      roles: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/fase2/cuentas-por-cobrar-lista/cuentas-por-cobrar-lista').then(
        m => m.CuentasPorCobrarLista,
      ),
  },
  {
    path: 'ventas-cxc/cuentas-por-cobrar/:id',
    canActivate: [roleGuard],
    data: {
      roles: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/fase2/cuenta-por-cobrar-detalle/cuenta-por-cobrar-detalle').then(
        m => m.CuentaPorCobrarDetalle,
      ),
  },
  {
    path: 'ventas-cxc/cobranzas',
    canActivate: [roleGuard],
    data: {
      roles: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/fase2/cobranzas-lista/cobranzas-lista').then(
        m => m.CobranzasLista,
      ),
  },
  {
    path: 'ventas-cxc/cobranzas/nueva',
    canActivate: [roleGuard],
    data: {
      roles: ['ANALISTA_CXC'],
      requiereEscritura: true,
    },
    loadComponent: () =>
      import('./pages/fase2/registrar-cobranza/registrar-cobranza').then(
        m => m.RegistrarCobranza,
      ),
  },
  {
    path: 'ventas-cxc/cobranzas/:id',
    canActivate: [roleGuard],
    data: {
      roles: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/fase2/cobranza-detalle/cobranza-detalle').then(
        m => m.CobranzaDetalle,
      ),
  },

  // =====================================================
  // PAGOS
  // =====================================================
  {
    path: 'pagos/autorizaciones',
    canActivate: [roleGuard],
    data: { roles: ['AUTORIZADOR_PAGOS', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/autorizaciones-pago/autorizaciones-pago').then(
        m => m.AutorizacionesPago,
      ),
  },
  {
    path: 'pagos/ordenes',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/ordenes-pago/ordenes-pago').then(m => m.OrdenesPago),
  },
  {
    path: 'pagos/respuestas',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/ordenes-pago/ordenes-pago').then(m => m.OrdenesPago),
  },
  {
    path: 'pagos/proveedores',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/pagos-proveedor/pagos-proveedor').then(
        m => m.PagosProveedor,
      ),
  },
  {
    path: 'pagos/aplicaciones',
    canActivate: [roleGuard],
    data: { roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'] },
    loadComponent: () =>
      import('./pages/pagos-proveedor/pagos-proveedor').then(
        m => m.PagosProveedor,
      ),
  },

  // =====================================================
  // CONFIGURACIÓN FINANCIERA (MAESTROS)
  // =====================================================
  {
    path: 'configuracion/entidades-bancarias',
    canActivate: [roleGuard],
    data: {
      roles: ['GESTOR_MAESTROS', 'CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/maestros-bancarios/maestros-bancarios').then(
        m => m.MaestrosBancarios,
      ),
  },
  {
    path: 'configuracion/cuentas-bancarias',
    canActivate: [roleGuard],
    data: {
      roles: ['GESTOR_MAESTROS', 'CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
    },
    loadComponent: () =>
      import('./pages/maestros-bancarios/maestros-bancarios').then(
        m => m.MaestrosBancarios,
      ),
  },
  {
    path: 'configuracion/monedas',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/tipos-cambio',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/tipos-comprobante',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/condiciones-pago',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/centros-costo',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/motivos-bloqueo',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },
  {
    path: 'configuracion/motivos-rechazo',
    canActivate: [roleGuard],
    data: { roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'] },
    loadComponent: cargarPantallaBase,
  },

  // =====================================================
  // RUTA NO ENCONTRADA
  // =====================================================
  {
    path: '**',
    redirectTo: '',
  },
];
