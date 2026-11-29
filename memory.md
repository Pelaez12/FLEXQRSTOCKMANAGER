# Memoria de FLEXQR Stock Manager

Creado el 28/10/2026 por solicitud del propietario.

## Alcance confirmado

- Nombre vigente: **FLEXQR Stock Manager**, renombrado por instrucción posterior del propietario; negocio inicial Xiliana Boutique. Carpeta `FLEXQR STOCK MANAGER/` dentro de `XILIANA/`.
- Ubicación: subcarpeta de `XILIANA/`.
- Ventas en tienda y pedidos de la web.
- Culqi se integra en la web pública existente de Xiliana Boutique.
- Se necesita base de datos compartida. Al verificar un pago exitoso se descuenta cantidad, se registra venta/cobro y se actualiza el dashboard.
- Se conservan los productos agotados, su identidad y su historial. «Eliminar stock» se interpreta como descontar unidades vendidas.
- El Excel del 27/10/2026 tiene códigos de inventario completos y fichas confirmadas, pero cantidades físicas sin contar.

## Decisiones de preparación

- Nombre funcional: sistema de punto de venta y gestión de inventario con caja y análisis de ventas.
- Decisión vigente: conservar frontend público y utilizar API Worker compartida con Cloudflare D1. La propuesta inicial PostgreSQL queda sustituida. Autenticación y despliegue de API pendientes.
- El modelo SQLite local demuestra reglas y transacciones, no reemplaza las pruebas de la implementación futura en PostgreSQL.
- No se deben solicitar llaves secretas por chat. Configurarlas mediante el gestor de secretos del backend cuando exista el entorno.
- Los formatos exactos de estados y la autenticación de webhooks de la cuenta Culqi deben verificarse en sandbox y en el panel. No inventar una firma HMAC ni asumir idempotencia nativa del proveedor.

## Pendientes antes de operar

Conteo por talla/color o unidad única, costos, caja inicial, usuarios y permisos, políticas de reservas y devoluciones, costos de envío, condiciones del comercio Culqi y futura facturación electrónica si se requiere.

Ver `docs/06-AUDITORIA.md` y los resultados reproducibles para el detalle de evidencia y limitaciones.

## Implementación local del 28/10/2026

- `python server.py` → `http://127.0.0.1:5189/`; solo loopback. Python estándar + SQLite persistente + frontend JS/CSS sin dependencias de ejecución.
- Dashboard, POS presencial, vuelto, ventas, inventario/contador auditado/orden alfabético por nombre, clientes, caja y progreso mensual/CSV. 22 pruebas de servicio y 19 de ledger aprobadas.
- Real en `var/xiliana.sqlite`, demo en `var/demo.sqlite`. La demo tiene cantidades y operaciones sintéticas claramente señaladas. No copiarlas a Cloudflare o al inventario real.
- Alta con hasta 3 imágenes JPG/PNG/WebP: 5 MB por foto y 10 MB en total; primera principal, galería al pulsar miniatura. Nuevos archivos en `var/uploads/real/` o `demo/`. Son locales hasta conectar almacenamiento remoto.
- Archivo/restauración con versión y auditoría; no permite archivar reservas activas ni vender archivados. Conserva fotografías, códigos y ventas. Archivados se consultan en su pestaña.
- A petición del propietario, Contar/Ajustar quedó junto al nombre; ordenar está en encabezado Producto. Se corrigió `display:flex` incorrecto de filas pendientes para mantener alineadas las columnas.
- Prueba de UI en demo: venta código 8547 por S/549, recibido S/600, vuelto S/51, unidades 18→17, fondo S/100, cierre esperado/contado S/649, diferencia cero. Alta con imagen y archivo/restauración también verificados en navegador. Dos productos sintéticos adicionales: DEMO-FOTO-001 (API) y DEMO-FOTO-002 (UI).
- REA analizó exclusivamente un bundle público de landing Odoo, con cobertura parcial: 1 JS, 47 hallazgos, 6.274 AST y cero fallos. No afirmar acceso a POS privado. Transitions.dev: snippets modal/tabs/toast y movimiento reducido en `app/transitions.css`.
- Referencias de flujos: Alegra POS Perú y Odoo POS. Shopify se comparó con documentación oficial en `docs/10-BRECHAS-SHOPIFY.md`, con 26 pendientes priorizados; es diagnóstico, no funciones ya implementadas.

