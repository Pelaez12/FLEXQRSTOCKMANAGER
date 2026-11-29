# Contrato de API propuesto

Especificación para implementar; estas rutas **no existen todavía**. Prefijo propuesto `/api/v1`. Autorización y pertenencia se verifican en backend. Importes enteros en céntimos, cantidades enteras positivas, moneda PEN y fechas UTC.

La app local ya tiene rutas `/api/products`, `/api/products/images`, `/api/products/archive`, `/api/inventory/count`, `/api/sales`, `/api/cash`, `/api/customers`, `/api/dashboard`, `/api/audit` e `/api/integrations`, restringidas al mismo equipo. No equivalen a este contrato remoto autenticado y todavía no escriben en D1. El catálogo de D1 sí está creado/importado; ver `08-CLOUDFLARE-D1.md`.

## Rutas públicas limitadas de la tienda

| Método y ruta | Solicitud | Resultado y controles |
|---|---|---|
| `GET /catalog/availability?sku=...` | SKU público, lista limitada | Disponible/agotado/sin contar y revisión. No entrega costos, caja o datos de clientes |
| `POST /checkout/orders` | `{items:[{sku,quantity}], delivery_option}` | Pedido, total calculado, reserva y credencial opaca de consulta; no acepta precio del cliente |
| `POST /checkout/orders/{id}/attempts` | Método de pago y credencial del pedido | Intento y parámetros públicos de Checkout. Un intento incierto bloquea otro cobro hasta conciliar |
| `POST /checkout/attempts/{id}/charge` | `source_id` tokenizado, email y datos mínimos requeridos | Resultado normalizado o continuación 3DS. Referencia e importe salen de la base, no del navegador |
| `POST /checkout/attempts/{id}/authentication` | Resultado del proceso 3DS según contrato validado | Backend valida y continúa el mismo intento; no marca pagado por el retorno del navegador |
| `GET /checkout/orders/{id}/status` | Credencial opaca vinculada al pedido | Pendiente, autenticación, confirmado o en revisión; sin datos privados innecesarios |

Para creación de pedido y de intento, usar una cabecera **propia** `Idempotency-Key`: alcance por sesión/usuario y operación, cuerpo normalizado y huella guardados. Misma clave y mismo cuerpo devuelven lo anterior; cuerpo distinto produce 409. Esto no afirma soporte de esa cabecera en Culqi.

El costo de envío y cualquier descuento se validan en servidor antes de congelar el total. Datos obligatorios y condiciones de envío se acuerdan antes del checkout final.

## Rutas internas del administrador

| Ruta | Roles previstos | Controles |
|---|---|---|
| `GET /admin/dashboard?from&to&channel` | Propietario / consulta autorizada | Límites de fecha, agregaciones por Lima, sin duplicación por pagos o eventos |
| `GET /admin/inventory` | Inventario / cajero / propietario | Paginar y filtrar por SKU/código XL/talla/color |
| `POST /admin/inventory/counts` | Inventario / propietario | Conteo por variante, motivo, usuario, versión de saldo; no sobrescribir ventas intermedias |
| `POST /admin/inventory/movements` | Inventario / propietario | Entradas/ajustes documentados, motivo obligatorio y trazabilidad |
| `POST /admin/sales` | Cajero | Misma reserva y finalizador comercial del canal web |
| `POST /admin/sales/{id}/manual-payments` | Cajero autorizado | Sesión, medio, evidencia/referencia e idempotencia; no fingir captura Culqi |
| `POST /admin/cash-sessions` | Cajero | Caja sin turno abierto incompatible y fondo inicial |
| `POST /admin/cash-sessions/{id}/movements` | Cajero / propietario | Ingreso o retiro, importe y motivo; no contabilizar Culqi como efectivo |
| `POST /admin/cash-sessions/{id}/close` | Cajero / propietario | Efectivo contado, diferencia, bloqueo del cierre e historial |
| `POST /admin/payments/{id}/refunds` | Propietario / permiso específico | Límite acumulado, referencia de devolución, estado real y doble envío controlado |
| `POST /admin/returns` | Inventario con aprobación | Recepción física, condición y cantidad independiente del reembolso |

## Webhook y tareas privadas

- `POST /integrations/culqi/webhook`: autenticación del proveedor por confirmar, bandeja durable, verificación remota y respuesta sin información del administrador.
- Conciliador programado: intentos inciertos, eventos pendientes, referencias pagadas sin efecto local y devoluciones en curso. Cada ejecución tiene cursor y registro de errores.
- Vencedor de reservas: coordina con estados de pago y proveedor; no compite sin bloqueo con el finalizador.
- Outbox: aviso de venta, actualización de disponibilidad y notificaciones después del commit.

## Estados internos normalizados

- Intento: `created`, `processing`, `requires_authentication`, `unknown`, `captured`, `failed`.
- Pedido/pago comercial: `pending_payment`, `paid`, `paid_stock_conflict`, `cancelled`, `expired`, `partially_refunded`, `refunded`.
- Reserva: `active`, `consumed`, `released`.
- Preparación: `unfulfilled`, `preparing`, `ready`, `delivered`, `returned`.

Son nombres del sistema propio, no campos literales garantizados por Culqi. La referencia SQLite implementa un subconjunto señalado en su esquema.

## Errores y registros

400 para formato inválido; 401/403 por acceso; 404 sin divulgar pedidos ajenos; 409 por falta de stock, versión o clave contradictoria; respuesta de continuación para autenticación; estado «en verificación» ante resultado incierto. Mensajes al comprador en español, sin llaves, trazas, tokens ni contenido bancario.

Cada operación correlaciona `request_id`, `order_id`, `attempt_id` e identificadores del proveedor. Las métricas no dependen de logs de texto: se consultan documentos y movimientos persistidos.
