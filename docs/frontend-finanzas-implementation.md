# Implementación Técnica del Módulo FrontEnd de Finanzas y Tesorería

## 1. Arquitectura de Carpetas del Módulo Financiero

El módulo financiero en **ERP_ONEMASS_FRONTEND** sigue la arquitectura estándar modular y desacoplada de Angular v22 con componentes Standalone y Signals:

```
src/
├── app/
│   ├── core/
│   │   ├── config/
│   │   │   ├── acceso.config.ts          # Mapeo de roles a rutas base
│   │   │   ├── api.config.ts             # Rutas API centralizadas (/api/...)
│   │   │   └── menu.config.ts            # Definición jerárquica de menús y roles requeridos
│   │   ├── guards/
│   │   │   ├── auth.ts                   # Guard general de sesión activa
│   │   │   ├── role.guard.ts             # Guard de autorización RBAC granular por ruta
│   │   │   └── role.guard.spec.ts        # Pruebas unitarias de autorización por rol
│   │   ├── interceptors/
│   │   │   ├── jwt.ts                    # Interceptor Bearer Token en peticiones HTTP
│   │   │   └── jwt.spec.ts               # Pruebas unitarias del interceptor JWT
│   │   ├── models/
│   │   │   └── finanzas/                 # Modelos e interfaces TypeScript alineados al contrato
│   │   │       ├── asiento-contable.ts
│   │   │       ├── autorizacion-pago.ts
│   │   │       ├── comprobante-proveedor.ts
│   │   │       ├── cuenta-bancaria.ts
│   │   │       ├── cuenta-contable.ts
│   │   │       ├── cuenta-por-pagar.ts
│   │   │       ├── entidad-bancaria.ts
│   │   │       ├── error-backend.ts
│   │   │       ├── orden-pago.ts
│   │   │       ├── pago-proveedor.ts
│   │   │       ├── parametrizacion-contable.ts
│   │   │       ├── periodo-contable.ts
│   │   │       ├── programacion-pago.ts
│   │   │       └── validacion-tres-vias.ts
│   │   └── services/
│   │       └── finanzas/                 # Servicios HTTP tipados
│   │           ├── asientos-contables.service.ts
│   │           ├── autorizaciones-pago.service.ts
│   │           ├── comprobantes-proveedor.service.ts
│   │           ├── contexto-sucursal-finanzas.service.ts
│   │           ├── contexto-sucursal-finanzas.service.spec.ts
│   │           ├── cuentas-bancarias.service.ts
│   │           ├── cuentas-contables.service.ts
│   │           ├── cuentas-por-pagar.service.ts
│   │           ├── entidades-bancarias.service.ts
│   │           ├── error-finanzas.service.ts
│   │           ├── error-finanzas.service.spec.ts
│   │           ├── ordenes-pago.service.ts
│   │           ├── pagos-proveedor.service.ts
│   │           ├── parametrizaciones-contables.service.ts
│   │           ├── periodos-contables.service.ts
│   │           ├── programaciones-pago.service.ts
│   │           └── servicios-finanzas.spec.ts
│   ├── layout/
│   │   └── components/
│   │       └── top-nav/
│   │           ├── top-nav.ts
│   │           └── navegacion-finanzas.spec.ts
│   ├── modules/
│   │   └── contabilidad/
│   │       ├── contabilidad.routes.ts    # Enrutamiento con roleGuard y lazy loading
│   │       └── pages/
│   │           ├── asientos-contables/
│   │           ├── autorizaciones-pago/
│   │           ├── comprobantes-proveedor/
│   │           ├── cuenta-por-pagar-detalle/
│   │           ├── cuentas-por-pagar-lista/
│   │           ├── maestros-bancarios/
│   │           ├── maestros-contables/
│   │           ├── ordenes-pago/
│   │           ├── pagos-proveedor/
│   │           ├── programacion-pago-detalle/
│   │           ├── programaciones-pago-lista/
│   │           ├── programar-pago/
│   │           ├── validacion-tres-vias/
│   │           └── pantallas-finanzas.spec.ts
│   └── shared/
│       └── directives/
│           ├── tiene-rol.directive.ts    # Directiva estructural *appTieneRol
│           └── tiene-rol.directive.spec.ts
└── environments/
    ├── environment.ts                    # Entorno producción (apiUrl: '/api')
    └── environment.development.ts        # Entorno local (apiUrl: '/api' o http://localhost:5247)
```

