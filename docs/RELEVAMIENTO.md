# Relevamiento técnico y funcional: Finnegans BI

## Resumen ejecutivo

Finnegans BI cumple los requerimientos centrales del README. Facturación tiene evolución mensual por empresa, mix por Nivel 1, ranking de clientes y drill-down por mes y por cliente. Composición muestra el aging por comprobante y suma la deuda de varios clientes. Los permisos por usuario se aplican del lado del servidor. Los usuarios valoran la herramienta y la base técnica es sencilla y fácil de mantener.

Al verificar el código confirmé **tres grupos de problemas que afectan la confianza en los números**:
1. El filtro global de Cliente no se aplica en Facturación.
2. La deuda de Composición no descuenta notas de crédito ni anticipos.
3. Los días de mora quedan fijos en la fecha de carga.

También hay **riesgos operativos y de seguridad que conviene cerrar ya**: las cargas no corren dentro de una transacción, hay un `DROP TABLE` automático al arrancar, el secreto del JWT tiene un valor por defecto y los permisos quedan guardados en el token durante 12 horas.

Con 1 sprint de estabilización y 2 de evolución, la herramienta pasa de mostrar reportes a apoyar la gestión. Lo que más valor agrega: KPIs con comparación contra el año anterior, una página de Cobranzas con aging de toda la cartera y proyección por vencimiento, historial de la deuda, exportación a Excel y una ficha 360 por cliente. Casi todo se arma con datos que ya están en la base.

## Qué está bien hecho

- **SQL parametrizado en todos los endpoints.** No hay riesgo de SQL injection. Lo único que se interpola son constantes del servidor (`backend/src/routes/data.ts`, por ejemplo `EMPRESA_CANON_SQL` en :8).
- **Permisos aplicados en el servidor** (cc, dv, clientes, empresas) en casi todos los endpoints de datos y catálogos, no solo en el front. Los routers están protegidos con `requireAuth` y `requireAdmin` (`data.ts:6`, `admin.ts:7`).
- **Drill-down en Facturación bien pensado.** Tocar una barra abre el detalle del mes y tocar un cliente abre su ficha, sin perder el contexto (`frontend/src/pages/Facturacion.tsx:177-240`).
- **Filtros globales con modo "Solo estos" / "Ocultar estos"**, compartidos entre páginas mediante un Context.
- **Deuda combinada con desglose por aging en Composición**, que resuelve un caso real de cobranzas (`Composicion.tsx:315-399`).
- **Lectura tolerante de los Excel de Cuenta Corriente y Composición.** `findCol` normaliza acentos (`procesar_cc.ts:63-87`), `toNum` entiende el formato argentino (`procesar_cc.ts:32-47`) y las fechas se fijan a mediodía UTC para evitar el corrimiento de un día.
- **Fecha de la última carga visible en el sidebar** (`Layout.tsx:24-36`), que importa porque la carga es manual.
- **Seguridad básica correcta.** bcrypt con costo 12, error genérico en el login, `/setup` bloqueado cuando ya hay usuarios y Drive con scope de solo lectura.

## Urgente: bugs y riesgos confirmados

