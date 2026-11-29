# FLEXQR Stock Manager

**Control de inventario, ventas y caja para Xiliana Boutique.**

Panel remoto: **https://stock.comunidadfortaleza.com/panel**, con Google, roles y D1. Guía: [acceso y fotografías pendientes](docs/11-GOOGLE-AUTH.md). Inventario permite guardar solo fotos y completar nombre, código, categoría y precio después.

Aplicación local implementada el 28/10/2026. Desde esta carpeta ejecutar `python server.py` y abrir **http://127.0.0.1:5189/**. Python 3.10 o posterior, sin paquetes de ejecución adicionales.

Incluye dashboard por periodo, punto de venta con carrito, inventario con códigos/búsqueda/categorías/paginación/orden por nombre, conteos auditados, alta de productos con hasta tres fotografías y galería, archivo/restauración reversible, alta de clientes, pagos presenciales, vuelto, historial, caja con apertura/entradas/retiros/cierre, progreso mensual y exportación CSV. La aplicación permanece fuera del build público de Xiliana. Fotos nuevas: `var/uploads/`, con espacios separados para datos reales y demostración.

El selector superior distingue el catálogo real (236 stocks pendientes de contar) de la demostración con datos sintéticos. Las bases persistentes están separadas en `var/xiliana.sqlite` y `var/demo.sqlite`. El servidor solo escucha en este equipo, comprueba Host/Origin y token CSRF. Esta restricción corresponde al servidor Python local; el panel remoto sí usa Google y permisos por rol.

La reserva, el pago manual, la salida de stock y los metadatos se confirman en una sola transacción. Los reintentos son idempotentes; la referencia externa duplicada se rechaza sin descontar otra unidad. Los pagos presenciales registran dinero recibido fuera del sistema; no cobran tarjetas.

La base **`xiliana-boutique`** en Cloudflare D1 contiene el catálogo de 236 productos y 367 referencias fotográficas. El panel remoto y la web pública consultan la misma D1 mediante el Worker. La web recibe estados públicos, no stock numérico ni códigos internos; el runtime Python local permanece separado. Ver [base y conexión](docs/08-CLOUDFLARE-D1.md) y [diseño / verificación](docs/09-DISENO-Y-VERIFICACION.md).

Preparación e investigación del 28/10/2026. El propietario confirmó ventas en tienda y pedidos de la web. Culqi se integrará en la **web pública de Xiliana**; este administrador compartirá su backend y base de datos.

## Qué debe pasar al vender

1. El servidor valida el precio y reserva las unidades del carrito.
2. La web cobra con Culqi, sin exponer la llave secreta.
3. El servidor verifica el resultado con Culqi.
4. Una transacción de base de datos registra pago, venta, salida de inventario y movimiento financiero **una sola vez**.
5. La web muestra la disponibilidad nueva y el administrador actualiza sus indicadores.

**Descontar stock no significa borrar el producto.** Si queda sin unidades se marca agotado y se deshabilita su compra. Se conserva el historial de ventas y fotografías.

```mermaid
flowchart LR
    W[Web pública Xiliana] --> API[API comercial compartida]
    M[Stock Manager privado] --> API
    API --> DB[(Base transaccional)]
    W --> C[Culqi Checkout]
    API <--> CAPI[API Culqi]
    CAPI --> H[Webhook y conciliación]
    H --> API
    DB --> D[Dashboard diario y mensual]
```

## Documentación preparada

- [Investigación de aplicaciones similares](docs/01-INVESTIGACION.md).
- [Funciones, pantallas e indicadores](docs/02-REQUISITOS.md).
- [Arquitectura y base de datos](docs/03-ARQUITECTURA.md).
- [Integración Culqi en la web](docs/04-CULQI.md).
- [Contrato de API propuesto](docs/05-CONTRATO-API.md).
- [Auditoría y condiciones para salir a producción](docs/06-AUDITORIA.md).
- [Plan de implementación](docs/07-PLAN.md).
- [Fuentes oficiales consultadas](docs/FUENTES.md).

## Material ejecutable

- `scripts/preparar_catalogo.py`: compara la web consultada hoy con el Excel confirmado y prepara un catálogo para importar. No altera el Excel ni la tienda.
- `reference/schema.sql`: base SQLite exclusivamente para validar el modelo de referencia.
- `reference/ledger.py`: demostración transaccional de reserva, pago verificado, salida y registro financiero.
- `reference/test_ledger.py`: pruebas locales de duplicados, sobreventa, pagos tardíos y coherencia financiera.
- `.env.example`: variables previstas, sin credenciales.

Desde esta carpeta:

```powershell
python scripts/preparar_catalogo.py
python -m unittest discover -s reference -v
python -m unittest discover -s tests -v
python scripts/auditar.py
```

## Estado real de la preparación

El panel remoto registra productos, conteos y ventas en D1. La web sincroniza disponibilidad; Stock Manager permite ocultar o publicar fichas del catálogo estático y el agotamiento las oculta automáticamente. Publicar con datos incompletos exige confirmar el riesgo. **Culqi y el checkout de la web siguen pendientes.** Productos nuevos sin ficha en el catálogo estático todavía no pueden mostrarse allí. Ver [funcionalidades pendientes comparadas con Shopify](docs/10-BRECHAS-SHOPIFY.md).

Antes de implementar pagos reales hacen falta el conteo físico por variante, el backend privado, una base de datos administrada, acceso de pruebas a Culqi y la validación de los escenarios de integración. Revisar la auditoría para distinguir lo probado localmente de lo pendiente con el proveedor.
