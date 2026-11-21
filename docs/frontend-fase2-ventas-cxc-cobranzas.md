# Documentación Técnica FrontEnd — Fase 2: Ventas, CxC, Cobranzas, Asientos y Libros

> **Estado:** `FRONTEND FASE 2 IMPLEMENTADO Y PREPARADO` (verificado con build Angular, proxy local independiente y suites automatizadas con mocks HTTP; pendiente de validación visual interactiva contra el Backend local en vivo).
> **Fuente de verdad contractual:** `docs/frontend-contabilidad-finanzas-api-contract.md`.

---

## 1. Arquitectura

- **Framework:** Angular 22 (Standalone Components, Lazy Loading por ruta, `ReactiveFormsModule` / `FormsModule`).
- **Estilos:** Bootstrap 5.3.8 + Bootstrap Icons + utilidades compartidas (`FormatoMonedaPipe`, `obtenerClaseBadgeEstado`, `estaVencidaCuentaPorCobrar`, `formatearReferenciaCobranza`, `descargarBlobCsv`).
- **Infraestructura reutilizada:** `API_CONFIG` (`environment.apiUrl`), `jwtInterceptor`, `roleGuard`, `*appTieneRol`, `ErrorFinanzasService`, `ContextoSucursalFinanzasService`, `AlmacenService`, `CatalogosService`, `CuentasBancariasService`, `AsientosContablesService`.
- **Prohibiciones respetadas:** Sin `any` en contratos productivos, sin URLs hardcodeadas, sin envío de `usuarioId`, `creadoPorUsuarioId`, `modificadoPorUsuarioId`, `cuentaContableId` en cobranzas, `sucursalId` forzado en ventas ni costos manuales.

---

## 2. Contrato, Servicios y Modelos

### Modelos TypeScript (`src/app/core/models/finanzas/`)
- `cliente.ts`: `ClienteListaDto`, `ClienteDetalleDto`, `CrearClienteDto`, `CrearClienteResponseDto`.
- `venta.ts`: `VentaListaDto`, `VentaDetalleDto`, `VentaLineaDto`, `CrearVentaDto`, `CrearVentaLineaDto`, `AnularVentaDto`, `ComprobanteVentaListaDto`, `ComprobanteVentaDetalleDto`.
- `cuenta-por-cobrar.ts`: `CuentaPorCobrarListaDto`, `CuentaPorCobrarDetalleDto`, `CuotaCuentaPorCobrarDto`, `MovimientoCuentaPorCobrarDto`, `GenerarCuentaPorCobrarResponseDto`, `FiltrosCuentaPorCobrar`.
- `cobranza-cliente.ts`: `CobranzaClienteListaDto`, `CobranzaClienteDetalleDto`, `CrearCobranzaClienteDto`, `ConfirmarCobranzaDto`, `AplicarCobranzaDto`, `AplicacionCobranzaDto`, respuestas de confirmación y aplicación.
- `contabilidad-fase2.ts`: `GenerarReconocimientoVentaResponseDto`, `GenerarCostoVentaResponseDto`, `GenerarDestinoCompraResponseDto`, `GenerarAsientoCobranzaResponseDto`, `AsientoContableDetalleDto`.
- `libros-contables.ts`: `LibroDiarioConsultaDto`, `LibroDiarioLineaDto`, `LibroDiarioPaginadoDto`, `LibroMayorConsultaDto`, `LibroMayorCuentaDto`, `LibroMayorMovimientoDto`, `BalanceComprobacionDto`, `BalanceComprobacionLineaDto`.

