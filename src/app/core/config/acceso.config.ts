import { isDevMode } from '@angular/core';

export const ROL_GENERAL_PRUEBAS = 'ACCESO_GENERAL_PRUEBAS';

export const ROLES_FINANZAS = {
  ANALISTA_CXP: 'ANALISTA_CXP',
  ANALISTA_CXC: 'ANALISTA_CXC',
  ANALISTA_INGRESOS: 'ANALISTA_INGRESOS',
  ANALISTA_EGRESOS: 'ANALISTA_EGRESOS',
  CAJERO_TESORERIA: 'CAJERO_TESORERIA',
  RESPONSABLE_FONDO_FIJO: 'RESPONSABLE_FONDO_FIJO',
  APROBADOR_EGRESOS: 'APROBADOR_EGRESOS',
  CONTADOR_GENERAL: 'CONTADOR_GENERAL',
  VENDEDOR_CAJERO: 'VENDEDOR_CAJERO',
  PROGRAMADOR_PAGOS: 'PROGRAMADOR_PAGOS',
  AUTORIZADOR_PAGOS: 'AUTORIZADOR_PAGOS',
  EJECUTOR_TESORERIA: 'EJECUTOR_TESORERIA',
  CONTADOR: 'CONTADOR',
  GESTOR_MAESTROS: 'GESTOR_MAESTROS',
  JEFATURA_AREA: 'JEFATURA_AREA',
  SOLICITANTE_AREA: 'SOLICITANTE_AREA',
  AUDITOR: 'AUDITOR',
  GERENCIA: 'GERENCIA',
  ADMIN_ERP: 'ADMIN_ERP',
} as const;

export const ROLES_SOLO_LECTURA_FINANZAS: string[] = ['AUDITOR', 'GERENCIA'];