## Cloudflare D1 real creada

- Cuenta `83e248e9a6c0bde11d8ecf87f047437f`; base `xiliana-boutique`, UUID `36bee13b-f7e3-432e-bb88-d76ac5ce31b5`, primaria ENAM, binding futuro `XILIANA_DB`.
- 236 productos/códigos, 179 prendas/57 accesorios, 367 referencias fotográficas, 20 tablas, 236 stocks desconocidos, 0 pedidos/pagos. Claves foráneas comprobadas sin errores.
- Migraciones `0001-schema.sql` y `0002-product-archive.sql` aplicadas. No regenerar migraciones aplicadas ni repetir ALTER de 0002. La importación es aditiva y no sobreescribe stock/precios existentes.
- `cloudflare/database.json`, `remote-verification.json` y `import-manifest.json` registran identidad y verificación. No contienen tokens. Los binarios de imágenes siguen en el sitio; D1 conserva referencias y metadatos.
- Aún falta conectar web y manager a esta D1 mediante API autenticada. El runtime local sigue usando SQLite; Configuración muestra esa diferencia. No se desplegó API pública, no se tocó DNS ni la boutique publicada.
- Culqi no está conectado. No afirmar cobros, firma webhook validada, sincronización automática o restauración probada hasta completar sus pruebas reales.


## Panel remoto y fotos pendientes · 28/10/2026

Publicado https://stock.comunidadfortaleza.com con Worker flexqr-stock-manager, API D1 autenticada, Google Identity Services, roles propietario/cajero/inventario y auditoría de actor. Propietario inicial fabrizziopelaez91@gmail.com; inicio real comprobado, cuenta vinculada y sesión activa. Migraciones 0003-google-auth.sql y 0004-photo-drafts.sql aplicadas. R2 privado xiliana-stock-media para nuevas fotos. Las 236 fotos principales publicadas responden HTTP 200; el panel entrega las imágenes mediante /media/ autenticado, transmitiendo el archivo original sin redirigir el navegador; uploads también requiere sesión.

Inventario: Guardar solo fotos permite de 1 a 3 imágenes sin nombre/precio/código; tabla product_drafts independiente de items y productos vendibles. Datos pendientes → Completar datos conserva fotos y crea producto y auditoría atómicamente; código obligatorio al completar. Stocks desconocidos siguen null. 15 pruebas Worker aprobadas, incluyendo borrador, permisos, completar y reintento. Las pruebas usan SQLite/R2 simulados aislados; no crean ventas ni productos sintéticos en producción.

El runtime Python local continúa separado; esta implementación de fotos pendientes corresponde al panel remoto. Culqi y conexión de pedidos de la boutique pública siguen pendientes. No se modificó el catálogo local products.js ni la web pública. Ver docs/11-GOOGLE-AUTH.md para URL y configuración del proyecto OAuth compartido.

Verificación final: 365 archivos fotográficos únicos responden HTTP 200 (367 referencias). Las 3 fotos de XL-059 se decodifican correctamente en navegador con la entrega /media/. Despliegue Worker bda2761496b9452da71ae5722676063a. Sin productos, conteos ni ventas sintéticos añadidos a producción.


## Investigación RENIEC y SUNAT · 28/10/2026
Auditoría preparatoria en docs/12-AUDITORIA-RENIEC-SUNAT.md. Ninguna integración ni consulta real; distinguir DNI, RUC, comprobantes y SIRE. Confirmar finalidad, elegibilidad, convenio, costos, privacidad y proveedor antes de desarrollo.

Confirmado por el usuario: integrar autocompletado de clientes por DNI y RUC y emisión de boletas y facturas. Plan y riesgos actualizados en docs/12-AUDITORIA-RENIEC-SUNAT.md; acceso a servicios y proveedor aún sin confirmar.

