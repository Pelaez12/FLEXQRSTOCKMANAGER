# Auditoría de preparación

Fecha: 28/10/2026. Alcance: datos publicados, Excel confirmado, diseño e invariantes del modelo de referencia. **No es una auditoría de un sistema productivo desplegado ni una certificación de Culqi.**

## Resultado ejecutivo

**App local operativa y base D1 creada; conexión compartida y Culqi pendientes.** El servicio pasa 22 pruebas y la referencia del ledger otras 19. D1 contiene 236 productos, 367 referencias fotográficas y 20 tablas, sin cantidades inventadas ni ventas sintéticas. Evidencia en `08-CLOUDFLARE-D1.md`; diagnóstico funcional vigente en `10-BRECHAS-SHOPIFY.md`.

## Datos comprobados

Resultado de `python scripts/preparar_catalogo.py`, contrastando las instantáneas web del 28/10/2026 con el Excel confirmado:

| Comprobación | Resultado |
|---|---|
| Prendas publicadas | 179 |
| Accesorios publicados | 57 |
| Identidades importables | 236 |
| Códigos de inventario únicos y completos | 236 |
| Diferencias detectadas de nombre/categoría/precio entre fuentes comparadas | 0 |
| Cantidades físicas desconocidas | 236 |
| Costos e historial de ventas disponibles en estas fuentes | No |
| Compra habilitada en el catálogo de preparación | Ninguna |

Evidencia: `../data/auditoria-datos.json`, con hashes SHA-256 de las tres fuentes. Datos preparados: `../data/catalogo-importacion.json`. No contiene ventas sintéticas ni cantidades inventadas. Los códigos asignados en el Excel se conservaron.

## Hallazgos y acciones

| ID | Prioridad | Hallazgo | Acción y responsable | Estado |
|---|---|---|---|---|
| A01 | Bloqueante | Fichas confirmadas pero sin unidades físicas | Propietario/inventario: contar por variante o pieza y cargar apertura | Pendiente |
| A02 | Bloqueante | La web y el manager aún no consultan el mismo servicio | Desarrollo: API Worker privada y conexión de ambos canales | D1 creada; API compartida pendiente |
| A03 | Bloqueante | No se probó la cuenta Culqi, llaves, webhook o 3DS | Propietario configura acceso sandbox; desarrollo prueba y documenta | Pendiente |
| A04 | Alta | POS y web podrían prometer la misma última unidad | Reservas y confirmación atómicas comunes a ambos canales | Demostrado en SQLite; falta integración productiva |
| A05 | Alta | Respuesta directa, webhook y conciliación pueden repetir un pago | Unicidad por evento, recurso y efecto; aplicar un solo finalizador | Demostrado localmente |
| A06 | Alta | Pago y base de datos no comparten commit | Intento durable, estado incierto, consultas y reparación idempotente | Diseño; fallo local probado, reconciliador real pendiente |
| A07 | Alta | Pago diferido puede llegar después de liberar unidades | Alinear expiraciones y retener en incertidumbre; cola de conflicto/devolución | Conflicto local probado; política y sandbox pendientes |
| A08 | Alta | Webhook falso puede aparentar pago | Autenticación del panel + consulta del recurso + comprobación de pertenencia | Límite de confianza local probado; autenticación HTTP pendiente |
| A09 | Alta | Un segundo cargo diferente no es un duplicado técnico descartable | Conservar dinero recibido, marcar exceso y resolver devolución | Demostrado localmente |
| A10 | Alta | Una devolución de dinero no acredita retorno de mercancía | Separar reembolso y recepción física | Reembolso parcial/idempotente probado; recepción por implementar |
| A11 | Alta | Administrador expondría costos/caja si se publica como catálogo | Autenticación, permisos, API privada y pruebas de acceso | Pendiente |
| A12 | Media | Cobros podrían confundirse con efectivo, depósitos o beneficio | Indicadores separados, importación de comisiones y costos | Separación de efectivo probada; conciliación/margen pendientes |
| A13 | Media | No hay historia mensual en el catálogo | Capturar operaciones desde inicio; importar historia solo si se suministra | Pendiente de datos |
| A14 | Alta | Recuperación de base y auditoría no validadas | Respaldos, restauración y permisos antes de producción | Pendiente |

## Pruebas ejecutadas

Comando: `python -m unittest discover -s reference -v`.

**19 de 19 aprobadas** en la referencia local:

1. Stock desconocido no se reserva.
2. Reservar no genera ingresos.
3. Precio del servidor y rechazo de importe alterado.
4. Clave de pedido con carrito distinto se rechaza.
5. Repetir reserva no retiene dos veces.
6. Mismo evento y otro evento del mismo cargo producen una sola salida/cobro.
7. Evidencia no verificada no modifica stock.
8. Moneda/entorno incorrectos y autenticación pendiente/fallo no confirman.
9. Vencimiento libera una sola vez.
10. Pago tardío con unidades aún disponibles puede asignarse.
11. Pago tardío después de venta presencial registra conflicto y dinero, sin stock negativo.
12. Fallo entre salida y asiento revierte toda la transacción local.
13. Segundo cargo distinto se conserva para revisión, sin segunda salida.
14. Referencia de pago ya usada no paga otro pedido.
15. Reembolso pendiente/completado se registra una vez y no repone mercancía.
16. Acumulación de reembolsos no supera el cobro.
17. Efectivo esperado excluye cobros digitales.
18. Reserva de varias líneas revierte si una no tiene unidades.
19. Dos conexiones SQLite compitiendo por la última unidad: una reserva y un rechazo.

## Límites expresos de estas pruebas

SQLite usa `BEGIN IMMEDIATE` y serializa escrituras de esta referencia. Esto **no prueba** el despliegue, colas o concurrencia de la futura API Worker/D1. `VerifiedPayment` representa evidencia ya verificada por un adaptador privado: no verifica realmente una firma, credenciales HTTP, 3DS o la API Culqi. No se probaron webhooks reales, importes bancarios, impuestos, facturación, roles, envío, cierres por cajero ni restauración de respaldos. La app local sí prueba conteo, archivo/restauración, imágenes, caja, idempotencia y rollback mediante `tests/test_store.py`.

## Condiciones de salida a producción

- Conteo inicial y variantes revisados; reservas y stock compartidos para cada canal.
- Backend/base/auth implementados y verificados con permisos mínimos y secretos protegidos.
- Sandbox: aprobación, denegación, 3DS, abandono, duplicados, evento falso, timeout tras cargo, webhook perdido, pago diferido y devolución parcial/completa.
- Comprobar estados y mecanismos exactos de la cuenta Culqi. Resolver discrepancias de documentación mediante respuestas reales y soporte.
- Prueba de carga simultánea tienda/web en la misma última unidad sobre la base definitiva.
- Reconciliar un día de operación contra medios de pago y efectivo contado. Comisiones y abonos identificados.
- Restaurar un respaldo en entorno separado y comprobar pedidos, movimientos y pagos.
- Validación del propietario con un flujo completo de tienda y otro web antes de autorizar cobros reales.

No hay una calificación de seguridad ficticia. Lo aprobado corresponde solo a controles locales enumerados; lo pendiente permanece visible.
