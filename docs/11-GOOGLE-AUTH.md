# Acceso Google y panel publicado

Publicado el 28/10/2026: https://stock.comunidadfortaleza.com

- Origen JavaScript: `https://stock.comunidadfortaleza.com`
- Callback autorizado: `https://stock.comunidadfortaleza.com/auth/google/callback`
- Dominio autorizado en Google: `comunidadfortaleza.com`
- Inicio público: `https://stock.comunidadfortaleza.com/`
- Privacidad: `https://stock.comunidadfortaleza.com/privacidad`
- Términos: `https://stock.comunidadfortaleza.com/terminos`
- Soporte: `https://stock.comunidadfortaleza.com/soporte`
- Eliminación de datos: `https://stock.comunidadfortaleza.com/eliminar-datos`

Google Identity Services en ventana emergente. El servidor verifica firma RS256 con claves oficiales, audiencia, emisor, vencimiento, nonce y Gmail verificado. Solo permite usuarios previamente registrados. No requiere secreto de cliente, contraseña de Gmail ni acceso a mensajes. Sesión opaca de 12 horas en cookie HttpOnly/Secure; cambios protegidos con origen y CSRF. Cambiar roles o desactivar cuentas revoca sus sesiones.

Propietario inicial confirmado: `fabrizziopelaez91@gmail.com`. Propietario administra todos los módulos y usuarios; cajero solo POS y ventas; inventario solo inventario, productos y fichas de fotos pendientes. Permisos comprobados en backend y frontend. Cada cambio registra actor.

El cliente OAuth entregado pertenece a un proyecto Google cuya marca de consentimiento muestra FLEXQR y enlaces del otro panel. No se cambió la marca compartida del proyecto. Estas URL están preparadas para configurarlas en Información de la marca; el despliegue no equivale a aprobación/verificación de Google.

Datos: D1 `xiliana-boutique`; nuevas imágenes en R2 privado `xiliana-stock-media`. Las fotografías ya publicadas se transmiten desde la boutique mediante /media/ del panel, sin redirección del navegador. Tanto originales como nuevas imágenes requieren sesión.

Inventario → Guardar solo fotos: guarda de 1 a 3 fotografías en Datos pendientes sin nombre, código ni precio inventados. No crea existencias ni productos vendibles. Completar datos conserva esas mismas fotos y crea el producto y la auditoría en una transacción. Stock vacío permanece desconocido.

La web pública de Xiliana sigue siendo independiente. Culqi y la sincronización de pedidos web no están integrados todavía.


## Actualización 29/10/2026

La propietaria autorizada es `xilianaboutique@gmail.com` (pendiente de su primer inicio de sesión Google); `fabrizziopelaez91@gmail.com` es Soporte. Soporte accede a las secciones operativas, reportes, configuración informativa y auditoría; no puede gestionar usuarios ni consultar o modificar credenciales. Los permisos se verifican en backend y frontend. La migración 0006 agrega user_role_overrides para el rol soporte sin reconstruir users; al cambiar el rol se revocan sesiones. La clave secreta del Worker debe preservarse en cada despliegue.