El usuario confirmó que FLEXQR será el sistema propio de emisión de boletas y facturas; investigar e implementar SEE del contribuyente según modalidad aplicable al emisor. No existe integración SUNAT real aún. Véase docs/12-AUDITORIA-RENIEC-SUNAT.md.

El usuario solicita configurar SUNAT, Culqi y RENIEC desde Configuración y automatizar sus flujos. Se añadieron apartados locales informativos para SUNAT y RENIEC; aún falta desarrollar y probar la custodia de secretos, configuración funcional y conectores. No introducir credenciales en esos apartados hasta que exista almacenamiento seguro.

Los apartados informativos de integraciones se publicaron en el Worker 5effb34f5ebd4bb895f7a940b66ebc37; validada su presencia en app.js publicado. Continúan pendientes los formularios de credenciales y conectores reales.

El panel guarda credenciales cifradas AES-GCM por proveedor/entorno en D1, llave en secreto del Worker CREDENTIAL_ENCRYPTION_KEY; keep_bindings secret_text obligatorio en futuros despliegues. Solo propietario; no se muestran valores. 16 tests aislados aprobados. Pendiente carga certificado, eliminación, verificación de conexión y conectores reales. Perder o sustituir clave requiere volver a introducir valores. Ver auditoría 12.

## Conexión de disponibilidad web · 28/10/2026
Worker FLEXQR publica GET /public/catalog-availability para la web de Xiliana, con CORS restringido; responde solo identidad pública y estado unknown/available/sold_out/archived, no stock numérico ni SKU interno. 236 entradas consultadas y desconocidas al publicar; las reservas restan de lo disponible. La web estática consulta y oculta tarjetas archivadas en navegador, marca agotados y modifica disponibilidad en ficha para estado conocido; unknown y errores conservan consulta por WhatsApp. Fichas estáticas y buscadores sin JavaScript no se actualizan por esta vía; URLs y datos SEO continúan estáticos. Altas, precios, fotos y categorías de productos nuevos aún no se sincronizan automáticamente; no presentar como catálogo completo en tiempo real. Pedidos web, Culqi y confirmación/descuento automático no están integrados. No crear ventas sintéticas o modificar cantidades reales para pruebas. API y prueba de 17 casos aislados verificadas; build web 244 páginas validado desde HEAD sin cambios locales de products.js.

28/10/2026: el usuario solicitó registrar una unidad para todos los vestidos. Se actualizaron 175 vestidos activos (nombres Vestido o Bandage Dress) a stock físico 1 en D1, sin reservas activas; 175 conteos conservan cantidades anteriores en inventory_audit y auditoría registra la solicitud. Accesorios y prendas que no son vestidos permanecen sin modificar. No equivale a comprobación física independiente.

28/10/2026: Configuración corregida y publicada, marcas FLEXQR/Culqi sin superposición, textos y estados claros de SUNAT/RENIEC/Culqi y lectura parcial de disponibilidad web; revisada en escritorio y móvil. Credenciales permanecen cifradas, conexiones, certificado SUNAT y emisión automática pendientes. Despliegue eee29f26fe6b4b0d87ccd93b2ddc95a1.

29/10/2026: por solicitud expresa, xilianaboutique@gmail.com registrada como propietaria activa, pendiente de su primer acceso Google; fabrizziopelaez91@gmail.com quedó como soporte con acceso a todo excepto usuarios y credenciales; la sesión anterior se revocó. Migración 0006-support-role.sql aplicada; controles en servidor y frontend, 18 pruebas aprobadas y despliegue 82e4ebf749ef4e829f54d61cfe67ce77.
ZIP suministrado: 75 imágenes JPEG, verificadas por SHA-256 en R2 privado, agrupadas en 35 fichas product_drafts. Números 15–17 y 18–20 agrupados; las demás imágenes se agruparon por vistas visuales, con fotos 39 y 73 individuales. Los nombres, precios, códigos y cantidades siguen pendientes; 236 productos existentes y 0 pedidos no cambiaron. Manifiesto local en research/zip-lote-20261029/manifest.json.

