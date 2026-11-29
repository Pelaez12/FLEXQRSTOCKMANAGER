# Diseño y verificación

Referencias: [Alegra POS Perú](https://www.alegra.com/peru/punto-venta/) y [Odoo POS](https://www.odoo.com/es_ES/app/point-of-sale-features). Se adaptaron navegación operativa lateral, indicadores de ventas, inventario con búsqueda y catálogo visual con carrito, con identidad propia FLEXQR.

REA analizó un bundle público de la landing de Odoo: 1 archivo JavaScript parseado, 47 hallazgos, 6.274 nodos AST y cero fallos de parseo. Cobertura parcial: 1.548 elementos semánticos y 2 de aplicación desconocidos; HTML/inline JS fuera del análisis. No se accedió al POS privado ni a su backend. No se incorporó código de Odoo. Evidencia: `research/rea-evidence.json`, `research/sources.json`.

Transitions.dev aporta los snippets CSS de modal (`06-modal.md`), tabs deslizables (`16-tabs-sliding.md`) y toast (`22-toast.md`), con clases `t-*`, `_root.css` una sola vez y sus guards de movimiento reducido. La posición medida de la pestaña activa y las aperturas/cierres están conectadas a la interfaz.

22 pruebas HTTP/SQLite y 19 pruebas del ledger aprobadas. Prueba en navegador, solo en demostración: abrir caja con S/100, vender una unidad del código 8547 por S/549, recibir S/600, vuelto S/51, stock 18 → 17, caja esperada S/649 y cierre S/649 con diferencia S/0. Alta de producto con foto, carga de galería de 1087×1446, archivo y restauración conservando dos unidades verificados. El selector automatizado de archivos funcionó después de reconectar Chrome; la primera sesión tenía su permiso de archivos deshabilitado.

Corrección del propietario: orden alfabético junto a «Producto», acción Contar/Ajustar junto al nombre y filas con semántica de tabla. Código, categoría, precio y stock permanecen asociados al producto al ordenar.

Las constancias son internas; no hay facturación electrónica ni cobro Culqi activado. El espacio real conserva los conteos pendientes. Ninguna operación sintética fue importada en D1.
