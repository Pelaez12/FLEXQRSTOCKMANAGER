# Funcionalidades pendientes · FLEXQR Stock Manager

Auditoría del 28/10/2026 basada en las instrucciones del propietario, el código ejecutable actual y documentación oficial de Shopify. Shopify es una referencia de flujos; no se está migrando la boutique ni conectando una cuenta Shopify. Las prioridades son decisiones para Xiliana, no requisitos impuestos por Shopify.

## Conclusión

Ya hay una aplicación local funcional y una base D1 creada con el catálogo. **Todavía falta conectar web y administrador a una API compartida y verificar los pagos de Culqi.** Tener una base creada no activa sincronización, checkout o ventas por internet.

La prioridad es completar esa operación común. Añadir más gráficas antes de conectar ventas, conteos y pagos no aporta datos reales adicionales.

## Lo que ya funciona

| Solicitud | Estado comprobado |
|---|---|
| Inventario con códigos de Xiliana | 236 fichas reales; códigos conservados; cantidades físicas pendientes |
| Buscar, filtrar y ordenar por nombre | Funciona; código, categoría, precio y stock se mantienen en la misma fila |
| Añadir producto con imágenes | Funciona localmente: hasta 3 fotos, vista previa, principal y galería persistente |
| Archivar / restaurar | Funciona localmente; conserva fotos, stock e historial; bloquea venta del archivado |
| Punto de venta presencial | Carrito, cantidades, precio de servidor, efectivo/transferencia/terminal externo y vuelto |
| Caja | Apertura, entrada, retiro, cierre contado y diferencia; excluye dinero digital |
| Clientes | Alta y listado; selección del nombre al vender |
| Dashboard diario y mensual | Ventas confirmadas, unidades, tickets, promedio, medios y serie por periodo |
| Progreso y exportación | Agrupación mensual y CSV de inventario/ventas |
| D1 | `xiliana-boutique`: 20 tablas, 179 prendas, 57 accesorios y 367 referencias de fotos |
| Prevención de duplicados | Venta POS atómica e idempotente; referencia externa repetida rechazada |
| Separación de prueba | SQLite real y demostración independientes; D1 sin ventas sintéticas |

Evidencia: `server.py`, `store.py`, `app/app.js`, 22 tests del servicio, 19 del ledger y comprobaciones D1 en `cloudflare/remote-verification.json`. La prueba de navegador registró venta/vuelto/caja, orden alfabético, alta con foto, galería, archivo y restauración en demostración.

## P0 · Para operar web y tienda con el mismo stock

| ID | Falta | Resultado verificable para terminarla |
|---|---|---|
| F01 | API Worker compartida conectada a D1 | Manager y web leen la misma ficha y disponibilidad. Una operación en uno se refleja en el otro sin importar/exportar archivos |
| F02 | Inicio de sesión, roles y actor de auditoría | Propietario, cajero e inventario tienen permisos distintos; cada cambio registra usuario. Actualmente solo hay acceso local, sin cuentas |
| F03 | Conteo inicial y definición de variantes | Confirmar cantidades por pieza o talla/color. Los 236 stocks desconocidos no se convierten automáticamente en una unidad |
| F04 | Carrito web y checkout Culqi real | Intento durable, importe de servidor, recurso verificado, eventos autenticados, reintentos y conciliación. Un pago exitoso produce una salida y un ingreso; fallo o aviso falso no lo hace |
| F05 | Reservas y conflictos en la API D1 | Dos canales compiten por la última unidad y solo uno la obtiene. Vencimientos, pagos tardíos y pagos inciertos tienen una resolución trazable; SQLite no demuestra todavía ese despliegue |
| F06 | Bandeja de pedidos web y preparación | Estados de pago separados de preparado, listo para retiro, enviado y entregado; cancelación controlada. La tabla de ventas actual solo muestra pedidos pagados |
| F07 | Archivos remotos y operación recuperable | Fotos nuevas disponibles para web y manager mediante almacenamiento apropiado, por ejemplo R2; validación completa de imágenes; copia/restauración ensayada y alertas de errores. Hoy las fotos nuevas se guardan en este equipo |