| # | Problema | Archivo:línea | Fix propuesto | Esfuerzo |
|---|---|---|---|---|
| 1 | **El filtro global de Cliente no se aplica en Facturación.** `buildParams` no tiene `clientesModo` ni `clientesSeleccionados` en sus dependencias, así que conserva valores viejos. El `useEffect` de Facturación tampoco escucha cambios de cliente. El detalle del mes arma los params a mano y omite el filtro de clientes y el período. | `frontend/src/hooks/useGlobalFilters.tsx:76`, `Facturacion.tsx:134`, `Facturacion.tsx:185-192`, `:224-232` | Agregar las dos dependencias. Usar `useEffect(fetchData, [buildParams])` y usar `buildParams()` también en `handleBarClick` y `handleClienteClick`. | S |
| 2 | **Composición infla la deuda.** Usa el saldo neto solo para decidir si incluye al cliente, pero después guarda únicamente las filas positivas (`if (item.saldo <= 0) continue`). Las notas de crédito y los anticipos se descartan. Ejemplo: factura de 100 y NC de -80 aparece como deuda de 100. | `backend/src/services/etl/procesar_cc.ts:371-388` | Guardar también las filas negativas con `tipo='credito'` y mostrar Facturas abiertas / Créditos / Neto. Calcular los KPIs sobre el neto, o aplicar los créditos por FIFO antes del aging. | S-M |
| 3 | **Días de mora y aging fijos en la fecha de carga.** `dias` se calcula con `hoy` durante el ETL y se guarda. `cc_saldos.aging` usa `NOW()` del momento de la carga. | `procesar_cc.ts:340-342`, `procesar_cc.ts:243-257` | No guardar días ni tramos. Calcularlos al consultar: `CURRENT_DATE - venc_comp`, más un `CASE` en una vista SQL. | S |
| 4 | **Deuda vencida de Cuenta Corriente sin descontar cobros.** `saldo_vencido` suma `GREATEST(debe-haber,0)` de cada fila con vencimiento pasado. Los cobros están en otras filas, así que nunca restan. El vencido puede superar al saldo y `overdue_ratio` puede pasar de 100%. | `procesar_cc.ts:238-262` | Tomar el vencido de `cc_composicion` (comprobantes abiertos) o aplicar los haberes por FIFO con ventanas SQL. Como mínimo, `LEAST(saldo_vencido, saldo_actual)`. | M |
| 5 | **`/kpis` muestra la deuda global a cualquier usuario autenticado.** Las dos queries de `cc_saldos` no tienen `WHERE`. Hoy ninguna pantalla lo usa, pero el endpoint está expuesto. | `backend/src/routes/data.ts:333-334` | Extraer un helper `clienteScope(r, query)` (el bloque está copiado en :28-31, :49-52, etc.) y aplicarlo. Otra opción: eliminar `/kpis` y `/facturas` hasta usarlos. | S |
| 6 | **Cargas sin transacción.** `TRUNCATE` en autocommit y después un `INSERT` por fila. Si una carga falla a mitad de camino, la tabla queda vacía o incompleta para todos. Además es lenta. | `procesar.ts:49`, `procesar_cc.ts:128, 188, 237, 268, 376` | `pool.connect()` con `BEGIN/COMMIT/ROLLBACK`, insert masivo con `unnest` en lotes y `pg_advisory_xact_lock` para que dos cargas no corran a la vez. | M |
| 7 | **`initDb` puede borrar todos los datos al arrancar.** Si no encuentra 3 columnas en `information_schema` (sin filtrar por schema), ejecuta `DROP TABLE facturas, cc_saldos, cc_movimientos, cc_composicion CASCADE`. | `backend/src/db.ts:20-28` | Eliminar el DROP, filtrar por `table_schema = current_schema()` y adoptar migraciones versionadas. | S |
| 8 | **`JWT_SECRET` con valor por defecto `"secret"`.** Si falta la variable en Railway, cualquiera puede firmar un token con rol admin. | `backend/src/middleware/auth.ts:34`, `backend/src/routes/auth.ts:36` | Abortar el arranque si falta o mide menos de 32 caracteres (`config.ts` con validación). | S |
| 9 | **Rol y permisos guardados en el JWT por 12h.** `requireAuth` confía en el contenido del token sin consultar la DB. Revocar permisos o borrar un usuario no tiene efecto hasta que vence. | `middleware/auth.ts:34-42`, `routes/auth.ts:34-38` | Releer `role` y `restricciones` de `usuarios` por id (con caché de unos 60s) y rechazar el token si el usuario no existe. Agregar `GET /auth/me` para el front. | S |
| 10 | **Ciclo de re-render continuo en el uploader.** `handleUpload` se crea de nuevo en cada render y es dependencia del efecto. `register` hace `setConfig` con un objeto nuevo. El Provider entrega un `value` nuevo sin memo, la página que registró vuelve a renderizar y el ciclo se repite. | `frontend/src/hooks/useUploadSlot.tsx:21-23, 40-42`, `Facturacion.tsx:175` | Guardar `onFile` en un `useRef`, registrar solo cuando cambian `label` o `loading`, y memoizar el `value` del Provider. Confirmar con React Profiler. | S |
| 11 | **Handlers de admin sin try/catch** (todos menos POST /usuarios). En Express 4, un error deja la request colgada. El front (`Admin.tsx:63-76`) tampoco maneja el error. | `backend/src/routes/admin.ts:10-89` | Wrapper `asyncHandler` o `express-async-errors`, y try/catch con `toast.error` en el front. | S |
| 12 | **Criterio de empresa distinto entre el gráfico y el drill-down.** El gráfico usa `ILIKE '%LLC%'` y el detalle usa `NOT ILIKE '%S.A.%'` / `ILIKE 'TIARG S.A.%'`, así que los totales pueden no coincidir. | `data.ts:8` vs `data.ts:409-412` | Columna `empresa_canon` calculada en el ETL y usada en todos los endpoints. | S |
| 13 | **Notas de crédito con criterio inconsistente.** Se detectan con una lista fija de 2 nombres. `/facturacion-por-cliente` las resta y el resto de los endpoints las excluye, por eso el ranking no coincide con la ficha del cliente. | `procesar.ts:6-9`, `data.ts:586-587` | Detección con regex (`/nota de cr[eé]dito\|credit note/i`), guardar `tipo_comprobante` y usar una sola métrica de "facturación neta". | S |
| 14 | **Endpoints que exponen más de lo necesario.** CORS en `"*"` si falta `FRONTEND_URL`, `express.json` de 50MB, el handler global devuelve `err.message` crudo y no hay rate limiting en el login. | `backend/src/index.ts:22-23, 43-46`, `routes/auth.ts` | Quitar `cors()` (el front se sirve desde el mismo origen), usar helmet, bajar el JSON a 100kb, agregar `express-rate-limit` en `/api/auth` con `trust proxy` y devolver mensajes genéricos. | S |
| 15 | **Upload sin filtro de tipo y con `xlsx@^0.18.5`**, versión con CVEs conocidas (prototype pollution y ReDoS). | `backend/src/routes/etl.ts:9`, `backend/package.json:18` | `fileFilter` por extensión y magic number. Migrar a SheetJS 0.20.x desde cdn.sheetjs.com o a exceljs. | S |

