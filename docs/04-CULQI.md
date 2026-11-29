# Culqi en la web pública de Xiliana

Investigación de documentación oficial al 28/10/2026. El nombre del proveedor es **Culqi**.

## Funciones verificadas y límites de la evidencia

- El Checkout Custom captura/tokeniza y entrega un token al frontend, que debe enviarlo al backend. Admite configurar medios de pago y usa una orden previa para medios diferidos. Esto no sustituye la creación y verificación del cobro. [Checkout oficial](https://docs.culqi.com/es/documentacion/checkout/checkout-custom).
- Los cargos permiten relacionar el cobro con un pedido mediante metadata. Nuestro servidor añadirá únicamente identificadores propios y conservará la referencia devuelta. [Cargos](https://docs.culqi.com/es/documentacion/pagos-online/cargo-unico/cargos/).
- Las órdenes tienen identificador, número y expiración, y permiten vincular operaciones diferidas con el pedido comercial. Deben tratarse como un flujo distinto de la tokenización de tarjetas. [Órdenes](https://docs.culqi.com/es/documentacion/pagos-online/ordenes-de-pago/ordenes/).
- Culqi documenta notificaciones servidor a servidor configurables en su panel. Su recepción sirve para iniciar comprobación y conciliación. [Webhooks](https://docs.culqi.com/es/documentacion/pagos-online/webhooks/).
- Existe autenticación 3DS con configuración por operación. No tratar una solicitud de autenticación adicional como pago terminado. [Culqi 3DS](https://docs.culqi.com/es/documentacion/culqi-3ds/v1/configuracion/).

## Operaciones de API a preparar

Base documentada: `https://api.culqi.com/v2`. Autenticación de servidor mediante llave secreta Bearer, separando pruebas y producción. Importe en céntimos y moneda `PEN`.

| Operación del adaptador | Recurso previsto |
|---|---|
| Crear/consultar cargo | `POST /charges`, `GET /charges/{id}` |
| Crear/consultar orden diferida | `POST /orders`, `GET /orders/{id}` |
| Consultar evento | `GET /events/{id}` |
| Crear/consultar devolución | `POST /refunds`, `GET /refunds/{id}` |

Eventos inicialmente considerados: `charge.creation.succeeded`, `charge.capture.succeeded`, `order.status.changed` y eventos de devolución. La referencia indica que la creación de cargo puede devolver HTTP 200 si requiere 3DS, frente a 201 de creación. No interpretar cualquier 2xx como cobro confirmado. [Referencia API oficial](https://apidocs.culqi.com/).

## Flujo web propuesto

1. El navegador envía SKU y cantidad. El servidor recalcula precios, descuentos y envío; crea pedido, reserva e intento idempotente.
2. El navegador abre el Checkout con llave pública y parámetros emitidos por el servidor. La llave secreta nunca viaja a la página.
3. Para tarjeta/token, el backend crea el cargo y gestiona la continuación 3DS que corresponda. Para orden diferida, espera la confirmación autoritativa del proveedor.
4. Una respuesta validada del servidor, un webhook y una conciliación posterior convergen en **el mismo finalizador de pago**.
5. Solo el finalizador puede transformar reserva en salida y registrar la venta. El navegador consulta el estado del pedido; no ejecuta el descuento de stock.

Ejemplo conceptual de solicitud del backend, con datos sintéticos:

```json
{
  "amount": 64900,
  "currency_code": "PEN",
  "source_id": "TOKEN_OBTENIDO_EN_CHECKOUT",
  "email": "cliente@example.com",
  "capture": true,
  "metadata": {"order_id": "ID_INTERNO", "attempt_id": "INTENTO_INTERNO"}
}
```

El ejemplo no contiene una llave ni se ha enviado. Los campos adicionales exigidos por el comercio, antifraude y 3DS se validarán antes de implementar el adaptador.

## Verificación y autenticación del webhook

- Leer el cuerpo con límite de tamaño. Validar esquema y aceptar `data` como cadena JSON u objeto solo según la versión efectivamente observada.
- Aplicar la autenticación configurada en el panel. Un manual oficial anterior muestra «Activar autenticación», pero el contrato exacto de cabeceras/credenciales debe comprobarse en la cuenta actual. **No se ha verificado una firma HMAC en la documentación consultada y no se presupone.** [Manual oficial de configuración](https://docs.culqi.com/pdf/manual_shopify.pdf).
- Consultar el evento y/o recurso con credenciales de servidor. Verificar entorno, pertenencia al comercio/pedido/intento registrado, moneda, importe y captura/pago definitivo.
- Crear una bandeja durable de eventos y procesarlos con reintentos. Confirmar recepción solo después de persistir. Si no se puede persistir, responder error para no fingir éxito.
- Comparar el ID, no solo email o descripción. Un webhook con un ID existente pero de otro pedido se rechaza para ese pedido.
- Estado normalizado interno `captured` no es un nombre garantizado de campo de Culqi. El adaptador debe mapear las respuestas reales y sus variantes; enum y marca de pago quedan por verificar con fixtures sandbox.

## Reintentos y duplicados

No se encontró una garantía oficial suficiente para basar este diseño en una cabecera de idempotencia del proveedor. Aplicar idempotencia propia por petición, huella del cuerpo, intento, recurso y efecto comercial. Un timeout después de enviar un cargo deja el intento **incierto**: consultar/conciliar antes de permitir un cargo nuevo. No repetir automáticamente un POST de cobro por un simple timeout.

## Comisiones, abonos y devoluciones

Venta, cobro y abono bancario tienen fechas y estados distintos. Guardar comisión y neto reales cuando se conozcan. Conciliar el identificador del proveedor con el pedido, sin asumir tarifas. El panel y la API permiten elaborar reportes; no sustituyen nuestros movimientos. [Reportes oficiales](https://docs.culqi.com/es/documentacion/pagos-online/operaciones/reportes/).

Un reembolso solicitado no se contabiliza como completado hasta verificar su resultado. La devolución puede ser parcial; el total acumulado no supera el cobro. La reposición de prendas requiere recepción física independiente. [Ayuda oficial sobre devoluciones](https://ayuda.culqi.com/portal/es/kb/articles/como-realizo-la-devolucion-de-una-venta-culqionline).

## Pendiente con Culqi antes de habilitar cobros

Cuenta/comercio habilitados, llaves sandbox, mecanismos del webhook, estados exactos y 3DS, métodos contratados, expiración de órdenes, límites y tarifa particular. Configurar secretos directamente en el backend. No compartirlos por chat. No se han creado cargos ni accedido al panel del propietario.
