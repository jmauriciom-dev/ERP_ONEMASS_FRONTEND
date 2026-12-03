// ================================
// MENÚ DEL ERP (una sola fuente)
// ================================

// Una opción = una pantalla (ej. "Nueva venta")
export interface OpcionMenu {
  nombre: string;
  ruta: string;
  proceso?: string; // código del proceso que la justifica
  roles?: string[];
}

// Un grupo = un desplegable de la barra morada (ej. "Caja")
export interface GrupoMenu {
  nombre: string;
  opciones: OpcionMenu[];
}

// Una app = un módulo del lanzador (ej. "Ventas")
export interface AppMenu {
  nombre: string;
  ruta: string;
  grupos: GrupoMenu[];
}

export const MENU: AppMenu[] = [
  {
    nombre: 'Seguridad y usuarios',
    ruta: '/seguridad',
    grupos: [{ nombre: 'Administración', opciones: [{ nombre: 'Usuarios y roles', ruta: '/seguridad/usuarios' }] }],
  },
  {
    nombre: 'Maestros',
    ruta: '/maestros',
    grupos: [
      {
        nombre: 'Estructura organizacional',
        opciones: [
          {
            nombre: 'Sucursales',
            ruta: '/maestros/sucursales',
            roles: [
              'ADMIN_ERP',
              'GESTOR_MAESTROS',
              'ANALISTA_COMPRAS',
              'OPERADOR_RECEPCION',
              'CONTROL_INVENTARIO',
              'COORDINADOR_DISTRIBUCION',
              'ANALISTA_PLANEAMIENTO',
              'AUDITOR',
              'GERENCIA',
            ],
          },
          {
            nombre: 'Almacenes',
            ruta: '/maestros/almacenes',
            roles: [
              'GESTOR_MAESTROS',
              'SOLICITANTE_AREA',
              'JEFATURA_AREA',
              'ANALISTA_COMPRAS',
              'COMITE_COMPRAS',
              'OPERADOR_RECEPCION',
              'INSPECTOR_CALIDAD',
              'CONTROL_INVENTARIO',
              'CONTROL_PATRIMONIAL',
              'OPERADOR_TIENDA',
              'COORDINADOR_DISTRIBUCION',
              'OPERARIO_CEDI',
              'CONDUCTOR',
              'ANALISTA_PLANEAMIENTO',
              'AUDITOR',
              'GERENCIA',
            ],
          },
        ],
      },
      {
        nombre: 'Catálogos',
        opciones: [
          {
            nombre: 'Productos y servicios',
            ruta: '/maestros/productos',
            roles: [
              'GESTOR_MAESTROS',
              'SOLICITANTE_AREA',
              'JEFATURA_AREA',
              'ANALISTA_COMPRAS',
              'COMITE_COMPRAS',
              'OPERADOR_RECEPCION',
              'INSPECTOR_CALIDAD',
              'CONTROL_INVENTARIO',
              'CONTROL_PATRIMONIAL',
              'OPERADOR_TIENDA',
              'COORDINADOR_DISTRIBUCION',
              'OPERARIO_CEDI',
              'CONDUCTOR',
              'ANALISTA_PLANEAMIENTO',
            ],
          },
          {
            nombre: 'Proveedores',
            ruta: '/maestros/proveedores',
            roles: [
              'GESTOR_MAESTROS',
              'SOLICITANTE_AREA',
              'JEFATURA_AREA',
              'ANALISTA_COMPRAS',
              'COMITE_COMPRAS',
              'ANALISTA_CXP',
              'OPERADOR_RECEPCION',
              'EJECUTOR_TESORERIA',
              'CONTADOR',
              'CONTADOR_GENERAL',
              'AUDITOR',
              'GERENCIA',
            ],
          },
        ],
      },
    ],
  },
  {
    nombre: 'Compras y Abastecimiento',
    ruta: '/compras',
    grupos: [
      {
        nombre: 'Solicitudes',
        opciones: [
          { nombre: 'Bandeja de solicitudes', ruta: '/compras/solicitudes/bandeja' },
          { nombre: 'Solicitud de pedido', ruta: '/compras/solicitudes/nueva', roles: ['SOLICITANTE_AREA'] },
          { nombre: 'Autorización', ruta: '/compras/solicitudes/autorizacion', roles: ['JEFATURA_AREA'] },
        ],
      },
      {
        nombre: 'Cotizaciones',
        opciones: [
          { nombre: 'Consolidación', ruta: '/compras/cotizaciones/consolidacion', roles: ['ANALISTA_COMPRAS'] },
          { nombre: 'Registro', ruta: '/compras/cotizaciones/registro', roles: ['ANALISTA_COMPRAS'] },
          { nombre: 'Cuadro comparativo', ruta: '/compras/cotizaciones/comparativo', roles: ['ANALISTA_COMPRAS', 'COMITE_COMPRAS'] },
        ],
      },
      {
        nombre: 'Órdenes de compra',
        opciones: [
          { nombre: 'Bandeja de órdenes', ruta: '/compras/ordenes/bandeja', roles: ['ANALISTA_COMPRAS', 'JEFATURA_AREA'] },
          { nombre: 'Generar orden', ruta: '/compras/ordenes/emision', roles: ['ANALISTA_COMPRAS'] },
        ],
      },
    ],
  },
  {
      nombre: 'Inventarios y Logística',
      ruta: '/inventarios',
      grupos: [
        {
          nombre: 'Recepción de mercadería',
          opciones: [
            {
              nombre: 'Órdenes por recibir y recepciones',
              ruta: '/inventarios/recepcion/documental',
              proceso: 'PO.02.01',
              roles: ['OPERADOR_RECEPCION', 'INSPECTOR_CALIDAD', 'CONTROL_INVENTARIO', 'CONTROL_PATRIMONIAL'],
            },
          ],
        },
        {
          nombre: 'Gestión de Inventarios',
          opciones: [
            {
              nombre: 'Clasificación y Ubicación',
              ruta: '/inventarios/clasificacion',
              proceso: 'PO.03', roles: ['CONTROL_INVENTARIO']
            },
            {
              nombre: 'Monitor de Kardex',
              ruta: '/inventarios/kardex',
              proceso: 'PO.03', roles: ['CONTROL_INVENTARIO', 'OPERADOR_RECEPCION']
            },
            {
              nombre: 'Auditoría y Mermas',
              ruta: '/inventarios/auditoria',
              proceso: 'PO.03', roles: ['CONTROL_INVENTARIO']
            },
            {
              nombre: 'Control de Activos Fijos',
              ruta: '/inventarios/activos',
              proceso: 'PO.03', roles: ['CONTROL_PATRIMONIAL']
            },
            {
              nombre: 'Stock y Reposición',
              ruta: '/inventarios/reposicion',
              proceso: 'PO.03', roles: ['CONTROL_INVENTARIO']
            },
          ],
        },
      {
        nombre: 'Transporte',
        opciones: [
          { nombre: 'Gestión de viajes', ruta: '/inventarios/transporte/viajes', roles: ['OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'] },
          { nombre: 'Registro de vehículos', ruta: '/inventarios/transporte/vehiculos', roles: ['COORDINADOR_DISTRIBUCION'] },
          { nombre: 'Registro de conductores', ruta: '/inventarios/transporte/conductores', roles: ['COORDINADOR_DISTRIBUCION'] },
          { nombre: 'Registro de rutas', ruta: '/inventarios/transporte/rutas', roles: ['COORDINADOR_DISTRIBUCION'] },
        ],
      },
      {
        nombre: 'Cadena de frío',
        opciones: [{ nombre: 'Cámaras, lecturas y alertas', ruta: '/inventarios/cadena-frio', roles: ['CONTROL_INVENTARIO', 'OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'] }],
      },
      {
        nombre: 'Distribución',
        opciones: [
          { nombre: 'Panel de distribución', ruta: '/inventarios/distribucion', proceso: 'PO.01', roles: ['OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'] },
          {
            nombre: 'Pedido de reposición',
            ruta: '/inventarios/distribucion/pedidos/nuevo',
            proceso: 'PO.01',
            roles: ['OPERADOR_TIENDA'],
          },
          {
            nombre: 'Validación de stock',
            ruta: '/inventarios/distribucion/pedidos/validacion',
            proceso: 'PO.01',
            roles: ['COORDINADOR_DISTRIBUCION'],
          },
          {
            nombre: 'Hoja de picking',
            ruta: '/inventarios/distribucion/picking/hoja',
            proceso: 'PO.01',
            roles: ['OPERARIO_CEDI'],
          },
          {
            nombre: 'Empaque y verificación',
            ruta: '/inventarios/distribucion/picking/packing',
            proceso: 'PO.01',
            roles: ['OPERARIO_CEDI', 'COORDINADOR_DISTRIBUCION'],
          },
          {
            nombre: 'Guía de remisión',
            ruta: '/inventarios/distribucion/despacho/guia',
            proceso: 'PO.01',
            roles: ['COORDINADOR_DISTRIBUCION'],
          },
          {
            nombre: 'Despacho y transporte',
            ruta: '/inventarios/distribucion/despacho/transporte',
            proceso: 'PO.01',
            roles: ['COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR'],
          },
          {
            nombre: 'Recepción en tienda',
            ruta: '/inventarios/distribucion/recepcion/tienda',
            proceso: 'PO.01',
            roles: ['OPERADOR_TIENDA'],
          },
        ],
      },
    ],
  },
  {
    nombre: 'Ventas',
    ruta: '/ventas',
    grupos: [
      {
        nombre: 'Precios y promociones',
        opciones: [
          { nombre: 'Listas de precios', ruta: '/ventas/precios/listas', proceso: 'MP01.P02' },
          { nombre: 'Promociones', ruta: '/ventas/precios/promociones', proceso: 'MP01.P02' },
        ],
      },
      {
        nombre: 'Venta en tienda POS',
        opciones: [
          { nombre: 'Nueva venta', ruta: '/ventas/pos/nueva', proceso: 'MP02.P03' },
          { nombre: 'Ventas del día', ruta: '/ventas/pos/dia', proceso: 'MP02.P03' },
        ],
      },
      {
        nombre: 'Caja',
        opciones: [
          { nombre: 'Apertura de caja', ruta: '/ventas/caja/apertura', proceso: 'MP02.P04' },
          { nombre: 'Cierre de caja', ruta: '/ventas/caja/cierre', proceso: 'MP02.P04' },
        ],
      },
      {
        nombre: 'Comprobantes electrónicos',
        opciones: [
          { nombre: 'Emitir CPE', ruta: '/ventas/cpe/emitir', proceso: 'MP02.P05' },
          { nombre: 'Estado SUNAT', ruta: '/ventas/cpe/estado', proceso: 'MP02.P05' },
          { nombre: 'Notas de crédito/débito', ruta: '/ventas/cpe/notas', proceso: 'MP02.P05' },
        ],
      },
      {
        nombre: 'Devoluciones',
        opciones: [
          { nombre: 'Nueva devolución', ruta: '/ventas/devoluciones/nueva', proceso: 'MP02.P06' },
          {
            nombre: 'Autorizaciones',
            ruta: '/ventas/devoluciones/autorizaciones',
            proceso: 'MP02.P06',
          },
        ],
      },
      {
        nombre: 'Datos maestros',
        opciones: [
          { nombre: 'Clientes', ruta: '/ventas/maestros/clientes', proceso: 'MP02.P01' },
          { nombre: 'Productos', ruta: '/ventas/maestros/productos', proceso: 'MP02.P01' },
          { nombre: 'Series', ruta: '/ventas/maestros/series', proceso: 'MP02.P01' },
        ],
      },
    ],
  },
  {
    nombre: 'Atención al Cliente',
    ruta: '/crm',
    grupos: [
      {
        nombre: 'Clientes y CRM',
        opciones: [
          { nombre: 'Ficha del cliente', ruta: '/crm/clientes/ficha', proceso: 'MP02.P01' },
          {
            nombre: 'Programa de fidelización',
            ruta: '/crm/clientes/fidelizacion',
            proceso: 'MP02.P01',
          },
        ],
      },
      {
        nombre: 'Reclamos y posventa',
        opciones: [
          { nombre: 'Registrar reclamo', ruta: '/crm/reclamos/registrar', proceso: 'MP02.P07' },
          { nombre: 'Bandeja de reclamos', ruta: '/crm/reclamos/bandeja', proceso: 'MP02.P07' },
        ],
      },
      {
        nombre: 'Seguimiento',
        opciones: [
          { nombre: 'Consulta de ventas', ruta: '/crm/seguimiento/consulta', proceso: 'MP02.P08' },
          {
            nombre: 'Historial del cliente',
            ruta: '/crm/seguimiento/historial',
            proceso: 'MP02.P08',
          },
        ],
      },
      {
        nombre: 'Campañas y segmentación',
        opciones: [
          { nombre: 'Segmentos', ruta: '/crm/campanas/segmentos', proceso: 'MP01.P03' },
          { nombre: 'Campañas', ruta: '/crm/campanas/lista', proceso: 'MP01.P03' },
        ],
      },
    ],
  },
{
  nombre: 'Contabilidad y Finanzas',
  ruta: '/contabilidad',
  grupos: [
    {
      nombre: 'Cuentas por pagar',
      opciones: [
        {
          nombre: 'Comprobantes de proveedores',
          ruta: '/contabilidad/cuentas-por-pagar/comprobantes',
          proceso: 'PA.03.01',
          roles: ['ANALISTA_CXP', 'OPERADOR_RECEPCION', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Validación documentaria',
          ruta: '/contabilidad/cuentas-por-pagar/validaciones',
          proceso: 'PA.03.01',
          roles: ['ANALISTA_CXP', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Cuentas pendientes',
          ruta: '/contabilidad/cuentas-por-pagar/cuentas',
          proceso: 'PA.03.01',
          roles: ['ANALISTA_CXP', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Programación de pagos',
          ruta: '/contabilidad/cuentas-por-pagar/programaciones',
          proceso: 'PA.03.01',
          roles: ['ANALISTA_CXP', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Cuotas y movimientos',
          ruta: '/contabilidad/cuentas-por-pagar/seguimiento',
          proceso: 'PA.03.01',
          roles: ['ANALISTA_CXP', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
      ],
    },
    {
      nombre: 'Costos y valorización',
      opciones: [
        {
          nombre: 'Costos de adquisición',
          ruta: '/contabilidad/costos/adquisicion',
          proceso: 'PA.03.02',
          roles: ['CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Kardex valorizado',
          ruta: '/contabilidad/costos/kardex-valorizado',
          proceso: 'PA.03.02',
          roles: ['CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
      ],
    },
    {
      nombre: 'Ventas y cuentas por cobrar',
      opciones: [
        {
          nombre: 'Clientes',
          ruta: '/contabilidad/ventas-cxc/clientes',
          proceso: 'PA.03.F2',
          roles: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'GESTOR_MAESTROS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Ventas',
          ruta: '/contabilidad/ventas-cxc/ventas',
          proceso: 'PA.03.F2',
          roles: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Comprobantes de venta',
          ruta: '/contabilidad/ventas-cxc/comprobantes',
          proceso: 'PA.03.F2',
          roles: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Cuentas por cobrar',
          ruta: '/contabilidad/ventas-cxc/cuentas-por-cobrar',
          proceso: 'PA.03.F2',
          roles: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Cobranzas',
          ruta: '/contabilidad/ventas-cxc/cobranzas',
          proceso: 'PA.03.F2',
          roles: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
      ],
    },
    {
      nombre: 'Tesorería',
      opciones: [
        {
          nombre: 'Ingresos de tesorería',
          ruta: '/contabilidad/tesoreria/ingresos',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Solicitudes de egreso',
          ruta: '/contabilidad/tesoreria/solicitudes-egreso',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Aprobaciones de egreso',
          ruta: '/contabilidad/tesoreria/aprobaciones-egreso',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Ejecución de egresos',
          ruta: '/contabilidad/tesoreria/egresos',
          proceso: 'PA.03.F3',
          roles: [
            'EJECUTOR_TESORERIA',
            'CAJERO_TESORERIA',
            'CONTADOR',
            'CONTADOR_GENERAL',
            'AUDITOR',
            'GERENCIA',
          ],
        },
      ],
    },
    {
      nombre: 'Caja y Fondo Fijo',
      opciones: [
        {
          nombre: 'Cajas y arqueos',
          ruta: '/contabilidad/caja/cajas',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Fondo fijo',
          ruta: '/contabilidad/fondo-fijo/fondos',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Rendiciones de fondo',
          ruta: '/contabilidad/fondo-fijo/rendiciones',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Reposiciones de fondo',
          ruta: '/contabilidad/fondo-fijo/reposiciones',
          proceso: 'PA.03.F3',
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
      ],
    },
    {
      nombre: 'Bancos',
      opciones: [
        {
          nombre: 'Movimientos bancarios',
          ruta: '/contabilidad/bancos/movimientos',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Transferencias bancarias',
          ruta: '/contabilidad/bancos/transferencias',
          proceso: 'PA.03.F3',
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
        {
          nombre: 'Depósitos y retiros caja-banco',
          ruta: '/contabilidad/bancos/caja-banco',
          proceso: 'PA.03.F3',
          roles: [
            'CAJERO_TESORERIA',
            'EJECUTOR_TESORERIA',
            'CONTADOR',
            'CONTADOR_GENERAL',
            'AUDITOR',
            'GERENCIA',
          ],
        },
        {
          nombre: 'Comisiones bancarias',
          ruta: '/contabilidad/bancos/comisiones',
          proceso: 'PA.03.F3',
          roles: [
            'EJECUTOR_TESORERIA',
            'CONTADOR',
            'CONTADOR_GENERAL',
            'AUDITOR',
            'GERENCIA',
          ],
        },
        {
          nombre: 'Conciliación bancaria',
          ruta: '/contabilidad/bancos/conciliacion',
          proceso: 'PA.03.F4A',
          roles: [
            'CONTADOR',
            'CONTADOR_GENERAL',
            'EJECUTOR_TESORERIA',
            'AUDITOR',
            'GERENCIA',
          ],
        },
      ],
    },
    {
      nombre: 'Contabilidad',
      opciones: [
        {
          nombre: 'Plan de cuentas',
          ruta: '/contabilidad/contable/plan-cuentas',
          proceso: 'PA.03.03',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Periodos contables',
          ruta: '/contabilidad/contable/periodos',
          proceso: 'PA.03.03',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Parametrización contable',
          ruta: '/contabilidad/contable/parametrizacion',
          proceso: 'PA.03.03',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Asientos contables',
          ruta: '/contabilidad/contable/asientos',
          proceso: 'PA.03.03',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Operaciones contables de ventas',
          ruta: '/contabilidad/contable/operaciones-venta',
          proceso: 'PA.03.F2',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Operaciones contables de tesorería',
          ruta: '/contabilidad/contable/operaciones-tesoreria',
          proceso: 'PA.03.F3',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Estado de Situación Financiera',
          ruta: '/contabilidad/contable/estado-situacion-financiera',
          proceso: 'PA.03.F4D',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Estado de Resultados',
          ruta: '/contabilidad/contable/estado-resultados',
          proceso: 'PA.03.F4D',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Flujo de Efectivo',
          ruta: '/contabilidad/contable/flujo-efectivo',
          proceso: 'PA.03.F4D',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Activos fijos contables',
          ruta: '/contabilidad/contable/activos-fijos',
          proceso: 'PA.03.F5A',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Notas de crédito y débito',
          ruta: '/contabilidad/contable/notas-credito-debito',
          proceso: 'PA.03.F5B',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Liquidación mensual de IGV',
          ruta: '/contabilidad/contable/liquidacion-igv',
          proceso: 'PA.03.F5C',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Detracciones SPOT',
          ruta: '/contabilidad/contable/detracciones',
          proceso: 'PA.03.F5D',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Libros electrónicos PLE/SIRE',
          ruta: '/contabilidad/contable/libros-electronicos',
          proceso: 'PA.03.F5E',
          roles: ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Libro Diario',
          ruta: '/contabilidad/contable/libro-diario',
          proceso: 'PA.03.F2',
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
        {
          nombre: 'Libro Mayor',
          ruta: '/contabilidad/contable/libro-mayor',
          proceso: 'PA.03.F2',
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
        {
          nombre: 'Balance de comprobación',
          ruta: '/contabilidad/contable/balance-comprobacion',
          proceso: 'PA.03.F2',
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
      ],
    },
    {
      nombre: 'Pagos',
      opciones: [
        {
          nombre: 'Programación de pagos',
          ruta: '/contabilidad/cuentas-por-pagar/programaciones',
          proceso: 'PA.03.04',
          roles: ['ANALISTA_CXP', 'PROGRAMADOR_PAGOS', 'AUTORIZADOR_PAGOS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Autorizaciones',
          ruta: '/contabilidad/pagos/autorizaciones',
          proceso: 'PA.03.04',
          roles: ['AUTORIZADOR_PAGOS', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Órdenes de pago',
          ruta: '/contabilidad/pagos/ordenes',
          proceso: 'PA.03.04',
          roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Respuestas bancarias',
          ruta: '/contabilidad/pagos/respuestas',
          proceso: 'PA.03.04',
          roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Pagos a proveedores',
          ruta: '/contabilidad/pagos/proveedores',
          proceso: 'PA.03.04',
          roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Aplicación de pagos',
          ruta: '/contabilidad/pagos/aplicaciones',
          proceso: 'PA.03.04',
          roles: ['EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
      ],
    },
    {
      nombre: 'Configuración financiera',
      opciones: [
        {
          nombre: 'Entidades bancarias',
          ruta: '/contabilidad/configuracion/entidades-bancarias',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Cuentas bancarias',
          ruta: '/contabilidad/configuracion/cuentas-bancarias',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Monedas',
          ruta: '/contabilidad/configuracion/monedas',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Tipos de cambio',
          ruta: '/contabilidad/configuracion/tipos-cambio',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Tipos de comprobante',
          ruta: '/contabilidad/configuracion/tipos-comprobante',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Condiciones de pago',
          ruta: '/contabilidad/configuracion/condiciones-pago',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Centros de costo',
          ruta: '/contabilidad/configuracion/centros-costo',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Motivos de bloqueo',
          ruta: '/contabilidad/configuracion/motivos-bloqueo',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
        {
          nombre: 'Motivos de rechazo',
          ruta: '/contabilidad/configuracion/motivos-rechazo',
          proceso: 'PA.03',
          roles: ['GESTOR_MAESTROS', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
        },
      ],
    },
  ],
},

{
  nombre: 'Planeamiento y Demanda',
  ruta: '/planeamiento',
  grupos: [
    {
      nombre: 'Control del ciclo',
      opciones: [
        { nombre: 'Ciclos de planeamiento', ruta: '/planeamiento/ciclos', proceso: 'PE.01' },
      ],
    },
    {
      nombre: 'Preparación de datos',
      opciones: [
        { nombre: 'Datasets logísticos', ruta: '/planeamiento/datasets', proceso: 'PE.01.01.01' },
        { nombre: 'Calendario analítico', ruta: '/planeamiento/calendario', proceso: 'PE.01.01.01' },
        { nombre: 'Variables de modelado', ruta: '/planeamiento/features-demanda', proceso: 'PE.01.01.02' },
      ],
    },
    {
      nombre: 'Modelado predictivo',
      opciones: [
        { nombre: 'Modelos de demanda', ruta: '/planeamiento/modelos', proceso: 'PE.01.02.01' },
        { nombre: 'Validación y selección', ruta: '/planeamiento/seleccion', proceso: 'PE.01.02.02' },
      ],
    },
    {
      nombre: 'Clasificación ABC y rotación',
      opciones: [
        { nombre: 'Clasificación ABC', ruta: '/planeamiento/clasificacion-abc', proceso: 'PE.01.03.01' },
        { nombre: 'Política de stock', ruta: '/planeamiento/politicas-stock', proceso: 'PE.01.03.02' },
      ],
    },
    {
      nombre: 'Reabastecimiento y compras',
      opciones: [
        { nombre: 'Necesidades de reposición', ruta: '/planeamiento/necesidades-reposicion', proceso: 'PE.01.04.01' },
        { nombre: 'Órdenes de reposición', ruta: '/planeamiento/ordenes-reposicion', proceso: 'PE.01.04.02' },
      ],
    },
  ],
},
];