29/10/2026: guías paso a paso para Culqi, SUNAT comprobantes y RUC, y RENIEC publicadas en Configuración; enlaces oficiales y distinción de credenciales vs integraciones pendientes. Solo propietaria ve acceso a guardar credenciales; soporte puede leer las guías. Despliegue 4841b7bef7584054a79b20da311d90c1, clave de cifrado preservada, 18 pruebas del Worker aprobadas. Verificación de interfaz con navegador no disponible por error del entorno.

02/11/2026: por solicitud del propietario, desplegado el control de publicación. Migración `0007-web-publication.sql` aplicada a `xiliana-boutique`; las 236 fichas XL/ACC existentes mantienen sus fotografías. 175 están disponibles y 61 con stock desconocido quedan ocultas por defecto; cada ficha permite «Mostrar en la web» y la confirmación de riesgo enumera nombre, categoría, precio, fotografía principal o stock sin contar. El API oculta productos agotados/archivados/no publicados y el sitio Xiliana oculta sus tarjetas y controles de compra. Versiones Worker: Stock Manager `1c5298f2-97e8-4b16-b3b5-b3df9ecf7e12`; web `3c747682-ea6b-4239-a480-7de33a2d8da1`. Verificado endpoint público: 175 disponibles, 61 no publicados, 0 agotados, 0 archivados; CSS/JS live actualizados y secreto de cifrado preservado. Las nuevas fichas CUSTOM aún requieren crear la ficha estática web. Culqi/checkout web sigue pendiente; compras en línea no actualizan D1 automáticamente.

## Costos, proveedores, sedes y alertas · 05/11/2026

Se aplicó la migración `0008-cost-suppliers-locations` a D1 `xiliana-boutique`: 236 productos y 236 niveles iniciales en Tienda principal, 1 sede, 0 proveedores y 35 borradores de fotos intactos. Los campos de costo quedan vacíos hasta su confirmación. El stock por sede controla ventas, conteos y caja; la sede principal determina disponibilidad pública. Se añadieron edición de costo/proveedor/mínimo, semáforo de stock, administración de sedes y proveedores, selector de sede y eliminación de referencias fotográficas con confirmación. Los archivos estáticos originales no se eliminan desde el administrador. Build del worker regenerado; antes del despliegue validar las rutas de fotos, caja y disponibilidad. Auditoría de permisos en `docs/13-AUDITORIA-PERMISOS-2026-11-05.md`.

05/11/2026: desplegado en https://stock.comunidadfortaleza.com (Worker `6bd5bffc-25e2-426e-9a66-59e1a643b171`). Recursos publicados verificados: tabla de costo/proveedor/mínimo, sedes, eliminar foto y clase amarilla de alerta. Migración 0008 confirmada en D1; 236 productos, 236 niveles de stock y 35 borradores intactos. El endpoint público de disponibilidad respondió HTTP 200.


## Facturación Electrónica SUNAT (UBL 2.1) y Consulta RENIEC/RUC · 07/11/2026

Se implementó y verificó en vivo el flujo completo de facturación electrónica y validación de identidad:
- **Migración D1 (`0009-sunat-reniec-invoicing.sql`):** aplicada en `xiliana-boutique` (`36bee13b-f7e3-432e-bb88-d76ac5ce31b5`). Añade campos de identidad a `customers` (`doc_type`, `doc_number`, `fiscal_address`, `verified_source`, `verified_at`), tabla `tax_series` (`F001`, `B001`, `NV01`), tabla `tax_documents` (XML firmado, CDR, `digest_value`, `subtotal_cents`, `igv_cents`, `total_cents`, `sunat_status`) y `tax_config` inicial en `business_settings` (`igv18`, RUC de prueba `20000000001`).
- **Motor UBL 2.1 + XMLDSig (`cloudflare/worker/sunat.mjs`):** generación y firma digital RSA-SHA256 con canonicalización Inclusive C14N 1.0, empaquetado ZIP Deflate y envío SOAP `sendBill` directo a `https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService` (más soporte opcional para PSE JSON). Verificado en vivo contra SUNAT Beta con CDR código `0` para Factura (`F001-1`) y Boleta (`B001-1`).
- **Consulta DNI/RUC (`POST /api/lookup/identity`):** validación matemática de DNI (8 dígitos) y RUC (11 dígitos con Módulo 11 de SUNAT), fixtures oficiales de prueba y conector en vivo cuando se guarda un Token API (`Apis.net.pe` / `Decolecta` / `ApisPeru`) en Configuración.
- **Despliegue:** Worker `flexqr-stock-manager` versión `af12d4d3-8d09-49da-abdd-07a734464808` en `https://stock.comunidadfortaleza.com`. Secreto `CREDENTIAL_ENCRYPTION_KEY` preservado; 236 productos, 0 pedidos sintéticos y 35 borradores intactos. 19 pruebas Worker (`tests/auth-worker.test.mjs`) y 22 pruebas Python (`tests/test_store.py`) aprobadas.

