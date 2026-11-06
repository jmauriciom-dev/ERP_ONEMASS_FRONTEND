// ================================
// MENÚ DEL ERP (una sola fuente)
// ================================

// Una opción = una pantalla (ej. "Nueva venta")
export interface OpcionMenu {
  nombre: string;
  ruta: string;
  proceso?: string; // código del proceso que la justifica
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
    nombre: 'Compras y Abastecimiento',
    ruta: '/compras',
    grupos: [
      {
        nombre: 'Solicitudes',
        opciones: [
          { nombre: 'Bandeja de solicitudes', ruta: '/compras/solicitudes/bandeja' },
          { nombre: 'Nueva solicitud', ruta: '/compras/solicitudes/nueva' },
          { nombre: 'Autorización', ruta: '/compras/solicitudes/autorizacion' },
        ],
      },
      {
        nombre: 'Cotizaciones',
        opciones: [
          { nombre: 'Consolidación', ruta: '/compras/cotizaciones/consolidacion' },
          { nombre: 'Registro', ruta: '/compras/cotizaciones/registro' },
          { nombre: 'Cuadro comparativo', ruta: '/compras/cotizaciones/comparativo' },
        ],
      },
      {
        nombre: 'Órdenes de compra',
        opciones: [{ nombre: 'Emitir orden', ruta: '/compras/ordenes/emision' }],
      },
      {
        nombre: 'Datos maestros',
        opciones: [
          { nombre: 'Proveedores', ruta: '/compras/proveedores' },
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
            nombre: 'Validación documental',
            ruta: '/inventarios/recepcion/documental',
            proceso: 'PO.02.01',
          },
          { nombre: 'Conteo físico', ruta: '/inventarios/recepcion/conteo', proceso: 'PO.02.02' },
          {
            nombre: 'Calidad y vencimiento',
            ruta: '/inventarios/recepcion/calidad',
            proceso: 'PO.02.03',
          },
          {
            nombre: 'Comprobante de pago',
            ruta: '/inventarios/recepcion/comprobante',
            proceso: 'PO.02.04',
          },
          {
            nombre: 'Registro y cierre',
            ruta: '/inventarios/recepcion/cierre',
            proceso: 'PO.02.05',
          },
        ],
      },
      {
        nombre: 'Distribución',
        opciones: [
          { nombre: 'Panel de distribución', ruta: '/inventarios/distribucion', proceso: 'PO.01' },
          {
            nombre: 'Pedido de reposición',
            ruta: '/inventarios/distribucion/pedidos/nuevo',
            proceso: 'PO.01',
          },
          {
            nombre: 'Validación de stock',
            ruta: '/inventarios/distribucion/pedidos/validacion',
            proceso: 'PO.01',
          },
          {
            nombre: 'Hoja de picking',
            ruta: '/inventarios/distribucion/picking/hoja',
            proceso: 'PO.01',
          },
          {
            nombre: 'Empaque y verificación',
            ruta: '/inventarios/distribucion/picking/packing',
            proceso: 'PO.01',
          },
          {
            nombre: 'Guía de remisión',
            ruta: '/inventarios/distribucion/despacho/guia',
            proceso: 'PO.01',
          },
          {
            nombre: 'Despacho y transporte',
            ruta: '/inventarios/distribucion/despacho/transporte',
            proceso: 'PO.01',
          },
          {
            nombre: 'Recepción en tienda',
            ruta: '/inventarios/distribucion/recepcion/tienda',
            proceso: 'PO.01',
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
];
