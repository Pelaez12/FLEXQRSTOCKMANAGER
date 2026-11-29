# Plan de implementación y datos necesarios

Actualización 28/10/2026: administrador local implementado, 41 pruebas aprobadas y base Cloudflare D1 creada/importada. La fase 1 sigue incompleta por autenticación, variantes y conexión de ambos canales; el POS/caja y parte del dashboard funcionan localmente. Prioridades y criterios vigentes: `10-BRECHAS-SHOPIFY.md`.

## Fase 1. Base operativa

Entregar administrador con autenticación, catálogo, variantes, importación idempotente de códigos y conteo de apertura. Base compartida, movimientos y auditoría. Sin cantidades, bloquear ventas de esa variante. Aceptación: importar de nuevo no duplica modelos ni cambia los códigos asignados.

## Fase 2. Venta en tienda y caja

Venta mediante SKU/foto/código XL, cobros manuales autorizados, sesión de caja, ingresos/retiros y cierre. Misma reserva del stock que usará la web. Aceptación: caja física excluye medios digitales; una venta deja documento y salida trazables.

## Fase 3. Culqi en la web

Añadir carrito/checkout al sitio público con precios del servidor. Integrar el adaptador sandbox, 3DS, intentos, webhook durable y conciliación. Desplegar aislado de secretos del escaparate. Aceptación: una transacción exitosa real de prueba produce un pago, una venta y una salida, aunque se reproduzca varias veces el aviso.

## Fase 4. Dashboard y conciliación

Hoy, mes a mes, canales, unidades, ticket medio, efectivo, devoluciones, pagos en revisión y abonos. Aceptación: datos reales del libro de operaciones; meses sin datos no llevan valores inventados.

## Fase 5. Operación completa

Devoluciones físicas, compras/proveedores, etiquetas y lector, costos y margen, exportaciones y evaluación de comprobantes electrónicos. Copias de seguridad y alertas. La necesidad y proveedor de facturación se decide aparte del cobro con Culqi.

## Lo que necesitaremos del negocio

| Dato/decisión | Para qué |
|---|---|
| Cantidad por SKU, talla/color o pieza única | Apertura del stock real |
| Costos por unidad y gastos que se desean registrar | Margen y progreso económico |
| Fondo inicial, cajeros y usuarios | Caja y permisos |
| Efectivo, terminal, Yape/transferencia y otros medios usados en tienda | Conciliación por cuenta |
| Entrega en tienda/envío, destinos y tarifas | Total del pedido y preparación |
| Reservas, cambios, devoluciones y situaciones de pago tardío | Reglas operativas |
| Cuenta CulqiOnline habilitada y métodos aprobados | Sandbox y posterior producción |
| Acceso de configuración del backend y dominio | Secretos, endpoint y webhook |
| Presupuesto/alojamiento preferido y necesidades de continuidad | Elegir base, backups y autenticación |
| Historial de ventas y gastos, si existe | Comparaciones mensuales históricas |

No hacen falta contraseñas o llaves privadas en este documento. El propietario o una persona autorizada las ingresará directamente en el entorno del servidor.

## Alcance que permanece sin ejecutar

No se ha publicado una API Worker ni conectado web/manager a D1. Hay endpoints HTTP locales y dashboard, pero no cobro Culqi, roles remotos o sincronización automática. La D1 se creó mediante la cuenta conectada, sin publicar secretos ni cambiar DNS. No se cobraron tarjetas. La siguiente etapa es conectar esa base a una API privada y migrar ambos canales.
