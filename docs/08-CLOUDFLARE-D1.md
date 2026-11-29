> Actualización 28/10/2026: el panel remoto y API Worker autenticada ya están desplegados en https://stock.comunidadfortaleza.com. Migraciones 0003 y 0004 aplicadas: usuarios, sesiones, auditoría y fotos pendientes. Nuevas fotos en R2 privado. La boutique pública y Culqi siguen pendientes. Ver 11-GOOGLE-AUTH.md. Las secciones de planificación siguientes conservan el diseño inicial.

# Base compartida Cloudflare D1

Creada e importada el 28/10/2026 mediante el conector autenticado, por solicitud expresa del propietario.

| Recurso | Valor verificado |
|---|---|
| Nombre | `xiliana-boutique` |
| Account ID | `83e248e9a6c0bde11d8ecf87f047437f` |
| Database ID | `36bee13b-f7e3-432e-bb88-d76ac5ce31b5` |
| Binding previsto | `XILIANA_DB` |
| Primaria | ENAM |
| Productos / códigos únicos | 236 / 236 |
| Prendas / accesorios | 179 / 57 |
| Referencias de fotografías | 367 |
| Tablas de negocio | 20 |
| Cantidades desconocidas | 236 |
| Ventas / pagos importados | 0 / 0 |
| Claves foráneas | Sin errores |

Los identificadores no son credenciales. No hay tokens de Cloudflare en el proyecto o navegador.

Contiene códigos, identidades XL/accesorio, nombres, categorías, precios en céntimos, fuentes originales con notas/descuentos disponibles, galerías ordenadas, metadatos fotográficos disponibles y datos públicos del negocio. D1 almacena referencias; las fotografías siguen alojadas en la web de Xiliana. «Confirmado» describe la ficha, no confirma existencias.

Se prepararon tablas para pedidos/líneas, pagos/eventos idempotentes, movimientos de stock y financieros, devoluciones, caja/movimientos, clientes y auditoría de conteos. Las tablas operativas están vacías. Evidencia: `cloudflare/remote-verification.json`; migración: `cloudflare/0001-schema.sql`; lote reproducible: `scripts/preparar_d1.py`; cantidades y hash: `cloudflare/import-manifest.json`.

También se aplicó `0002-product-archive.sql`: `archived_at` permite archivar/restaurar sin borrar productos. La comprobación remota posterior está en `cloudflare/archive-verification.json`: 236 productos, cero archivados, cero pedidos y relaciones válidas. El archivo realizado en demostración local no modificó D1.

## Conexión pendiente

```mermaid
flowchart LR
  W[Web Xiliana] --> API[API Worker compartida]
  M[FLEXQR Stock Manager] --> API
  API --> DB[(D1 xiliana-boutique)]
  W --> C[Culqi Checkout]
  C --> V[Verificación privada del pago]
  V --> API
```

Implementar Worker con binding `XILIANA_DB`, autenticación de operadores y permisos; pasar las operaciones del manager a esa API y publicar únicamente el catálogo permitido en la web. No consultar la API administrativa de Cloudflare desde el frontend.

Usar sentencias preparadas y `DB.batch()` para las operaciones atómicas. No trasladar literalmente `BEGIN IMMEDIATE` de Python a Workers. Reprobar precios, reservas, stock, idempotencia y última unidad en el entorno D1/API.

Conectar Culqi en sandbox y comprobar recurso, importe, moneda, entorno, estado definitivo y autenticación del evento antes de registrar ingreso/salida. Probar conciliación y restauración antes de activar la conexión real.

La decisión D1 reemplaza la propuesta inicial de PostgreSQL. La base existe; **la sincronización automática todavía no está implementada**. No se desplegó API pública, no se modificó DNS y no se contrató otro plan.

Fuentes oficiales: [D1 y operaciones batch](https://developers.cloudflare.com/d1/worker-api/d1-database/), [API D1](https://developers.cloudflare.com/api/resources/d1/subresources/database/).