## Mejoras Operativas y Sincronización Web (R1-R4) · 12/11/2026

Implementación y despliegue de las 4 mejoras clave para FLEXQR Stock Manager y Xiliana Boutique:
1. **Modal Unificado de Producto y Datos Pendientes (R1):** Formulario único para alta, edición y completar datos pendientes (`product_drafts`). Menú desplegable de Sedes/Sucursal inicial, Menú desplegable con todas las categorías de boutique, Proveedor con acceso rápido, precio de costo (`cost_cents`), cantidad por sede, talla, color, descripción detallada para la tienda web (`note`) y botón de BORRAR individual para miniaturas de fotos guardadas o nuevas (máximo 3 fotos).
2. **Multi-código de barras por sede y universal (R2):** Migración `0011-multi-barcode.sql` aplicada a D1 `xiliana-boutique`. Tabla `product_barcodes` con índices únicos para códigos universales y códigos aislados por sede. Soporte de búsqueda y escaneo en `/api/products/barcode?code=...&location_id=...` con prioridad: sede específica -> universal -> SKU/catalog_id.
3. **Traslado rápido de inventario entre sedes (R3):** Migración `0012-stock-transfers.sql` aplicada a D1 `xiliana-boutique`. Inspector de distribución multi-sede en `/api/inventory/distribution?sku=...` y transferencias atómicas en `/api/inventory/transfer` con preservación de reservas en sede principal y auditoría completa.
4. **Sincronización automática de catálogo y descripciones con la web pública (R4):** Migración `0010-product-note.sql` aplicada a D1 `xiliana-boutique`. Script `sync-catalog.cjs` conecta D1 (`--d1` / `--remote`) o SQLite local con `products.js`, valida con `validar-registro.cjs` y compila con `build.cjs` generando páginas estáticas en `/vestidos/` con descripciones (`note`), JSON-LD estructurado y fotos.
5. **Control de caja:** Modo Cierre Ciego, arqueo con cálculo de diferencia (cuadrada / faltante / sobrante) y generación de Reporte Z.
6. **Despliegues confirmados en vivo:**
   - Worker Stock Manager `flexqr-stock-manager` versión `877c2073-268b-4a4c-bd89-4af05335948f` en `https://stock.comunidadfortaleza.com`.
   - Web Store `xilianaboutique-flexqr` versión `79ad0aef-bad1-4b74-b0bd-e3c5f4081ba9` en `https://xilianaboutique.comunidadfortaleza.com` (301 páginas, 301 bloques JSON-LD).
   - Verificación de suites: 51/51 tests E2E aprobados (100%), 33/33 tests unitarios Worker aprobados, 68/68 tests Python aprobados.
   - Base de datos D1: 236 productos, 0 pedidos sintéticos y 35 borradores intactos. Secreto `CREDENTIAL_ENCRYPTION_KEY` preservado.

## Unificación de Modal y Selección de Portada · 12/11/2026

1. **Modal Único Totalmente Unificado:**
   - Se unificó el diálogo secundario de "Costo y alerta de stock" dentro de `unifiedProductModal`.
   - Al hacer clic en `2 · Editar` (columna "Mínimo" de la tabla de inventario), ahora se abre directamente el modal principal unificado.
   - Incluye el campo **Stock mínimo para alerta** (`minimum_stock`) con su texto explicativo de semáforo ("Alerta roja sin stock, amarilla al llegar al mínimo y verde por encima"), integrado con el precio de costo, proveedor (+ Agregar Proveedor), distribución de inventario por sede, talla, color, descripción y fotografías.
   - Soporte completo en creación (`createPayload`), edición (`updatePayload`), autosave (`localStorage`), restauración de borrador y confirmación de salida ("¿Estás seguro de que deseas salir?").