Shopify combina POS y tienda online en una operación común. Esa capacidad sirve como referencia funcional para F01/F05/F06, sin asumir que usar Shopify o sus métodos de pago sea necesario. [Referencia oficial](https://help.shopify.com/en/partners/manage-clients-stores/pos).

La referencia de permisos distingue devoluciones, descuentos, caja y acceso a pedidos. FLEXQR aún no tiene esos roles o aprobaciones. [Permisos POS](https://help.shopify.com/en/manual/your-account/users/roles/permissions/pos-permissions).

## P1 · Gestión completa de la boutique

| ID | Funcionalidad pendiente | Situación actual y propuesta |
|---|---|---|
| F08 | Editar productos existentes y publicar por canal | Falta editar nombre, precio, descripción/categoría y galería, cambiar principal/reordenar fotos y controlar publicación. Alta y archivo local ya funcionan; no modifican automáticamente el escaparate |
| F09 | Variantes por talla/color con SKU propio | `size` y `color` son atributos simples. Falta relación modelo-variante y cantidades independientes; respetar los códigos existentes al introducirla |
| F10 | Kardex visible y estados de inventario | Hay ajustes auditados y movimientos internos. Falta pantalla de historia por SKU con responsable, razón, saldo, reservas, daños/cuarentena y entradas pendientes |
| F11 | Compras, proveedores y recepción | Falta registrar proveedor, orden de compra, costo, cantidad esperada y recepción parcial. Una recepción suma stock con trazabilidad, sin sustituir el conteo por una venta |
| F12 | Cambios, devoluciones y reembolsos operativos | El ledger de referencia prueba casos financieros; faltan pantallas/API/proveedor reales. Separar dinero devuelto de prenda físicamente recibida y revisada |
| F13 | Descuentos autorizados | Los precios de liquidación del catálogo ya se importan. Falta descuento por línea/carrito, motivo, límite por rol y precio/descuento histórico en la venta |
| F14 | Pagos parciales o divididos | Hoy cada venta usa un solo medio y se completa de inmediato. Faltan adelantos, saldo pendiente y combinación efectivo/transferencia sin inflar caja |
| F15 | Etiquetas y lector de códigos | Ya hay códigos de inventario. Falta generar etiquetas con esos códigos, buscar con escáner y agregar al carrito sin crear identidades nuevas |
| F16 | Clientes persistentes por ID | Hoy la venta guarda el nombre. Falta vincular ID de cliente, editar perfil, tratar duplicados y consultar su historial completo sin confundir homónimos |
| F17 | Costos, gastos y margen | No hay costos reales de apertura, costo histórico por línea ni libro de gastos. Falta separar ventas, cobros netos, costo y resultado; un retiro de caja no identifica por sí solo un gasto |
| F18 | Conciliación por medio | Caja funciona. Falta cruzar transferencias/terminal/Culqi con referencias y abonos, devoluciones y comisiones reales; no considerar un pago digital como efectivo del cajón |
| F19 | Reportes con filtros completos | Añadir fechas personalizadas, canal, producto, vendedor, devoluciones y comparación de meses. La comparación actual usa periodos anteriores de igual duración, no necesariamente el mismo tramo del mes anterior |
| F20 | Importación masiva revisable | Hay exportación CSV. Falta importador con vista previa, mapeo de códigos, errores por fila y detección de registros cambiados antes de confirmar |
| F21 | Auditoría navegable y controles de caja | Falta pantalla de auditoría, turnos por cajero, razón de diferencias y permisos para retiros/cierres. La auditoría de conteo actual se guarda, pero no se presenta como módulo |
| F22 | Tickets e impresión | Existe constancia interna en pantalla. Faltan impresión/PDF, reimpresión y envío autorizado; facturación electrónica peruana se evalúa como integración aparte si el negocio la necesita |

Shopify distingue existencias físicas, disponibles, comprometidas, no disponibles y entrantes. Para FLEXQR no se debe copiar literalmente su instante de descuento físico: aquí la decisión original descuenta la unidad comercial al confirmar el pago. Se documentará esa diferencia al implementar preparación/entrega. [Estados de inventario](https://help.shopify.com/en/manual/products/inventory/fundamentals/inventory-states).

El historial de Shopify muestra actividad, fecha y actor por variante; sus importaciones incluyen un valor anterior para detectar cambios concurrentes. Son referencias para F10/F20/F21. [Historia de ajustes](https://help.shopify.com/en/manual/inventory-and-locations/adjusting-inventory/adjustment-history), [CSV de inventario](https://help.shopify.com/en/manual/inventory-and-locations/setup/inventory-csv).

Las órdenes de compra registran productos, precios, cantidades y proveedor, con recepción de inventario vinculada. [Compras](https://help.shopify.com/en/manual/inventory-and-locations/purchase-orders/creating-purchase-orders).

Shopify contempla descuentos de carrito o línea y permisos asociados. Para FLEXQR se propone el mismo nivel de trazabilidad, conservando la liquidación actual como precio del catálogo. [Descuentos POS](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/discount-management/overview).

Los reportes de margen requieren costos registrados en el momento de venta. Por eso FLEXQR todavía no debe llamar «ganancia» al importe vendido. [Reportes de beneficio](https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/report-types/default-reports/profit-reports).

Shopify usa sesiones de caja y ofrece constancias imprimibles o digitales; estas funciones orientan F21/F22, sin equiparar una constancia con una boleta fiscal. [Sesiones de caja](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/cash-register-management/register-sessions-in-shopify-pos), [Constancias](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/receipt-management).

## P2 · Cuando la operación común esté estable

| ID | Mejora | Motivo para posponer |
|---|---|---|
| F23 | Sucursales, almacenes y transferencias | Primero confirmar si Xiliana necesita más ubicaciones; una sola ubicación inicial evita complejidad innecesaria |
| F24 | Carritos guardados y cotizaciones | Útil para asesoría y ventas interrumpidas; necesita reglas claras sobre reserva y vencimiento |
| F25 | Fidelización, cupones y campañas | Requiere historial fiable y preferencias de contacto; no es condición para compartir stock |
| F26 | Alertas configurables y reposición | Definir umbral por SKU y avisos accionables; hoy el dashboard usa un umbral fijo de dos unidades |

Las ubicaciones separan stock y preparación por tienda/almacén en Shopify. Aquí se propone F23 solo si existe esa necesidad de negocio. [Ubicaciones](https://help.shopify.com/en/manual/inventory-and-locations/locations).

## Orden de implementación recomendado

1. **Conectar:** F01 + F02 + F03; mantener la demo separada y migrar las operaciones reales sin duplicarlas.
2. **Cobrar online y preparar:** F04 + F05 + F06, con verificación sandbox y pruebas simultáneas tienda/web. Completar F07 antes de depender del servicio remoto.
3. **Administrar a diario:** F08–F16 y F20–F22, priorizando editar catálogo, cambios/devoluciones y etiquetas según uso del propietario.
4. **Medir dinero real:** F17–F19 después de cargar costos, gastos y medios conciliables.
5. **Expandir:** F23–F26 cuando los flujos principales estén estables.

Este documento es un diagnóstico y backlog. Las funciones marcadas pendientes no se presentan como implementadas ni activadas en producción.
