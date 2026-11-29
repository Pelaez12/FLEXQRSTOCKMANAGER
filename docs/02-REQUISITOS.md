# Funciones e indicadores

## Pantallas principales

| Pantalla | Contenido y acciones |
|---|---|
| Hoy | Ventas operativas, cobros verificados, unidades, pedidos, ticket medio, efectivo esperado, pagos pendientes y alertas |
| Ventas | Nueva venta, búsqueda por foto/código XL/SKU, cantidades, descuentos autorizados, canal, vendedor y medios de pago |
| Inventario | Stock físico, reservado, disponible y estado del conteo por variante; entradas, salidas y ajustes con motivo |
| Pedidos web | Pendientes de pago, pagados, conflictos de stock, preparación, retiro/envío y entregados |
| Caja | Apertura de turno, ingresos/retiros de efectivo, cierre contado y diferencia |
| Pagos | Referencia Culqi o manual, estado, devoluciones, discrepancias y conciliación |
| Mes a mes | Series de ventas/cobros/unidades por fecha y canal, comparación con periodo equivalente y productos principales |
| Catálogo | Modelos, códigos, fotos, categoría, precios, variantes y habilitación de compra |
| Administración | Usuarios, roles, permisos, auditoría y exportaciones |

## Reglas de negocio

- Se vende una **variante** de una prenda, no una foto. Una variante puede representar talla/color o una pieza única identificada. No inventar tallas ni asumir una unidad por «vestido único».
- `disponible = físico − reservado`. Conteo desconocido implica disponible desconocido y compra bloqueada.
- Todas las ventas de tienda y web usan el mismo servicio de reservas y confirmación. No permitir venta presencial offline que prometa la última unidad mientras la web puede venderla.
- Una reserva temporal reduce lo disponible, no genera ingreso ni venta confirmada. Al pagar se consume esa reserva y se registra la salida física comercial una sola vez.
- Preparación y entrega son estados separados del pago. El historial conserva precios y descuentos de la venta, aunque cambie el catálogo.
- No borrar pagos, salidas o ventas para corregir errores. Crear reversos, devoluciones y ajustes trazables con usuario, momento y razón.
- Reembolso financiero no equivale a devolución física. Reingresar unidades solo cuando se reciban y revisen. Una devolución puede ir a cuarentena.
- Pago manual por efectivo, Yape/transferencia externa o terminal de tienda requiere confirmación del cajero autorizado y referencia. Una captura de pantalla enviada por el cliente no confirma fondos.
- El cierre cuenta únicamente efectivo. Tarjetas, Culqi, transferencias y Yape se concilian en sus cuentas, no se suman al cajón.

## Dashboard: definiciones que evitan cifras engañosas

| Indicador | Definición operativa propuesta |
|---|---|
| Ventas confirmadas | Total de pedidos con pago confirmado y unidades asignadas. No incluye reservas, fallos ni pagos con conflicto sin resolver |
| Cobros verificados | Entradas confirmadas por medio, incluyendo importes en revisión por conflicto, mostrados separadamente |
| Devoluciones de dinero | Reembolsos efectivamente completados; los solicitados/pendientes aparecen aparte |
| Cobros netos | Cobros verificados menos devoluciones completadas en el periodo |
| Unidades vendidas | Suma de cantidades de líneas de ventas confirmadas; no número de transacciones ni de modelos |
| Unidades devueltas | Cantidad devuelta físicamente; separar de unidades vendidas y mostrar unidades netas |
| Ticket medio | Ventas confirmadas / número de pedidos confirmados. Sin pedidos, «Sin ventas» |
| Efectivo esperado | Fondo inicial + cobros efectivos + ingresos manuales − devoluciones efectivas − retiros |
| Diferencia de caja | Efectivo contado − efectivo esperado |
| Neto a abonar Culqi | Importe reportado/conciliado con el proveedor; no estimarlo como depósito ya recibido |
| Comisión | Comisión real importada; pendiente si aún no se conoce. No fijar una tarifa inventada |
| Margen estimado | Ventas operativas netas menos costo histórico de las unidades vendidas. Si faltan costos, mostrar cobertura y «No calculable» |
| Beneficio | Solo disponible cuando existan costos y gastos suficientes. Cobros y beneficio no son equivalentes |
| Progreso mensual | Periodo actual frente a igual número de días del anterior; sin base anterior mostrar «Sin comparación», no 100% |

El nombre «ventas confirmadas» es un indicador operativo del sistema, no una política contable o tributaria. Confirmar con el responsable la presentación de impuestos, envío, descuentos y comprobantes.

## Fechas, roles y criterios de aceptación

- Guardar instantes UTC y agrupar por `America/Lima`. «Hoy» usa medianoche local hasta la siguiente, con límite final exclusivo. Separar fecha de pago, de venta, de devolución y de abono.
- Propietario: usuarios, costos, cierres y reportes. Cajero: venta y su turno. Inventario: conteos/entradas, sin autorizar devoluciones de dinero. Consulta: lectura. Servicio webhook: únicamente ingestión, sin acceso al panel.
- Aceptación: dos compradores para una unidad no producen dos entregas; un pago duplicado no duplica salida ni cobro; un pago fallido no genera ingreso; una reserva vencida libera unidades; una devolución no repone automáticamente; una venta en tienda bloquea la unidad para la web.