---

## 2. Matriz de Pantallas, Rutas, Roles y Servicios

| Pantalla | Ruta UI | Verbo | Endpoint Literal | Request DTO | Response DTO | Rol Requerido | RowVersion | Componente Consumidor |
|---|---|---|---|---|---|---|---|---|
| Comprobantes Proveedor | `/contabilidad/cuentas-por-pagar/comprobantes` | `GET` | `/api/comprobantes-proveedor` | Query params | `ComprobanteProveedorDto[]` | `ANALISTA_CXP`, `AUDITOR`, `GERENCIA` | No | `ComprobantesProveedor` |
| Detalle Comprobante | `/contabilidad/cuentas-por-pagar/comprobantes` | `GET` | `/api/comprobantes-proveedor/{id}` | N/A | `ComprobanteProveedorDto` | `ANALISTA_CXP`, `AUDITOR`, `GERENCIA` | No | `ComprobantesProveedor` |
| Ejecutar Validación 3 Vías | `/contabilidad/cuentas-por-pagar/validaciones/{id}` | `POST` | `/api/comprobantes-proveedor/{id}/validar` | N/A | `ResultadoValidacionDocumentariaDto` | `ANALISTA_CXP` | No | `ValidacionTresVias` |
| Consultar Validación 3 Vías | `/contabilidad/cuentas-por-pagar/validaciones/{id}` | `GET` | `/api/comprobantes-proveedor/{id}/validacion` | N/A | `ResultadoValidacionDocumentariaDto` | `ANALISTA_CXP`, `AUDITOR`, `GERENCIA` | No | `ValidacionTresVias` |
| Generar Cuenta por Pagar | `/contabilidad/cuentas-por-pagar/validaciones/{id}` | `POST` | `/api/comprobantes-proveedor/{id}/generar-cuenta-por-pagar` | N/A | `GenerarCuentaPorPagarResponseDto` | `ANALISTA_CXP` | No | `ValidacionTresVias` |
| Consultar CxP de Comprobante | `/contabilidad/cuentas-por-pagar/validaciones/{id}` | `GET` | `/api/comprobantes-proveedor/{id}/cuenta-por-pagar` | N/A | `ConsultarCuentaPorPagarComprobanteResponseDto` | `ANALISTA_CXP`, `AUDITOR`, `GERENCIA` | No | `ValidacionTresVias` |
| Bandeja de Cuentas por Pagar | `/contabilidad/cuentas-por-pagar/cuentas` | `GET` | `/api/cuentas-por-pagar` | Query params | `CuentaPorPagarListaDto[]` | `ANALISTA_CXP`, `AUDITOR`, `GERENCIA` | No | `CuentasPorPagarLista` |
| Detalle de Cuenta por Pagar | `/contabilidad/cuentas-por-pagar/cuentas/{id}` | `GET` | `/api/cuentas-por-pagar/{id}` | N/A | `CuentaPorPagarDetalleDto` | `ANALISTA_CXP`, `AUDITOR`, `GERENCIA` | No | `CuentaPorPagarDetalle` |
| Bandeja de Programaciones | `/contabilidad/cuentas-por-pagar/programaciones` | `GET` | `/api/programaciones-pago` | Query params | `ProgramacionPagoListaDto[]` | `PROGRAMADOR_PAGOS`, `AUDITOR`, `GERENCIA` | No | `ProgramacionesPagoLista` |
| Formulario Programar Pago | `/contabilidad/cuentas-por-pagar/programar/{id}` | `POST` | `/api/programaciones-pago` | `CrearProgramacionPagoDto` | `ProgramacionPagoDetalleDto` | `PROGRAMADOR_PAGOS` | No | `ProgramarPago` |
| Detalle de Programación | `/contabilidad/cuentas-por-pagar/programaciones/{id}` | `GET` | `/api/programaciones-pago/{id}` | N/A | `ProgramacionPagoDetalleDto` | `PROGRAMADOR_PAGOS`, `AUDITOR`, `GERENCIA` | No | `ProgramacionPagoDetalle` |
| Enviar a Autorización | `/contabilidad/cuentas-por-pagar/programaciones/{id}` | `POST` | `/api/programaciones-pago/{id}/enviar-autorizacion` | `EnviarAutorizacionPagoDto` | `ProgramacionPagoDetalleDto` | `PROGRAMADOR_PAGOS` | Sí | `ProgramacionPagoDetalle` |
| Generar Orden de Pago | `/contabilidad/cuentas-por-pagar/programaciones/{id}` | `POST` | `/api/programaciones-pago/{id}/generar-orden-pago` | `GenerarOrdenPagoDto` | `OrdenPagoDto` | `PROGRAMADOR_PAGOS` | Sí | `ProgramacionPagoDetalle` |
| Listar Autorizaciones | `/contabilidad/pagos/autorizaciones` | `GET` | `/api/programaciones-pago/{id}/autorizaciones` | N/A | `AutorizacionPagoDto[]` | `AUTORIZADOR_PAGOS`, `AUDITOR`, `GERENCIA` | No | `AutorizacionesPago` |
| Decidir Autorización | `/contabilidad/pagos/autorizaciones` | `PATCH` | `/api/programaciones-pago/{progId}/autorizaciones/{autId}/decision` | `DecidirAutorizacionPagoDto` | `DecidirAutorizacionPagoResponseDto` | `AUTORIZADOR_PAGOS` | Sí | `AutorizacionesPago` |
| Ejecutar Orden de Pago | `/contabilidad/pagos/ordenes` | `POST` | `/api/ordenes-pago/{id}/ejecutar` | `EjecutarOrdenPagoDto` | `EjecutarOrdenPagoResponseDto` | `EJECUTOR_TESORERIA` | Sí | `OrdenesPago` |
| Aplicar Pago | `/contabilidad/pagos/proveedores` | `POST` | `/api/pagos-proveedor/{id}/aplicar` | `AplicarPagoProveedorDto` | `AplicarPagoProveedorResponseDto` | `EJECUTOR_TESORERIA` | Sí (x2) | `PagosProveedor` |
| Generar Asiento Contable | `/contabilidad/pagos/proveedores` | `POST` | `/api/pagos-proveedor/{id}/generar-asiento-contable` | N/A | `AsientoContableDto` | `EJECUTOR_TESORERIA`, `CONTADOR` | No | `PagosProveedor` |
| Consultar Asiento de Pago | `/contabilidad/pagos/proveedores` | `GET` | `/api/pagos-proveedor/{id}/asiento-contable` | N/A | `AsientoContableDto` | `EJECUTOR_TESORERIA`, `CONTADOR` | No | `PagosProveedor` |
| Detalle Asiento Contable | `/contabilidad/contable/asientos` | `GET` | `/api/asientos-contables/{id}` | N/A | `AsientoContableDto` | `CONTADOR`, `AUDITOR`, `GERENCIA` | No | `AsientosContables` |
| Contabilizar Asiento | `/contabilidad/contable/asientos` | `POST` | `/api/asientos-contables/{id}/contabilizar` | `ContabilizarAsientoDto` | `AsientoContableDto` | `CONTADOR` | Sí | `AsientosContables` |
| Maestros Bancarios | `/contabilidad/configuracion/entidades-bancarias` | `GET/POST/PUT/PATCH` | `/api/entidades-bancarias`, `/api/cuentas-bancarias` | Modelos tipados | Modelos tipados | `GESTOR_MAESTROS`, `CONTADOR` | Sí (PUT) | `MaestrosBancarios` |
| Maestros Contables | `/contabilidad/contable/plan-cuentas` | `GET/POST/PUT/PATCH` | `/api/cuentas-contables`, `/api/periodos-contables`, `/api/parametrizaciones-contables` | Modelos tipados | Modelos tipados | `GESTOR_MAESTROS`, `CONTADOR` | Sí (PUT) | `MaestrosContables` |