## Quick wins (alto impacto, esfuerzo S)

1. **Fila de KPIs en Facturación** con `KpiCard` (existe y no se usa, `frontend/src/components/KpiCard.tsx`) más `/kpis` corregido según el urgente #5. Tarjetas: Facturado ARS, Facturado USD, NC como % de lo facturado, clientes activos, ticket promedio, deuda y % vencido.
2. **Corregir `cantidad_facturas`.** Hoy cuenta líneas y no comprobantes: usar `COUNT(DISTINCT empresa||documento||numero)` (`data.ts:388, 446, 454, 521, 532, 588`). Es requisito para que el ticket promedio sea correcto.
3. **Corregir el % de "Top clientes del mes".** Se calcula sobre la suma del top 10 y no sobre el total del mes, así que exagera la participación de cada cliente (`Facturacion.tsx:695-696`). Usar `resumen.facturado_ars`.
4. **Unificar `toNum` y `parseDate`** en `etl/parsers.ts`. El de facturación hace `replace(",", ".")` una sola vez (`procesar.ts:33-36`) y lee mal `"1.234,56"` cuando la celda llega como texto.
5. **Validar las columnas del Excel de facturación.** Hoy lee nombres exactos (`procesar.ts:41-100`) y carga ceros sin avisar si una columna cambia de nombre. Abortar con un mensaje claro y devolver `{filas_ok, filas_rechazadas, total_importe, rango_fechas}` para que el admin coteje contra el ERP.
6. **Composición: barra de aging de toda la cartera** sobre la tabla (clic en un tramo filtra la tabla), con orden por columna. El endpoint `/aging-summary` ya existe (`data.ts:601-622`).
7. **Bugs de React en Composición.** El fragment no tiene key (`Composicion.tsx:220-222`) y `c.comprobantes.sort()` modifica en el lugar datos que vienen de un `useMemo` (`:268-270`).
8. **Gráficos con empresas fijas.** `empresas = ["TIARG S.A.","TIARG LLC"]` está escrito a mano (`Facturacion.tsx:244`), así que un usuario restringido a la LLC ve una tarjeta S.A. vacía. Tomar las empresas de los datos.
9. **Avisar cuando una lista está truncada.** "Mostrando 200 de N" en los comprobantes (`data.ts:561`) y "ver todos" en Top clientes (`LIMIT 50` en `data.ts:593`, 20 en pantalla). Agrupar por cliente para evitar filas duplicadas.
10. **Barra de filtros según la página.** Ocultar o deshabilitar el período en Cuenta Corriente y Composición, donde no se envía, y ocultar la barra en Admin (`Layout.tsx:197`).
11. **Índices en la DB:** `facturas(cliente)`, `(fecha)`, `(linea_negocio)`, `(dim_valor)`, `cc_movimientos(cliente, fecha)`, `cc_composicion(cliente)`.

