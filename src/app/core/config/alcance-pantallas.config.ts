import { ConfiguracionAlcancePantalla } from '../models/seguridad/alcance-pantalla';

export const MATRIZ_ALCANCE_PANTALLAS: ConfiguracionAlcancePantalla[] = [
  // =====================================================
  // SEGURIDAD & MAESTROS (CORPORATIVAS)
  // =====================================================
  {
    prefijo: '/seguridad/usuarios',
    titulo: 'Usuarios y alcance territorial',
    modulo: 'Seguridad',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/maestros/sucursales',
    titulo: 'Maestro de sucursales',
    modulo: 'Maestros',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/maestros/almacenes',
    titulo: 'Maestro de almacenes',
    modulo: 'Maestros',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: true,
    notaAlcance: 'Maestro corporativo con filtro opcional por sucursal.',
  },
  {
    prefijo: '/maestros/productos',
    titulo: 'Catálogo de productos',
    modulo: 'Maestros',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/ventas/maestros/productos',
    titulo: 'Catálogo de productos',
    modulo: 'Ventas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/maestros/proveedores',
    titulo: 'Maestro y precios de proveedores',
    modulo: 'Maestros',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },

  // =====================================================
  // CONTABILIDAD Y FINANZAS — CORPORATIVAS
  // =====================================================
  {
    prefijo: '/contabilidad/ventas-cxc/clientes',
    titulo: 'Clientes',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/contabilidad/contable/plan-cuentas',
    titulo: 'Plan de cuentas',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/contabilidad/contable/parametrizacion',
    titulo: 'Parametrización contable',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/contabilidad/contable/periodos',
    titulo: 'Períodos y cierre contable',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/contabilidad/contable/libros-electronicos',
    titulo: 'Libros electrónicos PLE/SIRE',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
    notaAlcance: 'Los libros electrónicos PLE/SIRE corresponden a nivel RUC/empresa.',
  },
  {
    prefijo: '/contabilidad/configuracion',
    titulo: 'Configuración financiera y bancaria',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/contabilidad/bancos/conciliacion',
    titulo: 'Conciliación bancaria',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
    notaAlcance: 'La conciliación opera sobre cuentas bancarias corporativas.',
  },

  // =====================================================
  // CONTABILIDAD Y FINANZAS — POR_SUCURSAL
  // =====================================================
  {
    prefijo: '/contabilidad/caja/cajas',
    titulo: 'Cajas y sesiones de caja',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/fondo-fijo',
    titulo: 'Fondos fijos, rendiciones y reposiciones',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
    notaAlcance: 'Fondos fijos filtra en Backend por sucursalId; rendiciones se proyecta por fondo activo.',
  },
  {
    prefijo: '/contabilidad/bancos/caja-banco',
    titulo: 'Operaciones caja-banco',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/ventas-cxc/cobranzas/nueva',
    titulo: 'Registrar cobranza',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/cuentas-por-pagar/programar',
    titulo: 'Programar pago CxP',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },

  // =====================================================
  // CONTABILIDAD Y FINANZAS — LOCAL_O_CONSOLIDADA
  // =====================================================
  {
    prefijo: '/contabilidad/ventas-cxc/ventas',
    titulo: 'Ventas',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/ventas-cxc/comprobantes',
    titulo: 'Comprobantes de venta',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/ventas-cxc/cuentas-por-cobrar',
    titulo: 'Cuentas por cobrar (CxC)',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/ventas-cxc/cobranzas',
    titulo: 'Cobranzas de clientes',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/cuentas-por-pagar/comprobantes',
    titulo: 'Comprobantes de proveedor',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'El Backend aplica alcance territorial del usuario pero aún no admite ?sucursalId en este listado.',
  },
  {
    prefijo: '/contabilidad/cuentas-por-pagar/cuentas',
    titulo: 'Cuentas por pagar (CxP)',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'El Backend aplica alcance territorial del usuario pero aún no admite ?sucursalId en este listado.',
  },
  {
    prefijo: '/contabilidad/cuentas-por-pagar/programaciones',
    titulo: 'Programaciones de pago',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'El Backend aplica alcance territorial del usuario pero aún no admite ?sucursalId en este listado.',
  },
  {
    prefijo: '/contabilidad/cuentas-por-pagar',
    titulo: 'Cuentas por pagar',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/contabilidad/pagos',
    titulo: 'Autorizaciones, órdenes y pagos a proveedores',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'El Backend aplica alcance territorial implícito del usuario; pendiente soporte ?sucursalId.',
  },
  {
    prefijo: '/contabilidad/tesoreria',
    titulo: 'Tesorería (ingresos y egresos)',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/bancos/movimientos',
    titulo: 'Movimientos bancarios',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'Pendiente soporte ?sucursalId en GET /api/movimientos-bancarios.',
  },
  {
    prefijo: '/contabilidad/bancos/transferencias',
    titulo: 'Transferencias bancarias',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'Pendiente soporte ?sucursalId en GET /api/transferencias-bancarias; filtrado local por origen/destino.',
  },
  {
    prefijo: '/contabilidad/bancos/comisiones',
    titulo: 'Comisiones bancarias',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'Pendiente soporte ?sucursalId en GET /api/comisiones-bancarias.',
  },
  {
    prefijo: '/contabilidad/contable/asientos',
    titulo: 'Asientos contables',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/operaciones-venta',
    titulo: 'Contabilización de ventas',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/operaciones-tesoreria',
    titulo: 'Contabilización de tesorería',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/libro-diario',
    titulo: 'Libro diario',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/libro-mayor',
    titulo: 'Libro mayor',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/balance-comprobacion',
    titulo: 'Balance de comprobación',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/estados-financieros',
    titulo: 'Estados financieros',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/estado-situacion-financiera',
    titulo: 'Estado de situación financiera',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/estado-resultados',
    titulo: 'Estado de resultados',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/flujo-efectivo',
    titulo: 'Flujo de efectivo',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/activos-fijos',
    titulo: 'Activos fijos contables y depreciación',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'Depreciación masiva/simulación admite sucursalId; pendientes de capitalización aplica alcance en Backend y proyección local por almacenes.',
  },
  {
    prefijo: '/contabilidad/contable/notas-credito-debito',
    titulo: 'Notas de crédito y débito',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/liquidacion-igv',
    titulo: 'Liquidación mensual de IGV',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad/contable/detracciones',
    titulo: 'Detracciones SPOT',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/contabilidad',
    titulo: 'Panel de Contabilidad y Finanzas',
    modulo: 'Contabilidad y Finanzas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: true,
  },

  // =====================================================
  // COMPRAS
  // =====================================================
  {
    prefijo: '/compras/solicitudes/nueva',
    titulo: 'Nueva solicitud de pedido',
    modulo: 'Compras',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/solicitudes-compra/nueva',
    titulo: 'Nueva solicitud de compra',
    modulo: 'Compras',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/solicitudes-compra/mis-solicitudes',
    titulo: 'Mis solicitudes de compra',
    modulo: 'Compras',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
    notaAlcance: 'Pendiente soporte ?sucursalId en GET /api/solicitudes-area.',
  },
  {
    prefijo: '/compras/cotizaciones',
    titulo: 'Cotizaciones y cuadro comparativo',
    modulo: 'Compras',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/compras/solicitudes/bandeja',
    titulo: 'Bandeja de solicitudes de pedido',
    modulo: 'Compras',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'El Backend filtra por alcance del usuario; pendiente parámetro explícito ?sucursalId.',
  },
  {
    prefijo: '/compras/solicitudes/autorizacion',
    titulo: 'Autorización de solicitudes',
    modulo: 'Compras',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/compras/ordenes',
    titulo: 'Órdenes de compra',
    modulo: 'Compras',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
    notaAlcance: 'Pendiente soporte de filtro sucursalId y alcance territorial en GET /api/ordenes-compra.',
  },
  {
    prefijo: '/seguimiento-pedido',
    titulo: 'Seguimiento de pedidos',
    modulo: 'Compras',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },

  // =====================================================
  // INVENTARIOS, LOGÍSTICA Y DISTRIBUCIÓN
  // =====================================================
  {
    prefijo: '/inventarios/clasificacion',
    titulo: 'Ubicación de mercadería ingresada',
    modulo: 'Inventarios y Logística',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/inventarios/kardex',
    titulo: 'Kardex y control de inventario',
    modulo: 'Inventarios y Logística',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
    notaAlcance: 'Filtra por almacenes reales de la sucursal activa.',
  },
  {
    prefijo: '/inventarios/auditoria',
    titulo: 'Auditoría física y mermas',
    modulo: 'Inventarios y Logística',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/inventarios/activos',
    titulo: 'Activos fijos operativos',
    modulo: 'Inventarios y Logística',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/inventarios/reposicion',
    titulo: 'Stock y pedidos de reposición',
    modulo: 'Inventarios y Logística',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: true,
  },
  {
    prefijo: '/inventarios/recepcion',
    titulo: 'Recepción y control de mercadería',
    modulo: 'Inventarios y Logística',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
    notaAlcance: 'El Backend aplica alcance territorial implícito y la bandeja filtra por la sucursal activa.',
  },
  {
    prefijo: '/inventarios/transporte',
    titulo: 'Gestión de transporte y flota',
    modulo: 'Inventarios y Logística',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/inventarios/cadena-frio',
    titulo: 'Cadena de frío',
    modulo: 'Inventarios y Logística',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/inventarios/distribucion',
    titulo: 'Distribución CEDI y tiendas',
    modulo: 'Inventarios y Logística',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/inventarios',
    titulo: 'Panel de Inventarios y Logística',
    modulo: 'Inventarios y Logística',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },

  // =====================================================
  // PLANEAMIENTO Y DEMANDA
  // =====================================================
  {
    prefijo: '/planeamiento/necesidades-reposicion',
    titulo: 'Necesidades netas de reposición',
    modulo: 'Planeamiento y Demanda',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/planeamiento/ordenes-reposicion',
    titulo: 'Órdenes de reposición',
    modulo: 'Planeamiento y Demanda',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/planeamiento',
    titulo: 'Planeamiento y Demanda',
    modulo: 'Planeamiento y Demanda',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },

  // =====================================================
  // VENTAS POS, CRM Y MÓDULOS GENERALES
  // =====================================================
  {
    prefijo: '/ventas/pos',
    titulo: 'Punto de venta (POS)',
    modulo: 'Ventas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/ventas/caja',
    titulo: 'Caja POS',
    modulo: 'Ventas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/ventas/cpe',
    titulo: 'Comprobantes electrónicos',
    modulo: 'Ventas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/ventas/devoluciones',
    titulo: 'Devoluciones',
    modulo: 'Ventas',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/ventas',
    titulo: 'Panel de Ventas',
    modulo: 'Ventas',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/crm/clientes/ficha',
    titulo: 'Ficha de cliente',
    modulo: 'Atención al Cliente',
    alcance: 'CORPORATIVA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/crm/reclamos/registrar',
    titulo: 'Registrar reclamo',
    modulo: 'Atención al Cliente',
    alcance: 'POR_SUCURSAL',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/crm',
    titulo: 'Atención al Cliente (CRM)',
    modulo: 'Atención al Cliente',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/rrhh',
    titulo: 'Recursos Humanos',
    modulo: 'Recursos Humanos',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/mantenimiento',
    titulo: 'Mantenimiento de Activos',
    modulo: 'Mantenimiento de Activos',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
  {
    prefijo: '/reportes',
    titulo: 'Reportes gerenciales',
    modulo: 'Reportes',
    alcance: 'LOCAL_O_CONSOLIDADA',
    filtroBackendSoportado: false,
  },
];

const CONFIG_POR_DEFECTO: ConfiguracionAlcancePantalla = {
  prefijo: '/',
  titulo: 'ERP OneMass',
  modulo: 'General',
  alcance: 'CORPORATIVA',
  filtroBackendSoportado: false,
};

export function resolverAlcancePantalla(url: string): ConfiguracionAlcancePantalla {
  const rutaLimpia = (url || '/').split('?')[0].split('#')[0] || '/';
  let mejor: ConfiguracionAlcancePantalla | null = null;

  for (const cfg of MATRIZ_ALCANCE_PANTALLAS) {
    if (
      rutaLimpia === cfg.prefijo ||
      rutaLimpia.startsWith(`${cfg.prefijo}/`)
    ) {
      if (!mejor || cfg.prefijo.length > mejor.prefijo.length) {
        mejor = cfg;
      }
    }
  }

  return mejor ?? CONFIG_POR_DEFECTO;
}