---

## 3. Flujo de Vida de un Pago

```mermaid
flowchart TD
    A[1. Comprobante Proveedor] -->|Validación 3 Vías| B[2. Validación Documentaria]
    B -->|Conforme sin CxP previa| C[3. Generar Cuenta por Pagar]
    C -->|Cuotas generadas| D[4. Programación de Pago]
    D -->|Misma sucursal obligatoria| E[5. Enviar a Autorización]
    E -->|Autorizadores independientes| F[6. Decidir Autorización]
    F -->|Aprobada| G[7. Generar Orden de Pago]
    G -->|Simulación bancaria| H[8. Ejecutar Orden de Pago]
    H -->|Confirmación bancaria| I[9. Aplicar Pago a Cuotas]
    I -->|Pago aplicado| J[10. Generar Asiento Contable]
    J -->|Debe == Haber y Periodo Abierto| K[11. Contabilizar Asiento]
```

1. **Recepción del Comprobante:** Registrado tras la orden de compra y guía de remisión.
2. **Validación de Tres Vías (`POST /api/comprobantes-proveedor/{id}/validar`):** Contrasta proveedor, moneda, líneas, cantidades, precios unitarios e importes.
3. **Generación de CxP (`POST /api/comprobantes-proveedor/{id}/generar-cuenta-por-pagar`):** Se crea la obligación financiera y sus cuotas asociadas. Si ya existe, el Backend responde 409 y el FrontEnd bloquea la duplicación.
4. **Programación de Pago (`POST /api/programaciones-pago`):** El `PROGRAMADOR_PAGOS` selecciona cuotas validadas. `ContextoSucursalFinanzasService` valida que todas pertenezcan estrictamente a la misma sucursal.
5. **Envío a Autorización (`POST /api/programaciones-pago/{id}/enviar-autorizacion`):** Pasa de estado Borrador a EnRevisión. Requiere `rowVersion`.
6. **Autorización (`PATCH /api/programaciones-pago/{id}/autorizaciones/{autId}/decision`):** El `AUTORIZADOR_PAGOS` aprueba, rechaza u observa. Se aplica el principio de separación de funciones (el creador no puede autorizar su propio pago, error 403). Requiere `rowVersion`.
7. **Generación de Orden (`POST /api/programaciones-pago/{id}/generar-orden-pago`):** Tras la aprobación total, se emite la orden con la cuenta bancaria de débito y `rowVersion`.
8. **Ejecución Bancaria (`POST /api/ordenes-pago/{id}/ejecutar`):** Se conecta al simulador académico bancario. La referencia bancaria se normaliza con `.trim().toUpperCase()`. Requiere `rowVersion`.
9. **Aplicación del Pago (`POST /api/pagos-proveedor/{id}/aplicar`):** Se aplica el pago a las cuotas programadas. Requiere `rowVersionPagoProveedor` y `rowVersionProgramacionPago`.
10. **Generación de Asiento (`POST /api/pagos-proveedor/{id}/generar-asiento-contable`):** Se genera el asiento en estado `Propuesto`.
11. **Contabilización (`POST /api/asientos-contables/{id}/contabilizar`):** El `CONTADOR` valida que `Debe == Haber` y confirma el asiento con `rowVersion`.