2. **Barra de Roles Fotográficos y Selección de Portada:**
   - Barra informativa bajo cada miniatura: `★ Foto principal (Portada)`, `Foto secundaria 1`, `Foto secundaria 2`.
   - Botón `[Hacer portada]` para alternar la foto principal dinámicamente con reordenamiento instantáneo y persistencia en backend (`cover_image`).
3. **Despliegue confirmado en vivo:**
   - Cloudflare Worker `flexqr-stock-manager` desplegado exitosamente con versión `9c6a2278-c5fd-4498-8141-3a2c6d57e272` en `https://stock.comunidadfortaleza.com`.
   - Verificación HTTP 200 OK en vivo.
   - 33/33 tests unitarios Worker aprobados, 68/68 tests Python aprobados. D1 intacto (236 productos, 35 borradores).

## Transformación PWA y Adaptación Móvil de Infraestructura · 12/11/2026

1. **Núcleo PWA & Manifiesto W3C (`manifest.webmanifest`):**
   - Identificador único estable `id: "/panel"`, nombre `"FLEXQR Stock Manager · Xiliana Boutique"`, modo `standalone` con `display_override: ["window-controls-overlay", "standalone", "minimal-ui"]`.
   - Paleta corporativa: `theme_color: "#167e70"`, `background_color: "#f6f8f7"`.
   - Generación de iconos optimizados con Pillow: `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png` y `favicon.svg`.
   - Accesos directos (*shortcuts*) para pantalla de inicio: Punto de Venta, Inventario y Caja.
2. **Service Worker (`sw.js`) y Resiliencia de Red:**
   - Estrategia **Stale-While-Revalidate** para el App Shell (HTML, scripts, estilos, iconos).
   - Estrategia **Network-First** con respuesta JSON controlada de modo offline para llamadas de API.
   - Detección reactiva de estado de conexión (`online` / `offline`) con aviso visual superior (`.offline-banner`).
   - Ciclo de actualización transparente (`skipWaiting()` / `clients.claim()`) y detección de nueva versión con toast informativo.
3. **Ergonomía Táctil y Viewport Edge-to-Edge:**
   - Viewport configurado con `viewport-fit=cover` y soporte completo de safe areas (`env(safe-area-inset-*)`).
   - Metadatos para iOS Safari (`apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent`, `apple-touch-icon`).
   - Eliminación del zoom involuntario de iOS fijando `font-size: 16px` en inputs/selects para celulares.
   - Pauta WCAG 2.5.5: áreas de toque de mínimo 44×44px en pantallas táctiles (`pointer: coarse`) con pseudo-elementos de extensión.
4. **Bottom Navigation Bar (Navegación Móvil Rápida):**
   - Barra de navegación inferior fija para celulares con accesos directos por rol (Inventario, POS, Caja, Dashboard, Menú completo).
   - Ocultamiento automático al desplegar modales para no competir por espacio.
5. **Modales Bottom Sheet y Carrito Móvil Flotante:**
   - Diálogos transformados en hojas inferiores deslizables (*Bottom Sheets*) en móviles, con agarrador superior (*sheet grabber*), cabecera sticky y botones de acción pegados al pie protegidos del teclado virtual.
   - Punto de venta (POS) móvil con barra flotante de resumen de carrito y drawer expandible de cobro.
   - Captura directa con cámara trasera del celular (`capture="environment"`) y `Permissions-Policy: camera=(self)`.
6. **Despliegue y Verificación en Vivo:**
   - Cloudflare Worker desplegado en versión `efaa9d23-8e23-464f-b415-8b01ca9db374`.
   - Endpoints `/manifest.webmanifest`, `/sw.js`, `/icons/icon-192.png` verificados con HTTP 200 OK.
   - 34/34 tests Worker y 8/8 tests frontend aprobados. Base D1 intacta.
