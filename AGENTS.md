# Instrucciones de este subproyecto

Aplican también las instrucciones de `../AGENTS.md`.

- Objetivo: conectar web pública, ventas de tienda, inventario, pagos y caja a una API y base compartidas.
- Culqi cobra en la web de Xiliana. El administrador consulta y opera los mismos pedidos; no crea una segunda venta por un cobro ya registrado.
- La carpeta es un subproyecto local. No incluirla automáticamente en `../build.cjs`, ni publicar datos de inventario, auditorías o secretos con el catálogo estático.
- El material `reference/` es una referencia local, no un servidor listo para producción ni un SDK de Culqi.
- No introducir llaves secretas en frontend, Excel, Git, ejemplos o capturas. `.env.example` contiene nombres, no secretos.
- Mantener los códigos de inventario asignados en el Excel. No generar otros códigos durante una reimportación.
- Stock desconocido permanece `null`, no cero ni uno. «Confirmado» corresponde a la ficha.
- No borrar productos al vender. Registrar movimientos e impedir stock negativo.
- Respuesta HTTP, token, retorno del navegador o webhook sin verificar no equivalen a pago confirmado.
- Idempotencia de evento, recurso de pago y efecto de pedido son controles distintos y necesarios.
- No afirmar una integración real hasta probar sandbox, concurrencia, conciliación, autenticación del webhook y restauración de respaldos.
- Registrar las decisiones nuevas en `memory.md` y actualizar la auditoría con pruebas reproducibles.
- Los costos confirmados se guardan en `products.cost_cents`; un campo vacío significa costo pendiente, nunca cero inferido.
- `minimum_stock` es editable por ficha. El estado es rojo sin stock, amarillo hasta el mínimo y verde por encima.
- Proveedores se desactivan sin borrar sus asignaciones o historial.
- El inventario es por sede en `stock_levels`. Conteos, ventas, caja y reportes usan la sede elegida; la sede principal controla la disponibilidad pública.
- No modificar ni eliminar `product_drafts` que solo tienen fotos durante encargos de catálogos completos.
- Eliminar una foto retira su referencia del administrador. Solo se borra en R2 si es una carga propia sin referencias; las fotos originales del sitio estático requieren editar la ficha pública y publicar el sitio.
- Mantener los secretos fuera de los archivos y usar `wrangler.jsonc` sin valores secretos. `CREDENTIAL_ENCRYPTION_KEY` es un secreto existente; Wrangler preserva secretos omitidos en despliegues.
- Conservar la auditoría de permisos en `docs/13-AUDITORIA-PERMISOS-2026-11-05.md` y revisar el alcance del token Cloudflare antes de una futura restricción.