---

## 4. Estrategia de Concurrencia Optimista (RowVersion) en FrontEnd

Para garantizar la integridad y evitar sobreescrituras concurrentes:
- Todas las entidades mutables (`ProgramacionPago`, `AutorizacionPago`, `OrdenPago`, `PagoProveedor`, `AsientoContable`, maestros bancarios y contables) incluyen su `rowVersion: string`.
- Los DTOs de mutación (`PATCH`, `POST`, `PUT`) envían de forma obligatoria el `rowVersion` actual.
- Ante una respuesta `409 Conflict`, `ErrorFinanzasService` activa el flag `errorConcurrencia = true` en el componente consumidor y muestra un mensaje amigable:
  > *"Los datos fueron modificados por otro usuario o el estado cambió. Por favor recargue los datos."*
- Se dispone de un botón de recarga explícita que ejecuta una nueva petición `GET` para obtener el `rowVersion` fresco.
- **Bajo ninguna circunstancia** el FrontEnd reintenta automáticamente un guardado tras recibir un error `409`.

---

## 5. Estrategia de Manejo de Errores y Códigos HTTP

El servicio centralizado `ErrorFinanzasService` (`error-finanzas.service.ts`) procesa todos los errores HTTP de forma uniforme:

| Código HTTP | Significado en Finanzas | Manejo en FrontEnd |
|---|---|---|
| `400 Bad Request` | Fallo de validación de negocio o formato DTO. | Extrae `mensaje` o mapea diccionario `errores` inline en el formulario. |
| `401 Unauthorized` | Token expirado o ausente. | `jwtInterceptor` redirige al usuario a `/login`. |
| `403 Forbidden` | Permiso insuficiente o conflicto de separación de funciones. | Muestra advertencia clara. Por ejemplo: *"No tiene asignada esta autorización o el creador no puede autorizar su propio pago."* |
| `404 Not Found` | Recurso inexistente o fuera de alcance. | Notificación de recurso no encontrado. |
| `409 Conflict` | Conflicto de concurrencia (`RowVersion`) o estado inválido. | Activa `errorConcurrencia = true` y ofrece recargar sin auto-retry. |
| `0 Connection Refused` | Falla de conexión con la API Backend. | Mensaje: *"No se pudo conectar con el servidor Backend."* |

