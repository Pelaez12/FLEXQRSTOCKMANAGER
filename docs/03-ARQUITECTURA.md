# Arquitectura y datos

## Propuesta

Conservar el sitio estático de Xiliana. Decisión vigente del propietario: **Cloudflare D1**, con API Worker compartida y administrador privado adaptable a móvil. La base `xiliana-boutique` ya existe en ENAM; la API compartida y su autenticación están pendientes. El administrador local funciona con SQLite hasta conectarlo. Ver `08-CLOUDFLARE-D1.md`.

La propuesta inicial de PostgreSQL queda sustituida. D1 requiere sentencias preparadas y operaciones batch para confirmar cambios atómicos; no trasladar bloqueos de fila PostgreSQL ni `BEGIN IMMEDIATE` del servicio local. [API oficial D1](https://developers.cloudflare.com/d1/worker-api/d1-database/).

```mermaid
erDiagram
    PRODUCTS ||--o{ VARIANTS : contiene
    VARIANTS ||--o{ STOCK_MOVEMENTS : registra
    VARIANTS ||--o{ RESERVATION_LINES : reserva
    ORDERS ||--|{ ORDER_LINES : contiene
    VARIANTS ||--o{ ORDER_LINES : identifica
    ORDERS ||--o{ PAYMENTS : recibe
    PAYMENTS ||--o{ REFUNDS : devuelve
    ORDERS ||--o{ RESERVATIONS : retiene
    PAYMENTS ||--o{ FINANCIAL_ENTRIES : contabiliza
    CASH_SESSIONS ||--o{ CASH_MOVEMENTS : agrupa
    WEBHOOK_EVENTS ||--o{ PAYMENT_OBSERVATIONS : origina
```

## Entidades y restricciones previstas

| Entidad | Campos y controles principales |
|---|---|
| products | ID interno, tipo prenda/accesorio, ID XL o código web, nombre, categoría, foto, URL; identidad única por fuente |
| variants | SKU único y estable, atributos, costo, precio en céntimos, conteo pendiente/realizado, unidades físicas y reservadas no negativas |
| stock_movements | Variante, cantidad con signo, tipo, documento, usuario, motivo; efecto único por línea y operación |
| orders / order_lines | Canal, estado comercial, moneda, total calculado en servidor, precios/descuentos/envío congelados, cantidades positivas |
| reservations / lines | Pedido, variantes, cantidades, vigencia, estado activo/consumido/liberado; asignación atómica |
| payment_attempts | Pedido, intento, clave idempotente y huella del cuerpo, estado incierto/autenticación/confirmado/fallo; no reintentar a ciegas |
| payments | Proveedor, entorno, tipo de recurso e ID únicos, pedido, importe verificado, estado normalizado, fecha y referencia |
| webhook_events | Proveedor, entorno e ID de evento únicos, huella, hora, procesamiento y reintentos; contenido mínimo sin datos de tarjeta |
| payment_observations | Evidencia de consultas al proveedor, tracking ID, estado anterior/nuevo y correlación |
| financial_entries | Captura, reembolso, comisión y abono separados; referencia única de efecto; importes enteros |
| refunds / returns | Reembolso financiero separado de devolución de mercancía; cantidades e importes acumulados limitados al original |
| cash_sessions / movements | Fondo, caja/cajero, aperturas/cierres, ingresos/retiros y efectivo contado; no editar cierres sin reverso |
| audit_log / outbox | Actor, operación y momento; tareas de notificación pendientes con reintentos tras commit |

El esquema de referencia ejecutable es deliberadamente menor: cubre reserva, pago e inventario para probar sus invariantes. No representa todas estas tablas de producción.

## Transacción de pago y última unidad

1. Bloquear pedido y saldos de variantes en orden estable para evitar interbloqueos.
2. Comprobar versión del pedido, reserva, entorno, moneda e importe verificado. El ID del recurso debe pertenecer al intento creado por nuestro servidor.
3. Si ese efecto ya existe, devolver el resultado previo. Evento distinto del mismo cargo tampoco repite el movimiento.
4. Registrar el pago verificado. Si hay reserva válida, consumirla y descontar las unidades físicas. Crear salida, venta, entrada financiera y outbox en la misma transacción.
5. Si la reserva se perdió y otro canal vendió la unidad, guardar `paid_stock_conflict`: el dinero existe pero no se promete entrega. Registrar importe por resolver y activar devolución o solución autorizada. Nunca ocultar el cobro ni permitir stock negativo.
6. Confirmar la transacción. Correo, notificaciones y actualización del dashboard se ejecutan después con reintentos.

La llamada a Culqi y el commit local no son una sola transacción distribuida. Por eso se guardan intentos antes de llamar, se reconcilian respuestas inciertas y se procesan notificaciones repetidas.

## Reservas y pagos diferidos

- Propuesta inicial para tarjetas: reserva de 15 minutos, ajustable tras validar 3DS. El trabajo de vencimiento debe consultar/considerar intentos iniciados; no liberar un pago incierto sin conciliación.
- Para órdenes diferidas, alinear vigencia de reserva con la ventana de pago o mantener el stock apartado hasta confirmar expiración en Culqi. No usar una reserva de 15 minutos para un código que sigue pagable por horas.
- La referencia local permite probar el conflicto tardío. El calendario real y las carreras webhook/vencimiento quedan para integración.

## Seguridad y operación

Backend con secretos fuera del frontend; API pública de checkout limitada a carrito y estado mínimo por credencial opaca; administrador con autenticación, permisos y registro de acciones. CORS restringido, validación de entradas, limitación de frecuencia, CSRF según el mecanismo de sesión, y prohibición de leer costos desde rutas públicas.

No almacenar PAN/CVV. Evitar documentos personales en metadata. Aplicar HTTPS, respaldo y restauración comprobada, actualización controlada de dependencias y trazabilidad sin secretos en logs. Política de retención y comprobantes quedan por acordar. No habilitar modo offline de escritura en la primera versión.