### Servicios HTTP (`src/app/core/services/finanzas/`)
| Servicio | Métodos y Endpoints Literales |
|---|---|
| `ClientesService` | `GET /api/clientes`, `POST /api/clientes` |
| `VentasService` | `GET /api/ventas`, `GET /api/ventas/{id}`, `POST /api/ventas`, `POST /api/ventas/{id}/anular` |
| `ComprobantesVentaService` | `GET /api/comprobantes-venta`, `GET /api/comprobantes-venta/{id}`, `POST /api/comprobantes-venta/{id}/generar-cuenta-por-cobrar` |
| `CuentasPorCobrarService` | `GET /api/cuentas-por-cobrar`, `GET /api/cuentas-por-cobrar/{id}`, `GET /api/cuentas-por-cobrar/{id}/movimientos` |
| `CobranzasClienteService` | `GET /api/cobranzas`, `GET /api/cobranzas/{id}`, `GET /api/cobranzas/{id}/aplicaciones`, `POST /api/cobranzas`, `POST /api/cobranzas/{id}/confirmar`, `POST /api/cobranzas/{id}/aplicar` |
| `ContabilidadFase2Service` | `POST /api/asientos-contables/reconocimiento-venta/{id}`, `POST /api/asientos-contables/costo-venta/{id}`, `POST /api/asientos-contables/destino-compra/{id}`, `POST /api/asientos-contables/cobranza/{id}` |
| `LibrosContablesService` | `GET /api/contabilidad/libro-diario`, `GET /api/contabilidad/libro-diario/exportar`, `GET /api/contabilidad/libro-mayor`, `GET /api/contabilidad/balance-comprobacion`, `GET /api/contabilidad/balance-comprobacion/exportar` |

---

## 3. Rutas, Menú, Roles y Separación de Funciones

Todas las rutas lazy-loaded están registradas en `src/app/modules/contabilidad/contabilidad.routes.ts` y reflejadas en `src/app/core/config/menu.config.ts`:

- **Grupo `Ventas y cuentas por cobrar`:**
  - `/contabilidad/ventas-cxc/clientes`
  - `/contabilidad/ventas-cxc/ventas` y `/contabilidad/ventas-cxc/ventas/:id`
  - `/contabilidad/ventas-cxc/comprobantes` y `/contabilidad/ventas-cxc/comprobantes/:id`
  - `/contabilidad/ventas-cxc/cuentas-por-cobrar` y `/contabilidad/ventas-cxc/cuentas-por-cobrar/:id`
  - `/contabilidad/ventas-cxc/cobranzas`, `/contabilidad/ventas-cxc/cobranzas/nueva` (`requiereEscritura: true`) y `/contabilidad/ventas-cxc/cobranzas/:id`
- **Grupo `Contabilidad` (nuevas opciones):**
  - `/contabilidad/contable/operaciones-venta`
  - `/contabilidad/contable/libro-diario`
  - `/contabilidad/contable/libro-mayor`
  - `/contabilidad/contable/balance-comprobacion`

### Separación de Funciones y Territorialidad
- **`ANALISTA_CXC`**: clientes, ventas, comprobantes, generar CxC, consultar CxC y registrar cobranzas (`Registrada`). No confirma ni aplica cobranzas ni contabiliza asientos.
- **`VENDEDOR_CAJERO`**: clientes y ventas (registro/anulación). Sin acceso a generación de CxC, cobranzas bancarias ni asientos.
- **`EJECUTOR_TESORERIA`**: confirma (`Registrada -> Confirmada`) y aplica (`Confirmada -> Aplicada`) cobranzas con verificación de separación de funciones frente al creador. No registra ventas ni contabiliza asientos.
- **`CONTADOR`**: genera asientos de reconocimiento de venta, costo de venta, destino de compra y cobranza; contabiliza asientos (`Propuesto -> Contabilizado`); consulta Libro Diario, Libro Mayor y Balance de Comprobación.
- **`AUDITOR` / `GERENCIA`**: estrictamente solo lectura; sin botones de escritura.
- **`ADMIN_ERP`**: bloqueado en operaciones financieras.
- **Territorialidad:** `ContextoSucursalFinanzasService` provee la sucursal activa; todo rechazo `403` territorial o SoD se interpreta mediante `ErrorFinanzasService`.

---

## 4. Flujo Funcional Cubierto