---

## 6. Aislamiento y Contexto de Sucursal

El servicio `ContextoSucursalFinanzasService` (`contexto-sucursal-finanzas.service.ts`) gobierna las reglas territoriales:
1. **Regla de oro de programación:** Todas las cuotas agrupadas en una única programación de pago deben pertenecer estrictamente a la **misma sucursal**.
2. Si el usuario intenta programar cuotas de sucursales mixtas, la validación reactiva del formulario falla y bloquea el botón de envío con el mensaje:
   > *"Todas las cuotas de una programación deben pertenecer a la misma sucursal."*
3. **Derivación de usuario y auditoría:** Ningún request DTO envía `usuarioId`, `usuarioEjecutorId`, `creadoPorUsuarioId`, `modificadoPorUsuarioId` ni `sucursalId` forzado. El Backend deriva dicha identidad y alcance a partir de los Claims del JWT validado.

---

## 7. Resultados del Build y Pruebas

### Build de Producción (`npm run build`)
- **Estado:** `EXIT 0` (Exitoso)
- **Compilador Angular:** v22.1.0 (Standalone)
- **Initial Chunk Total:** `644.10 kB` (Transferencia estimada: `125.97 kB`).
- **Advertencias de Presupuesto (Preexistentes):**
  - Presupuesto inicial superado por `144.10 kB` (presupuesto base `500 kB`).
  - `planeamiento-compartido.css` superado por `1.09 kB` (presupuesto base `15 kB`).

### Pruebas Unitarias de Finanzas (`npx ng test --watch=false`)
- **Total Pruebas Financieras:** 50 pruebas implementadas.
- **Aprobadas:** 50 (100% éxito).
- **Desglose de Suites Financieras:**
  1. `contexto-sucursal-finanzas.service.spec.ts` (4 pruebas) - PASS
  2. `error-finanzas.service.spec.ts` (6 pruebas) - PASS
  3. `servicios-finanzas.spec.ts` (4 pruebas) - PASS
  4. `navegacion-finanzas.spec.ts` (5 pruebas) - PASS
  5. `pantallas-finanzas.spec.ts` (20 pruebas) - PASS
  6. `role.guard.spec.ts` (4 pruebas) - PASS
  7. `jwt.spec.ts` (3 pruebas) - PASS
  8. `tiene-rol.directive.spec.ts` (3 pruebas) - PASS
  9. `comprobantes-proveedor.spec.ts` (1 prueba) - PASS

---

## 8. Guía de Ejecución Local

### Requisitos Previos
- Node.js v20+ o v22+ (`node --version`)
- npm v10+ o v11+ (`npm --version`)
- Angular CLI v22+

### Comandos de Ejecución
1. Instalar dependencias (si es primera vez):
   ```bash
   npm install
   ```
2. Ejecutar servidor de desarrollo con proxy:
   ```bash
   npm start
   # o bien: npx ng serve --proxy-config proxy.logistica.json
   ```
3. Ejecutar pruebas unitarias:
   ```bash
   npx ng test --watch=false
   ```