export const MATRIZ_ACCESO_FINANZAS = {
  COMPROBANTES_ESCRITURA: ['ANALISTA_CXP'],
  CXP_ESCRITURA: ['ANALISTA_CXP'],
  PROGRAMACION_CREACION: ['PROGRAMADOR_PAGOS'],
  PROGRAMACION_ENVIO: ['PROGRAMADOR_PAGOS'],
  AUTORIZACION_DECIDIR: ['AUTORIZADOR_PAGOS'],
  ORDEN_GENERAR: ['EJECUTOR_TESORERIA'],
  ORDEN_EJECUTAR: ['EJECUTOR_TESORERIA'],
  PAGO_APLICAR: ['EJECUTOR_TESORERIA'],
  ASIENTO_GENERAR: ['CONTADOR'],
  ASIENTO_CONTABILIZAR: ['CONTADOR'],
  PERIODOS_ESCRITURA: ['CONTADOR'],
  PARAMETRIZACION_ESCRITURA: ['CONTADOR', 'GESTOR_MAESTROS'],
  MAESTROS_BANCARIOS_ESCRITURA: ['GESTOR_MAESTROS'],
  MAESTROS_CONTABLES_ESCRITURA: ['CONTADOR', 'GESTOR_MAESTROS'],
  // Fase 2: Ventas, CxC, Cobranzas y Libros
  CLIENTES_LECTURA: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'GESTOR_MAESTROS', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
  CLIENTES_ESCRITURA: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'GESTOR_MAESTROS'],
  VENTAS_LECTURA: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
  VENTAS_ESCRITURA: ['VENDEDOR_CAJERO', 'ANALISTA_CXC'],
  COMPROBANTES_VENTA_LECTURA: ['ANALISTA_CXC', 'VENDEDOR_CAJERO', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
  CXC_GENERAR: ['ANALISTA_CXC'],
  CXC_LECTURA: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
  COBRANZA_LECTURA: ['ANALISTA_CXC', 'EJECUTOR_TESORERIA', 'CONTADOR', 'AUDITOR', 'GERENCIA'],
  COBRANZA_REGISTRAR: ['ANALISTA_CXC'],
  COBRANZA_CONFIRMAR: ['EJECUTOR_TESORERIA'],
  COBRANZA_APLICAR: ['EJECUTOR_TESORERIA'],
  ASIENTOS_FASE2_GENERAR: ['CONTADOR', 'CONTADOR_GENERAL'],
  LIBROS_LECTURA: [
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
} as const;

export const ROLES_LECTURA_TESORERIA: string[] = [
  'ANALISTA_INGRESOS',
  'ANALISTA_EGRESOS',
  'APROBADOR_EGRESOS',
  'CAJERO_TESORERIA',
  'RESPONSABLE_FONDO_FIJO',
  'EJECUTOR_TESORERIA',
  'PROGRAMADOR_PAGOS',
  'AUTORIZADOR_PAGOS',
  'ANALISTA_CXP',
  'ANALISTA_CXC',
  'CONTADOR',
  'CONTADOR_GENERAL',
  'JEFATURA_AREA',
  'AUDITOR',
  'GERENCIA',
];

export const MATRIZ_ACCESO_FASE3 = {
  CATEGORIAS_LECTURA: [...ROLES_LECTURA_TESORERIA, 'GESTOR_MAESTROS'],
  CATEGORIAS_ESCRITURA: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS'],
  INGRESOS_LECTURA: ROLES_LECTURA_TESORERIA,
  INGRESOS_REGISTRAR: ['ANALISTA_INGRESOS'],
  INGRESOS_CONFIRMAR: ['ANALISTA_INGRESOS', 'EJECUTOR_TESORERIA'],
  SOLICITUDES_EGRESO_LECTURA: ROLES_LECTURA_TESORERIA,
  SOLICITUDES_EGRESO_ESCRITURA: ['ANALISTA_EGRESOS', 'SOLICITANTE_AREA'],
  SOLICITUDES_EGRESO_DECIDIR: ['APROBADOR_EGRESOS', 'AUTORIZADOR_PAGOS', 'JEFATURA_AREA'],
  EGRESOS_LECTURA: ROLES_LECTURA_TESORERIA,
  EGRESOS_EJECUTAR: ['EJECUTOR_TESORERIA'],
  CAJAS_LECTURA: ROLES_LECTURA_TESORERIA,
  CAJAS_MAESTRO_ESCRITURA: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS'],
  CAJAS_OPERAR: ['CAJERO_TESORERIA'],
  FONDOS_LECTURA: ROLES_LECTURA_TESORERIA,
  FONDOS_MAESTRO_ESCRITURA: ['CONTADOR', 'CONTADOR_GENERAL', 'GESTOR_MAESTROS', 'APROBADOR_EGRESOS'],
  FONDOS_ENTREGAR_REPONER: ['EJECUTOR_TESORERIA', 'CAJERO_TESORERIA'],
  RENDICIONES_REGISTRAR: ['RESPONSABLE_FONDO_FIJO'],
  RENDICIONES_DECIDIR: ['APROBADOR_EGRESOS', 'JEFATURA_AREA'],
  BANCOS_MOVIMIENTOS_LECTURA: ROLES_LECTURA_TESORERIA,
  CAJA_BANCO_OPERAR: ['CAJERO_TESORERIA', 'EJECUTOR_TESORERIA'],
  TRANSFERENCIAS_LECTURA: ROLES_LECTURA_TESORERIA,
  TRANSFERENCIAS_CREAR: ['PROGRAMADOR_PAGOS', 'EJECUTOR_TESORERIA'],
  TRANSFERENCIAS_AUTORIZAR: ['AUTORIZADOR_PAGOS', 'APROBADOR_EGRESOS'],
  TRANSFERENCIAS_EJECUTAR: ['EJECUTOR_TESORERIA'],
  COMISIONES_LECTURA: ROLES_LECTURA_TESORERIA,
  COMISIONES_REGISTRAR: ['EJECUTOR_TESORERIA'],
  ASIENTOS_FASE3_CONTABILIZAR: ['CONTADOR', 'CONTADOR_GENERAL'],
} as const;

export function obtenerRolesConciliacionLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesConciliacionEscritura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE4A = {
  CONCILIACION_LECTURA: obtenerRolesConciliacionLectura(),
  CONCILIACION_ESCRITURA: obtenerRolesConciliacionEscritura(),
} as const;

export function obtenerRolesAsientosLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesAsientosEscritura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesContabilizarCierreEjercicio(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE4B = {
  ASIENTOS_LECTURA: obtenerRolesAsientosLectura(),
  ASIENTOS_ESCRITURA: obtenerRolesAsientosEscritura(),
  ASIENTOS_CIERRE_CONTABILIZAR: obtenerRolesContabilizarCierreEjercicio(),
} as const;

export function obtenerRolesPeriodosLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesPeriodosCreacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesPeriodosCierre(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesPeriodosReapertura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesCierreAnual(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE4C = {
  PERIODOS_LECTURA: obtenerRolesPeriodosLectura(),
  PERIODOS_CREACION: obtenerRolesPeriodosCreacion(),
  PERIODOS_CIERRE: obtenerRolesPeriodosCierre(),
  PERIODOS_REAPERTURA: obtenerRolesPeriodosReapertura(),
  CIERRE_ANUAL: obtenerRolesCierreAnual(),
} as const;

export function obtenerRolesEstadosFinancierosLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE4D = {
  ESTADOS_FINANCIEROS_LECTURA: obtenerRolesEstadosFinancierosLectura(),
} as const;

// =====================================================
// FASE 5A: ACTIVOS FIJOS CONTABLES Y DEPRECIACIÓN
// =====================================================
export function obtenerRolesActivosFijosLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesActivosFijosOperacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesActivosFijosParametrizacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE5A = {
  ACTIVOS_LECTURA: obtenerRolesActivosFijosLectura(),
  ACTIVOS_OPERACION: obtenerRolesActivosFijosOperacion(),
  ACTIVOS_PARAMETRIZACION: obtenerRolesActivosFijosParametrizacion(),
} as const;

// =====================================================
// FASE 5B: NOTAS DE CRÉDITO Y DÉBITO
// =====================================================
export function obtenerRolesNotasLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesNotasOperacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE5B = {
  NOTAS_LECTURA: obtenerRolesNotasLectura(),
  NOTAS_OPERACION: obtenerRolesNotasOperacion(),
} as const;

// =====================================================
// FASE 5C: LIQUIDACIÓN MENSUAL DE IGV
// =====================================================
export function obtenerRolesIgvLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesIgvOperacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesIgvParametrizacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesIgvCierre(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesIgvReapertura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE5C = {
  IGV_LECTURA: obtenerRolesIgvLectura(),
  IGV_OPERACION: obtenerRolesIgvOperacion(),
  IGV_PARAMETRIZACION: obtenerRolesIgvParametrizacion(),
  IGV_CIERRE: obtenerRolesIgvCierre(),
  IGV_REAPERTURA: obtenerRolesIgvReapertura(),
} as const;

// =====================================================
// FASE 5D: DETRACCIONES SPOT
// =====================================================
export function obtenerRolesDetraccionesLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesDetraccionesContabilidad(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesDetraccionesTesoreria(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'EJECUTOR_TESORERIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesDetraccionesParametrizacion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE5D = {
  DETRACCIONES_LECTURA: obtenerRolesDetraccionesLectura(),
  DETRACCIONES_CONTABILIDAD: obtenerRolesDetraccionesContabilidad(),
  DETRACCIONES_TESORERIA: obtenerRolesDetraccionesTesoreria(),
  DETRACCIONES_PARAMETRIZACION: obtenerRolesDetraccionesParametrizacion(),
} as const;

// =====================================================
// FASE 5E: LIBROS ELECTRÓNICOS PLE Y SIRE
// =====================================================
export function obtenerRolesLibrosElectronicosLectura(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL', 'AUDITOR', 'GERENCIA'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesLibrosElectronicosGeneracion(modoDesarrollo = isDevMode()): string[] {
  const base = ['CONTADOR', 'CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export function obtenerRolesLibrosElectronicosConfiguracion(
  modoDesarrollo = isDevMode(),
): string[] {
  const base = ['CONTADOR_GENERAL'];
  return modoDesarrollo ? [...base, ROL_GENERAL_PRUEBAS] : base;
}

export const MATRIZ_ACCESO_FASE5E = {
  LIBROS_ELECTRONICOS_LECTURA: obtenerRolesLibrosElectronicosLectura(),
  LIBROS_ELECTRONICOS_GENERACION: obtenerRolesLibrosElectronicosGeneracion(),
  LIBROS_ELECTRONICOS_CONFIGURACION: obtenerRolesLibrosElectronicosConfiguracion(),
} as const;

export const ROLES_MODULO: Record<string, string[]> = {
  compras: ['SOLICITANTE_AREA', 'JEFATURA_AREA', 'ANALISTA_COMPRAS', 'COMITE_COMPRAS', ROL_GENERAL_PRUEBAS],
  inventarios: ['OPERADOR_RECEPCION', 'INSPECTOR_CALIDAD', 'CONTROL_INVENTARIO', 'CONTROL_PATRIMONIAL', 'OPERADOR_TIENDA', 'COORDINADOR_DISTRIBUCION', 'OPERARIO_CEDI', 'CONDUCTOR', ROL_GENERAL_PRUEBAS],
  ventas: ['VENDEDOR_CAJERO', ROL_GENERAL_PRUEBAS],
  crm: ['ATENCION_CLIENTE', ROL_GENERAL_PRUEBAS],
  contabilidad: [
    'ANALISTA_CXP',
    'ANALISTA_CXC',
    'ANALISTA_INGRESOS',
    'ANALISTA_EGRESOS',
    'CAJERO_TESORERIA',
    'RESPONSABLE_FONDO_FIJO',
    'APROBADOR_EGRESOS',
    'CONTADOR_GENERAL',
    'VENDEDOR_CAJERO',
    'PROGRAMADOR_PAGOS',
    'AUTORIZADOR_PAGOS',
    'EJECUTOR_TESORERIA',
    'CONTADOR',
    'GESTOR_MAESTROS',
    'JEFATURA_AREA',
    'SOLICITANTE_AREA',
    'AUDITOR',
    'GERENCIA',
    ROL_GENERAL_PRUEBAS,
  ],
  planeamiento: ['ANALISTA_PLANEAMIENTO', ROL_GENERAL_PRUEBAS],
  rrhh: [ROL_GENERAL_PRUEBAS],
  mantenimiento: ['CONTROL_PATRIMONIAL', ROL_GENERAL_PRUEBAS],
  reportes: ['AUDITOR', 'GERENCIA', ROL_GENERAL_PRUEBAS],
  seguridad: ['ADMIN_ERP', ROL_GENERAL_PRUEBAS],
  maestros: [
    'ADMIN_ERP',
    'GESTOR_MAESTROS',
    'SOLICITANTE_AREA',
    'JEFATURA_AREA',
    'ANALISTA_COMPRAS',
    'COMITE_COMPRAS',
    'OPERADOR_RECEPCION',
    'CONTROL_INVENTARIO',
    'COORDINADOR_DISTRIBUCION',
    'ANALISTA_PLANEAMIENTO',
    'AUDITOR',
    'GERENCIA',
    ROL_GENERAL_PRUEBAS,
  ],
};

/** Roles que pueden crear, editar o deshabilitar maestros (Sucursales y Almacenes). */
export const ROLES_ESCRITURA_MAESTROS: string[] = ['GESTOR_MAESTROS', ROL_GENERAL_PRUEBAS];