1. **Clientes y Ventas:** Alta validada sin duplicados locales, líneas con cantidad/precio positivos, productos no repetidos, confirmación antes de enviar, derivación de sucursal y costo en servidor.
2. **Comprobantes y CxC:** Generación idempotente de CxC (`CREADO` / `EXISTENTE`). Consulta de cuotas y trazabilidad de movimientos (`RegistroInicial`, `AplicacionCobranza`). Regla estricta de vencimiento (`saldoPendiente > 0` y estado distinto de `Cobrada`/`Anulada`).
3. **Cobranza Parcial y Total:** Resumen previo obligatorio (saldo anterior, importe a aplicar, saldo posterior esperado, estado esperado `ParcialmenteCobrada` o `Cobrada`), envío obligatorio de `rowVersionCobranza` y `rowVersionCuentaPorCobrar`, recarga posterior de cobranza y CxC, bloqueo del botón con texto `"Cobranza ya aplicada"`.
4. **Asientos Fase 2:** Generación individual e idempotente (`VENTA_MERCADERIA`, `COSTO_VENTA`, `DESTINO_COMPRA_MERCADERIA`, `COBRANZA_CLIENTE`) y contabilización únicamente cuando `estado === 'Propuesto'`, `Debe === Haber`, `RowVersion` presente y rol `CONTADOR`.
5. **Libros y Exportación CSV:** Libro Diario paginado + CSV oficial, Libro Mayor respetando naturaleza y saldos acumulados del Backend, Balance de Comprobación con alertas explícitas ante descuadre + CSV oficial.

---

## 5. RowVersion, Idempotencia y Errores

- **RowVersion:** Enviado en anulación de ventas, confirmación de cobranzas, aplicación de cobranzas (`rowVersionCobranza` + `rowVersionCuentaPorCobrar`) y contabilización de asientos. Ante `409 Conflict` de concurrencia optimista, se activa `errorConcurrencia` y se muestra `"Recargar datos"` sin reintento automático.
- **Idempotencia:** Los servicios distinguen `201 Created` (`CREADO`) de `200 OK` (`EXISTENTE`). Nunca se reintenta un `POST` automáticamente y se previene doble clic en todos los botones críticos.
- **Errores HTTP:** `400`, `401`, `403` (rol, territorialidad, separación de funciones), `404`, `409`, `422` (prerrequisitos como efectivo sin Caja o falta de costo valorizado en Kardex) y `500` (mensaje genérico) centralizados en `ErrorFinanzasService`.

---

## 6. Proxy Local, Ejecución Local y Pruebas

### Configuración de Proxy Local (`proxy.local.json`)
Para validar localmente sin alterar el proxy remoto de Azure (`proxy.logistica.json`):
- Archivo: `proxy.local.json` apuntando `/api` a **`http://localhost:5027`** (`secure: false`, `changeOrigin: true`).
- Script npm: **`npm run start:local`** (ejecuta `ng serve --configuration development --proxy-config proxy.local.json` en `http://localhost:4200`).
- El proxy `proxy.logistica.json` permanece intacto apuntando al Backend en Azure.

```bash
npm run build
npx ng test --watch=false --include="src/app/**/*finanz*.spec.ts"
npx ng test --watch=false --include="src/app/shared/**/*.spec.ts"
```

Suites de Fase 2 creadas:
- `src/app/core/services/finanzas/servicios-finanzas-fase2.spec.ts`
- `src/app/modules/contabilidad/pages/fase2/pantallas-finanzas-fase2.spec.ts`
- `src/app/layout/components/top-nav/navegacion-finanzas-fase2.spec.ts`
- `src/app/shared/utils/finanzas-fase2.util.spec.ts`

---

## 7. Guía de Validación Integrada de Solo Lectura por Rol

Antes de probar, asegurar que el Backend local responde `200 OK` en `GET http://localhost:5027/api/salud` e iniciar el FrontEnd con `npm run start:local`. Ingresar contraseñas únicamente de forma interactiva (no guardar credenciales ni tokens).

> **Acciones prohibidas durante esta validación:** No pulsar *Registrar*, *Anular*, *Generar CxC*, *Confirmar*, *Aplicar*, *Generar asiento* ni *Contabilizar* (solo operaciones `GET`).