4. Compilar para producción:
   ```bash
   npm run build
   ```

---

## 9. Variables de Entorno Requeridas

El proyecto cuenta con dos entornos tipados en `src/environments/`:

### Desarrollo (`src/environments/environment.development.ts`)
```typescript
export const environment = {
  production: false,
  apiUrl: '/api', // Utiliza proxy inverso hacia el backend en desarrollo
};
```
*Si se ejecuta sin proxy (conexión directa CORS):*
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5247/api',
};
```

### Producción (`src/environments/environment.ts`)
```typescript
export const environment = {
  production: true,
  apiUrl: '/api', // Nginx / reverse proxy enruta hacia el backend
};
```

---

## 10. Simulador Académico: Cómo Probar el Flujo Completo

Para ejecutar y probar la solución de extremo a extremo sin afectar infraestructura bancaria real:
1. Iniciar sesión con un usuario con rol `ANALISTA_CXP`.
2. Dirigirse a `/contabilidad/cuentas-por-pagar/comprobantes` y seleccionar un comprobante en estado `Registrado`.
3. Hacer clic en **Validación Documentaria** (`POST /api/comprobantes-proveedor/{id}/validar`). Inspeccionar las coincidencias de tres vías.
4. Hacer clic en **Generar Cuenta por Pagar** (`POST /api/comprobantes-proveedor/{id}/generar-cuenta-por-pagar`). Verificar que se generan las cuotas.
5. Iniciar sesión o cambiar a rol `PROGRAMADOR_PAGOS`. Ir a `/contabilidad/cuentas-por-pagar/programar/{id}`, seleccionar las cuotas de la misma sucursal e indicar importe y fecha.
6. Enviar a autorización (`POST /api/programaciones-pago/{id}/enviar-autorizacion`).
7. Iniciar sesión con un usuario diferente con rol `AUTORIZADOR_PAGOS`. En `/contabilidad/pagos/autorizaciones`, aprobar la programación.
8. Como `PROGRAMADOR_PAGOS`, generar la orden de pago seleccionando la cuenta bancaria origen.
9. Iniciar sesión como `EJECUTOR_TESORERIA`. En `/contabilidad/pagos/ordenes`, seleccionar la orden y ejecutar con el simulador académico (`POST /api/ordenes-pago/{id}/ejecutar`), ingresando una referencia bancaria y confirmando el monto.
10. En `/contabilidad/pagos/proveedores`, aplicar el pago registrado a las cuotas (`POST /api/pagos-proveedor/{id}/aplicar`) y luego hacer clic en **Generar Asiento Contable**.
11. Iniciar sesión como `CONTADOR`. En `/contabilidad/contable/asientos`, verificar el asiento cuadrado (`Debe == Haber`) y presionar **Contabilizar**.

---

## 11. Operaciones Ausentes del Contrato Backend

Durante la auditoría contra `docs/frontend-finanzas-api-contract.md`, se identificó:
1. **Endpoint de validación documentaria:** El contrato establece estrictamente `POST /api/comprobantes-proveedor/{id}/validar`. El endpoint alternativo `/validar-documentacion` **no existe en el contrato ni en el Backend**.
2. **Listado global de órdenes de pago:** El contrato define la generación (`POST /api/programaciones-pago/{id}/generar-orden-pago`) y la ejecución (`POST /api/ordenes-pago/{ordenPagoId}/ejecutar`), pero no define un `GET /api/ordenes-pago` independiente con paginación general. Las órdenes se consultan y operan a partir de sus respectivas programaciones autorizadas.
3. **Listado global de pagos a proveedores:** El contrato define `POST /api/pagos-proveedor/{id}/aplicar`, `POST .../{id}/generar-asiento-contable` y `GET .../{id}/asiento-contable`. La obtención inicial del pago se efectúa mediante la respuesta de la ejecución bancaria académica.
4. **Sub-maestros auxiliares no contractualizados:** Las pantallas de monedas, tipos de cambio, tipos de comprobante, condiciones de pago, centros de costo, motivos de bloqueo y motivos de rechazo se mantienen mapeadas a la vista base reutilizable (`PantallaBase`), respetando que no hay endpoints CRUD definidos en el contrato financiero actual.
