# Fuentes oficiales consultadas

Consulta: 28/10/2026. Las decisiones propias de Xiliana se identifican como propuestas en cada documento. No se copiaron llaves ni datos de tarjeta de ejemplos de terceros.

| Fuente | URL | Uso |
|---|---|---|
| Loyverse Dashboard | https://help.loyverse.com/es/help/using-dashboard | Indicadores y periodos de comparación |
| Alegra POS Perú | https://www.alegra.com/peru/punto-venta/ | Funciones del punto de venta |
| Apertura/cierre Alegra | https://ayuda.alegra.com/esp/movimientos-de-caja | Fondo y cierre contado |
| Odoo POS | https://www.odoo.com/es_ES/app/point-of-sale-features | Variantes, caja y stock |
| Shopify POS | https://www.shopify.com/es/pos | Referencia de unificación tienda/web |
| Culqi Checkout Custom | https://docs.culqi.com/es/documentacion/checkout/checkout-custom | Checkout y envío de token al backend |
| Culqi cargos | https://docs.culqi.com/es/documentacion/pagos-online/cargo-unico/cargos/ | Relación de cobro con pedido |
| Culqi órdenes | https://docs.culqi.com/es/documentacion/pagos-online/ordenes-de-pago/ordenes/ | Pagos diferidos y expiración |
| Culqi webhooks | https://docs.culqi.com/es/documentacion/pagos-online/webhooks/ | Notificaciones y configuración |
| Referencia API Culqi | https://apidocs.culqi.com/ | Recursos, autenticación y eventos |
| Culqi 3DS | https://docs.culqi.com/es/documentacion/culqi-3ds/v1/configuracion/ | Autenticación adicional |
| Reportes Culqi | https://docs.culqi.com/es/documentacion/pagos-online/operaciones/reportes/ | Conciliación de operaciones |
| Devoluciones Culqi | https://ayuda.culqi.com/portal/es/kb/articles/como-realizo-la-devolucion-de-una-venta-culqionline | Devoluciones y alternativa API |
| Manual Culqi Shopify | https://docs.culqi.com/pdf/manual_shopify.pdf | Evidencia histórica de opción de autenticación; requiere corroboración actual |
| PostgreSQL | https://www.postgresql.org/docs/current/explicit-locking.html | Diseño de concurrencia |

## Evidencia propia

- Instantáneas de catálogo de la web de Xiliana descargadas el 28/10/2026 en `../data/`.
- Excel de inventario confirmado del 27/10/2026, con códigos asignados por solicitud del propietario.
- Comparación reproducible mediante `../scripts/preparar_catalogo.py`.
- Modelo y pruebas locales en `../reference/`.

## Incertidumbres que no se presentan como hechos

Mecanismo exacto de autenticación del webhook, formatos terminales específicos de la cuenta, reintentos y garantías de idempotencia de Culqi, comisión particular, abonos contratados, métodos habilitados y requisitos finales de producción. Deben verificarse con la cuenta del comercio y sandbox.