## Nuevas funcionalidades propuestas (por valor de negocio)

### 1. Página Cobranzas: aging de toda la cartera, DSO y próximos vencimientos (M)
- **Qué ve el usuario:** una barra apilada por tramo (Al día / 1-30 / 31-60 / 61-90 / +90) con monto y cantidad de clientes, y KPIs de deuda neta, % vencido, +90 días y DSO (deuda ÷ facturado de los últimos 90 días × 90). Debajo, una tabla "Vence en 7 / 15 / 30 días" y el Top 10 de morosos.
- **Back:** endpoints `/cobranzas/resumen` y `/cobranzas/proximos-vencimientos` sobre `cc_composicion` (con días calculados en SQL, ver urgente #3) más `facturas`, aplicando `clienteScope`.
- **Front:** página nueva `pages/Cobranzas.tsx`, reutilizando `KpiCard` y `AGING_COLORS`.

### 2. Proyección de cobranza por semana o mes según vencimiento (M)
- **Qué ve el usuario:** barras de "Cobranza esperada" por semana, con un tramo "Vencido" aparte. Al tocar una barra se ve el detalle por cliente. Es lo que más pide finanzas.
- **Back:** `/cobranza-proyectada` que agrupa `saldo_abierto` por `date_trunc('week', venc_comp)`.
- **Front:** sección dentro de Cobranzas.

### 3. Comparativo interanual y variaciones (M)
- **Qué ve el usuario:** un selector "Comparar con: año anterior / período anterior". En los gráficos mensuales aparecen barras fantasma del año previo, tarjetas de acumulado del año con su variación % y una columna "Var. %" en Top clientes y en el mix por Nivel 1.
- **Back:** `/facturacion-mensual?comparar=yoy` devuelve también la serie anterior (la tabla `facturas` ya tiene `anio` y `mes`).
- **Front:** `KpiCard` con prop `delta` y una serie extra en Recharts.

### 4. Exportar a Excel y estado de cuenta por cliente (M)
- **Qué ve el usuario:** un botón "Exportar" en Top clientes, Deudores, Deuda combinada (con columnas de aging), movimientos de Cuenta Corriente y comprobantes del cliente. Además, una vista imprimible "Estado de cuenta" para mandar al cliente.
- **Back:** `/export/:vista` que reutiliza los mismos filtros y genera el archivo con la librería xlsx en el servidor.
- **Front:** componente `DataTable` genérico con orden, búsqueda y exportación.

### 5. Historial de deuda (snapshots) y de cargas (M)
- **Qué ve el usuario:** en Cobranzas, la evolución de la deuda total y vencida por fecha de corte, para responder "¿la morosidad mejora o empeora?". En Admin, una pestaña "Historial de cargas" con quién subió qué archivo, cuándo, cuántas filas cargó y cuántas rechazó.
- **Back:** tablas `saldos_snapshot (fecha_corte, cliente, empresa, saldo, vencido, tramo)` y `etl_cargas (tipo, usuario, filename, sha256, filas_ok, filas_rechazadas, errores, status, tiempos)`, que se llenan dentro de la transacción de carga. Endpoints `/deuda-evolucion` y `/etl/cargas`.

### 6. Ficha 360 por cliente, terminando la página Clientes (M)
- **Qué ve el usuario:** `/clientes/:nombre` con lo facturado en los últimos 12 meses y su tendencia, mix por Nivel 1, deuda con aging, movimientos de Cuenta Corriente, última factura y último pago, NC como % de lo facturado y atraso promedio. Hoy la página dice "En desarrollo", ignora los filtros (`Clientes.tsx:17`) y cruza clientes por nombre en minúsculas.
- **Back:** `/cliente-360` que une las tres fuentes por `cliente_norm`.
- **Front:** reutilizar el panel de cliente de Facturación como página.

### 7. Metas o presupuesto de facturación (M)
- **Qué ve el usuario:** una línea de meta en el gráfico mensual, % de cumplimiento del mes y del acumulado del año, y un semáforo por Nivel 1.
- **Back:** tabla `metas (anio, mes, empresa, nivel1, monto)` cargada desde Admin o desde un Excel simple.

### 8. Concentración de clientes, Pareto/ABC (S)
- **Qué ve el usuario:** "Top 10 = X% de la facturación" y una curva de Pareto con clases A/B/C, tanto en Facturación como en Cobranzas.

### 9. Filtros en la URL y vistas guardadas (S-M)
- **Qué ve el usuario:** un link copiable con los filtros aplicados que se mantiene al recargar. Además, vistas guardadas por usuario en la tabla `ui_state`, que existe y no se usa.
- **Front:** `useSearchParams` en `useGlobalFilters.tsx:43-53`.

### 10. Ingesta automática desde Drive y alertas (M)
- **Ingesta:** un cron (servicio Cron de Railway llamando a un endpoint con token) que consulta `modifiedTime/md5Checksum` y procesa solo los archivos que cambiaron (`services/drive.ts`).
- **Alertas en la app:** aviso de "datos con más de N días sin actualizar" y "Novedades desde la última carga". Más adelante, un resumen semanal por email que respete los permisos de cada usuario.

### 11. Empresa y moneda en Cuenta Corriente y Composición (M)
- **Qué ve el usuario:** subtotales por empresa y moneda, y opcionalmente un selector de moneda (ARS / USD).
- **Back:** capturar las columnas Empresa y Moneda en `procesar_cc.ts` y filtrar los permisos por empresa directamente. Hoy se infiere desde `facturas` (`data.ts:30`).

## Mejoras técnicas / deuda técnica

- **Helper único de permisos y filtros** (`restrictions.ts`). El bloque `if (r.cc.length)…` está copiado en 6 o más endpoints con pequeñas diferencias (`data.ts:28-31, 49-52, 100-103, 126-129, 607-610`); el bug de `/kpis` salió de esa duplicación.
- **Tests y CI.** No hay tests, lint ni `.github/workflows` (verificado). Propuesta: vitest con Excels de muestra anonimizados para el ETL, supertest para los permisos por endpoint y un GitHub Action con `tsc --noEmit`, lint, test y `npm audit`.
- **Migraciones versionadas** (node-pg-migrate) en lugar de los `ALTER … IF NOT EXISTS` sueltos en `db.ts`.
- **Separar `Facturacion.tsx`** (alrededor de 900 líneas) en un hook de datos, utilidades de pivot con `useMemo` y componentes (`EmpresaBarChart`, `MixNivel1Chart`, `TopClientesTable`, `DetalleMesPanel`, `ClienteDrawer`, `SidePanel`).
- **`src/lib/format.ts`** con `Intl.NumberFormat('es-AR', {notation:'compact'})`. Hoy `fmt` está definido 4 veces y `fmtShort` no abrevia los negativos (`Facturacion.tsx:15-28`).
- **Pedidos que se pisan.** Ningún fetch se cancela. En Cuenta Corriente, si el usuario hace clic rápido en dos clientes, puede ver los movimientos de uno con el encabezado del otro (`CuentasCorrientes.tsx:53-64`). Propuesta: TanStack Query, o como mínimo `AbortController`.
- **Tipado:** `src/types/api.ts` con interfaces por endpoint y conversión de string a number en un solo lugar (hoy hay unos 60 `parseFloat(x || '0')` en el JSX).
- **Front de autenticación:** AuthContext, `/auth/me` al arrancar, el 401 resuelto con `navigate` en lugar de `window.location` (`api/index.ts:17`) y un ErrorBoundary global.
- **GlobalFilterBar:** extraer `<MultiSelectFilter>`, no recargar las 3 listas de opciones cada vez que se abre un dropdown, corregir la clase inválida `w-68` (`GlobalFilterBar.tsx:153`) y contar el período como filtro activo.
- **Operación:** `npm ci` y `engines.node` (`railway.toml:8`), logs con pino y request-id, `process.exit(1)` en `uncaughtException` (`index.ts:18-20`), healthcheck con `SELECT 1` y backups de Postgres verificados.
- **Validación con zod en admin.** Hoy `role` acepta cualquier valor (`admin.ts:31`). Impedir borrar al último admin o a uno mismo. Revisar si la tabla y los endpoints `/permisos` (`admin.ts:72-89`) siguen en uso, porque ningún middleware los consulta.
- **Accesibilidad:** cerrar paneles con Escape, `role="dialog"`, `aria-label` en los botones de ícono y filas navegables con teclado.
- **Rendimiento a futuro:** virtualizar las tablas largas, `React.lazy` por ruta y paginar `/facturas`, `/cc-composicion` y `/cc-saldos`.

## Roadmap sugerido

### Sprint 1: Estabilizar (alrededor de 2 semanas)

| Ítem | Esfuerzo |
|---|---|
| Filtro de Cliente en Facturación y drill-downs con `buildParams` (urgente #1) | S |
| Composición con créditos: neto, bruto y créditos (#2) | S-M |
| Días y aging calculados al consultar, más "Datos al dd/mm" (#3) | S |
| Vencido de Cuenta Corriente desde comprobantes abiertos (#4) | M |
| Helper `clienteScope` y corrección de `/kpis` (#5) | S |
| ETL transaccional con insert masivo y lock (#6) | M |
| Quitar el DROP de `initDb`, `JWT_SECRET` obligatorio y permisos leídos de la DB (#7, #8, #9) | S |
| Ciclo de re-render del uploader y try/catch en admin (#10, #11) | S |
| `empresa_canon`, detección de NC y `COUNT DISTINCT` de comprobantes (#12, #13, quick win 2) | S |
| Endurecer la API: helmet, rate limit, CORS, `fileFilter`, migrar xlsx y `npm audit fix` (#14, #15) | S |
| Validación de columnas y reporte de carga en el ETL | M |

### Sprint 2: Valor rápido (2-3 semanas)

| Ítem | Esfuerzo |
|---|---|
| Fila de KPIs en Facturación con variación contra el año anterior | S-M |
| Página Cobranzas: aging de toda la cartera, DSO y próximos vencimientos | M |
| Exportar a Excel (DataTable genérico) y estado de cuenta | M |
| Barra de aging, orden y filtro por tramo en Composición | S |
| Pareto/ABC y corrección del % del top del mes | S |
| Filtros en la URL y link compartible | S-M |
| Tests del ETL y de permisos, y CI en GitHub Actions | M |

### Sprint 3: Evolución (3-4 semanas)

| Ítem | Esfuerzo |
|---|---|
| Snapshots de deuda, gráfico de evolución y `etl_cargas`/auditoría en Admin | M |
| Proyección de cobranza por vencimiento | M |
| Ficha 360 por cliente (reemplaza Clientes "En desarrollo") | M |
| Metas o presupuesto con % de cumplimiento | M |
| Ingesta automática desde Drive y alertas de datos viejos | M |
| Empresa y moneda en Cuenta Corriente y Composición | M |
| Refactor de `Facturacion.tsx` y TanStack Query, migraciones versionadas | M |

## Hallazgos descartados o atenuados en la verificación

- **Duplicados unificados.** El filtro de Cliente, `/kpis` sin permisos, la falta de transacción en el ETL, `initDb` con DROP, xlsx/upload, NC/empresa y los KPIs sin usar aparecían en 2 a 4 informes. Quedan una sola vez arriba.
- **`getFullYear()/getMonth()` en hora local** (`procesar.ts:94-95`): atenuado. Railway corre en UTC y las fechas se fijan a mediodía UTC, así que hoy no produce errores. Queda como limpieza dentro del módulo de parsers.
- **Importes "1.234,56" mal leídos en facturación:** confirmado en el código, pero solo afecta celdas que llegan como texto. SheetJS suele devolver números, así que lo bajé a quick win y no a urgente.
- **Saldo de Cuenta Corriente tomado de una fila con fecha NULL** (`data.ts:83`, `ORDER BY fecha DESC`): el comportamiento de PostgreSQL es real (los NULL quedan primero), pero que pase depende de que el ETL deje filas sin fecha. Es plausible y no lo confirmé con datos. Fix barato: `NULLS LAST`.
- **"8 vulnerabilidades, 1 crítica" en dependencias:** no ejecuté `npm audit` en esta revisión. Solo confirmé `xlsx ^0.18.5` y `express ^4.19.2`. Hay que verificarlo al aplicar el urgente #15.
- **`dd/mm/yy` interpretado como fecha de EE. UU. en `parseDate`:** no lo verifiqué. Queda incluido en el módulo de parsers con tests.
- **Token en localStorage expuesto a XSS:** es un riesgo teórico. No encontré ningún vector de XSS (React escapa el texto que muestra). Queda como mejora a mediano plazo (cookie httpOnly) y no como urgente.
- **`confirm()` nativo en Admin:** es solo estético; el problema real de ese código es la falta de manejo de errores (urgente #11).