1. **`ANALISTA_CXC` (`cxc@tiendasmass.pe`):**
   - Dashboard muestra `Contabilidad y Finanzas`. Menú muestra Clientes, Ventas, Comprobantes, Cuentas por cobrar, Cobranzas, Diario, Mayor y Balance.
   - Consultar Cliente #1 (`20990000001` — `CLIENTE PRUEBA FASE 2 S.A.C.`), Venta #1 (`VTA-2026-000001`, `Confirmada`, Base `S/ 100.00`, IGV `S/ 18.00`, Total `S/ 118.00`), Comprobante (`FACTURA F002-21112456`, `Emitido`, con CxC), CxC (`CXC-2026-000001`, Saldo `S/ 0.00`, `Cobrada`, no `Vencida`, 1 cuota y 3 movimientos `0→118→68→0`) y Cobranzas (`COB-2026-000001` `50.00 Aplicada`, `COB-2026-000002` `68.00 Aplicada`). Sin botones de confirmar, aplicar ni contabilizar.
2. **`EJECUTOR_TESORERIA` (`tesoreria@tiendasmass.pe`):**
   - Consultar `COB-2026-000001` (`50.00`, saldo `68.00`) y `COB-2026-000002` (`68.00`, saldo `0.00`): ambas `Aplicada`, leyenda `"Cobranza ya aplicada"`, sin botones de volver a confirmar/aplicar, sin `Operaciones contables de ventas` y sin botones de venta/CxC.
3. **`CONTADOR` (`contabilidad@tiendasmass.pe`):**
   - En `Operaciones contables de ventas`, consultar únicamente por ID los asientos existentes `3`, `4`, `5`, `6` y `7` (todos `Contabilizado`, líneas cuadradas, `referencia` visible en líneas, insignia `"Asiento contabilizado"` y sin botón `Contabilizar`).
   - Consultar Libro Diario (`14` registros, `Debe S/ 273.65`, `Haber S/ 273.65`), Libro Mayor, Balance (`CuadraMovimientos = Sí`, `CuadraSaldos = Sí`) y descargar CSV mediante `GET`.

---

## 8. Diferencias Contractuales Corregidas y Limitaciones Permanentes

### Diferencias Corregidas
- Priorización de `linea.referencia` (`referencia -> descripcion -> glosa -> '—'`) en `OperacionesContablesFase2` y `AsientosContables`.
- Editor multi-CxC / multi-cuota en `CobranzaDetalle` enviando `aplicaciones[]` en un único `POST` con `RowVersion` por cada CxC y validación de duplicados y suma máxima.
- Manejo explícito de `409 Conflict` al generar CxC (`ComprobantesVenta` y `ComprobanteVentaDetalle`) con enlace `"Ver CxC"` o recarga del servidor sin repetir `POST`.
- Trazabilidad completa (`movimientoInventarioId`, `kardexId`, `kardexValorizadoId`) en `VentaDetalleFase2`.
- Filtro `centroCostoId` en `LibroDiario`, `LibroMayor` y `BalanceComprobacion`.
- Manejo diferenciado de errores `403` vs catálogo vacío para almacenes y productos en `VentasFase2` (sin degradación silenciosa).
- Accesos rápidos de Fase 2 en `PanelContabilidad` filtrados estrictamente por `*appTieneRol`.

### Limitaciones que Permanecen
- **Condiciones de pago:** El contrato vigente no expone `GET /api/condiciones-pago`, por lo que `condicionPagoId` se mantiene como entrada numérica sin inventar endpoints.
- **Efectivo y Caja:** Pendientes de implementación del módulo Caja; las pantallas bloquean `EFECTIVO` y advierten que estará disponible cuando se implemente Caja. No se utiliza la cuenta bancaria `1041` como caja.
- **Notas de crédito / débito y reversión de cobranzas:** Pendientes para fases posteriores.
- **Edición / eliminación de clientes:** No implementadas porque el contrato vigente solo expone `GET /api/clientes` y `POST /api/clientes`.
- **Regularización histórica de inventario (Kardex vs cuenta 2011):** No se realiza ningún ajuste desde Angular; requiere un proceso contable controlado en Backend y un endpoint dedicado si en el futuro se desea mostrar una alerta automatizada.
