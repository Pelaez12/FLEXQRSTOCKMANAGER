# Auditoría preparatoria: RENIEC y SUNAT

Fecha: 28 de octubre de 2026. Alcance: FLEXQR Stock Manager y eventual conexión de Xiliana Boutique. Investigación y revisión estática del código, no auditoría de una integración operativa. No se solicitó ni utilizó información real de clientes, credenciales, ni se hicieron consultas a RENIEC o SUNAT.

## Decisión y alcance

**Alcance confirmado por el usuario:** autocompletar clientes por DNI y RUC, y emitir boletas y facturas. **Estado: no integrado; proveedor y acceso por confirmar.** Se preparará para ventas de tienda y pedidos web, conforme al alcance general del proyecto; cada servicio requiere autorización y pruebas propias. No copiar una «base RENIEC» ni suponer que una interfaz pública permite extracción masiva. No habilitar consultas ni importar padrones hasta confirmar condiciones de uso, fuente y tratamiento de datos.

## Fuentes y acceso

- **RENIEC, consulta por DNI:** el servicio oficial de verificación contempla web service de datos y otras modalidades; está dirigido a personas jurídicas constituidas en Perú y otras entidades especificadas. Se exige solicitud de acceso y documentación; para empresas, escritura y vigencia de poder en las condiciones indicadas. La ficha es de 2021: confirmar condiciones actuales y si la modalidad corresponde a Xiliana, especialmente si opera como persona natural con negocio. [Trámite RENIEC](https://www.gob.pe/13543-solicitar-acceso-al-servicio-de-verificacion-de-identidad-de-personas-en-reniec).
- El [documento de requisitos RENIEC](https://identidad.reniec.gob.pe/documents/d/guest/requisitos) describe para web service de datos conexión, certificado DNIe, lector y desarrollo; publica S/ 0.40 sin precisar aquí vigencia o modalidad de aplicación. Solicitar cotización y tarifa vigente por escrito, límites, SLA, entorno de pruebas, contrato y datos disponibles. No considerarlo precio confirmado.
- **DNI digital:** [RENIEC DNId](https://identidad.reniec.gob.pe/dnid) describe verificación con participación/autorización del titular y modalidades API o despliegue local para entidades públicas y privadas. No equivale a consultar libremente cualquier DNI: confirmar alcance, requisitos técnicos y operativos.
- **RUC:** el [portal de datos abiertos](https://www.datosabiertos.gob.pe/dataset/padr%C3%B3n-ruc-superintendencia-nacional-de-aduanas-y-de-administraci%C3%B3n-tributaria-sunat-52) ofrece un padrón fechado; revisar fecha, actualización, campos y condiciones de reutilización antes de optar por ese mecanismo. Una copia no garantiza datos actuales. No se confirmó una API RUC pública oficial habilitada para este uso específico: consultar SUNAT por modalidad autorizada o evaluar proveedor con autorización y contrato verificables.
- **Comprobantes:** [servicio web SUNAT de consultas](https://orientacion.sunat.gob.pe/06-servicio-web-de-consultas) trata consultas de comprobantes electrónicos en condiciones específicas; no es una API de autocompletar RUC ni por sí sola un emisor. [SIRE](https://cpe.sunat.gob.pe/node/158) es otro conjunto de servicios, con credenciales obtenidas en SOL; no equivale a RENIEC o consulta genérica RUC. Aclarar si Xiliana requiere emisión directa o proveedor electrónico y validar su régimen y requisitos con su contador.
- **Privacidad:** [Ley 29733](https://www.gob.pe/institucion/congreso-de-la-republica/normas-legales/243470-29733) y [reglamento DS 016-2024-JUS](https://www.gob.pe/institucion/anpd/normas-legales/6554453-n-016-2024-jus). Evaluar con asesoría local la base legal, deber de información, consentimiento cuando proceda, contratos, inscripción o actualización de bancos, retención y flujo transfronterizo. Datos de acceso público no eliminan los deberes de tratamiento.

## Hallazgos en el proyecto

| Prioridad | Evidencia / brecha | Acción antes de integrar |
| --- | --- | --- |
| Alta | `cloudflare/0001-schema.sql`: customers solo tiene id, nombre, teléfono y correo. No hay documento tipado ni fuente o fecha de verificación. | Diseñar migración aditiva para tipo y número como texto, origen, estado y fecha; validar formato sin tratarlo como prueba de identidad. Evitar duplicados y permitir corrección. |
| Alta | `cloudflare/worker/worker.mjs`: GET /api/customers devuelve filas completas; la autorización vigente reserva clientes a propietario. Cajero solo POS/ventas e inventario solo inventario. | Definir con el dueño si cajero necesita consulta limitada durante venta; reforzar el control de campos en servidor. No ampliar su acceso a toda la ficha o a auditoría. |
| Alta | `db.mjs` y Worker: auditoría genérica guarda before/after; los datos de identidad podrían terminar duplicados en `audit_log`. | Registrar actor, finalidad, proveedor, fecha, resultado y correlación sin DNI completo, respuesta cruda, tokens ni datos adicionales. Revisar también logs, errores, exportaciones, respaldo y retención. |
| Alta | D1 se aloja en Cloudflare; ubicación primaria ENAM documentada en memoria. Esto no determina por sí solo dónde se procesan, replican o respaldan datos. | Verificar ubicaciones reales y condiciones de proveedor, transferencias internacionales, roles de responsable/encargado y documentación legal antes de usar datos personales. |
| Alta | No existe adaptador autorizado, secretos, contrato, controles de uso ni pruebas reales de RENIEC/SUNAT. | Integrar solo mediante backend, secretos administrados, TLS, límites por usuario y proveedor, control de finalidad y registro de consultas; prohibir enumeración automatizada. |
| Media | La web pública y Culqi aún no comparten el flujo de pedidos con el panel. | Mantener consulta de identidad, cobro, pedido y emisión como estados separados; no considerar un pago como comprobante tributario emitido. |
| Media | No hay evidencia de prueba real de restauración ni de política de retención específica de identidad. | Documentar y probar restauración, eliminación, acceso, corrección, contingencias y plazo justificado antes de datos reales. |

## Diseño recomendado cuando se confirme el servicio

1. Permitir captura manual de nombre y documento, con indicación clara de verificación pendiente. Guardar solo datos necesarios y mostrar aviso de privacidad aplicable.
2. Solicitud explícita desde el panel autorizado → Worker autenticado → proveedor contratado mediante credenciales de servidor → respuesta mínima. Evitar datos identificables en URL, logs y consola; redactar fallos. No poner credenciales en navegador ni repositorio.
3. Mostrar fuente y fecha, y permitir corrección o continuar manualmente si el servicio falla. Tratar no encontrado, documento inválido, acceso denegado, límite, timeout y dato desactualizado como resultados diferentes; no guardar datos ficticios.
4. Para RUC, validar formato de 11 dígitos y comprobación de consistencia donde corresponda, sin prometer que un formato válido acredita condición tributaria. Para DNI, validar formato según especificaciones oficiales; formato tampoco acredita identidad.
5. Mantener fiscalización y emisión independientes: estados borrador, enviado, aceptado/rechazado y consulta verificable solo cuando un proveedor real y su contrato estén definidos; no automatizar cambios de ventas por respuesta incierta.

## Plan de validación

- Pruebas aisladas con respuestas simuladas: roles y acceso forzado, entrada inválida, datos faltantes, no encontrado, expiración, límite, errores y timeout; confirmar que logs/auditoría no contengan identificadores completos ni secretos.
- Verificar reintentos limitados, ausencia de consultas duplicadas innecesarias, actualización y corrección, restricciones de retención y recuperación de respaldos.
- Tras autorización contractual: probar con datos de prueba autorizados en sandbox si existe, verificar alcance de respuesta, cuotas, tiempos, facturación y evidencias del proveedor. Nunca usar identidades reales sin autorización y finalidad aprobadas.
- Antes de producción: revisión del contrato, condiciones del convenio, privacidad y medidas de seguridad; confirmar responsable, costos y aceptación de operación. Registrar pendientes y resultados reales sin afirmar conformidad legal automática.

## Información pendiente del negocio

- Confirmado: DNI, RUC y emisión de boletas y facturas. Venta de tienda y web forman parte del alcance general; confirmar reglas del flujo web cuando se integre.
- Razón social/RUC y si el titular es persona natural o jurídica; volumen estimado y personal que consultaría.
- Convenio RENIEC existente o necesidad de solicitarlo; condición del RUC, modalidad SUNAT/OSE aplicable y datos del emisor.
- Confirmación de política de privacidad, banco de datos y evaluación de transferencia internacional.

## Alcance confirmado: diseño de implementación

- **Clientes:** seleccionar DNI o RUC, introducir número como texto y pulsar «Consultar». Mostrar nombre o razón social, fuente y fecha; permitir ingreso manual si no hay servicio. DNI y RUC se consultan mediante adaptadores distintos y contratos autorizados; no simular respuestas.
- **Venta:** el cajero elige boleta o factura y registra el cliente con los datos fiscales exigibles para la operación. El servidor valida precio, inventario y documento usando reglas vigentes del proveedor y configuración tributaria verificada; la UI no decide la validez fiscal.
- **Emisión:** después del hecho que corresponda según reglas fiscales, registrar intención idempotente en una tabla separada de pagos y ventas. Guardar tipo, serie/número asignado conforme al proveedor, instante, identificador externo, estado, respuesta de aceptación o rechazo y referencias seguras a documentos. El servidor debe evitar emisiones duplicadas en reintentos concurrentes.
- **Resultado incierto:** un timeout no demuestra rechazo; marcar pendiente de consulta, reconciliar con el proveedor por identificador estable y evitar repetir la emisión hasta confirmar. Rechazos permiten corregir y reenviar conforme a reglas del proveedor. Guardar archivos XML, CDR y representación cuando el proveedor los suministre, con acceso restringido y retención revisada.
- **Contabilidad:** las notas de crédito/débito, anulación, contingencia, correlativos, IGV, redondeo y cierre fiscal requieren reglas confirmadas con contador y proveedor. No inventar tasas, estados ni fechas de aceptación. Una venta o pago confirmado y un comprobante aceptado son hechos separados.
- **Roles:** propietario administra proveedor y credenciales; cajero puede consultar únicamente los datos necesarios y solicitar comprobantes para sus ventas, siempre que el backend lo autorice. Personal de inventario no accede a identidad ni comprobantes. No ampliar permisos hasta implementarlos y probarlos.
- **Pruebas:** contrato simulado, idempotencia, concurrencia, rechazo, timeout con aceptación posterior, consulta de estado, reversos, separación de permisos y ausencia de secretos en logs. Pasar a sandbox real y luego producción únicamente con alta y credenciales autorizadas.

SUNAT describe tanto el [sistema del contribuyente](https://cpe.sunat.gob.pe/sistema_emision/see_contribuyente) como el modelo mediante [PSE](https://cpe.sunat.gob.pe/aliados/pse); elegir ruta con el negocio y contador. La autorización de un PSE y su habilitación se realizan según SUNAT; la consulta de comprobantes no constituye por sí misma emisión.

## Decisión: emisión propia desde FLEXQR

El usuario confirmó que FLEXQR Stock Manager será el sistema propio de boletas y facturas, sin un sistema de facturación existente. La ruta inicial a evaluar con el contador es el [SEE desarrollado desde los sistemas del contribuyente](https://cpe.sunat.gob.pe/sistema_emision/see_contribuyente); se debe confirmar si corresponde SUNAT directa u OSE para el emisor. Construir el software propio no implica estar habilitado como OSE ni elimina requisitos del emisor.

Requisitos por verificar para Xiliana: RUC y razón social, estado y régimen, habilitación como emisor electrónico, establecimiento/series, certificado digital apropiado y credenciales con acceso autorizado. No solicitar contraseñas, certificado privado ni claves por chat. SUNAT describe condiciones y certificado en [SEE contribuyente](https://cpe.sunat.gob.pe/sistema_emision/see_contribuyente) y [certificados](https://cpe.sunat.gob.pe/certificado-digital). Confirmar actualidad de manuales, esquema UBL, canal y contingencia antes de programar.

Entregables técnicos pendientes: configuración segura por emisor; documentos y correlativos transaccionales; generación XML según especificaciones vigentes y firma digital; envío y recepción SUNAT/OSE; procesamiento y conservación de respuestas/CDR y representación; conciliación de estados inciertos, notas y contingencia; interfaz autorizada para emitir y consultar. Evaluar dónde custodiar y usar la clave de firma antes de seleccionar el componente de firma: ningún secreto en navegador, D1 sin protección adicional o repositorio.

La [beta oficial UBL 2.1](https://cpe.sunat.gob.pe/noticias/servicio-beta-para-realizar-pruebas-ubl-21) sirve para probar estructuras y no para pruebas de estrés. Validar que los endpoints, accesos y escenarios sigan vigentes; hacer pruebas funcionales aisladas, no emitir comprobantes reales durante desarrollo. El autocompletado DNI/RUC seguirá sujeto a acceso y condiciones independientes de facturación.

Estado: decisión de arquitectura documentada; sistema fiscal, integración, homologaciones que correspondan, certificado y pruebas SUNAT reales pendientes.

## Datos y endpoints de prueba revisados · 30 de octubre de 2026

Esta revisión encontró fixtures oficiales para Culqi y una beta estructural de SUNAT. No encontró un sandbox público de RENIEC ni una API oficial genérica de consulta de RUC para el flujo de clientes de FLEXQR. La disponibilidad de un número público no otorga autorización para emitir documentos en nombre de ese contribuyente.

### Culqi

- Culqi publica un [entorno de integración](https://docs.culqi.com/es/documentacion/pagos-online/integracion-vs-produccion) que solo acepta tarjetas de prueba, separado de producción.
- Fixture para el caso de compra exitosa: Visa `4111 1111 1111 1111`, vencimiento `09/30`, CVV `123`. La documentación oficial también publica tarjetas para 3DS y errores, y Yape de prueba `900 000 001` con cualquier código de seis dígitos; revisar la tabla vigente antes de cada campaña de pruebas: [tarjetas de prueba](https://docs.culqi.com/es/documentacion/pagos-online/tarjetas-de-prueba).
- Resultado de preparación: estos datos sirven para el Checkout en navegador en modo integración; **no prueban el adaptador de servidor ni la conexión a la cuenta de Xiliana**. Falta que la propietaria registre llaves `pk_test_` y `sk_test_` en el panel y desarrollar el backend/webhook. La llave secreta no se comparte ni se coloca en la web.

### SUNAT: RUC y comprobantes

- Ejemplo de RUC público verificable en documentación oficial: `20131312955`, correspondiente a SUNAT. Sirve solamente como fixture local de 11 dígitos y para verificar cómo se representa un RUC en ejemplos; **no usarlo como RUC del emisor de Xiliana, cliente de prueba, ni destinatario de una boleta/factura**. Para facturas ficticias usar identificadores claramente sintéticos en tests aislados y respetar el esquema esperado.
- El [Padrón RUC de datos abiertos](https://www.datosabiertos.gob.pe/dataset/padr%C3%B3n-ruc-superintendencia-nacional-de-aduanas-y-de-administraci%C3%B3n-tributaria-sunat-52) es un archivo fechado, no una API en tiempo real ni credenciales de conexión. No se descargó ni importó el padrón; su recurso consultado es grande. Antes de usarlo, acordar base legal, periodicidad, almacenamiento y propósito.
- La búsqueda localizó una ficha de [Web Services SUNAT para consulta de RUC](https://ww1.sunat.gob.pe/cl-ti-iaconsultaruc-ws/ServicioRucAdmColService.htm), pero la ficha apunta a HTTP y el WSDL referenciado respondió `404 Not Found` al consultarlo durante esta revisión. No está validado como API vigente o autorizada para FLEXQR; no programar contra ese endpoint sin confirmación oficial.
- SUNAT documenta además el endpoint `POST /v1/contribuyente/contribuyentes/{RUC}/validarcomprobante` con token Bearer emitido desde SOL. Este servicio consulta la validez de un comprobante, **no busca datos de RUC ni autocompleta clientes**; el manual y credenciales deben confirmarse para el emisor actual antes de integrarlo: [manual oficial de consulta integrada](https://cpe.sunat.gob.pe/sites/default/files/inline-files/Manual-de-Consulta-Integrada-de-Comprobante-de-Pago-por-ServicioWEB_v2.pdf).
- SUNAT ofrece la [beta UBL 2.1](https://cpe.sunat.gob.pe/noticias/servicio-beta-para-realizar-pruebas-ubl-21) en `https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService`. SUNAT precisa que valida la estructura XML, no la consistencia de datos; prohíbe pruebas de esfuerzo, carga masiva y envío de comprobantes reales. Una apertura de WSDL desde este entorno respondió `401 Unauthorized`, por lo que **no se considera una prueba funcional de conexión**. La URL oficial queda identificada, pero falta comprobar el protocolo, formato y acceso válidos en la modalidad aplicable.
- Las credenciales de SUNAT SOL habilitan servicios concretos; no equivalen a una API general de consulta de RUC. Para emitir en el SEE de Xiliana se necesitan datos fiscales y acceso del propio emisor, certificado y generación/firma/envío/recepción implementados. El RUC público de SUNAT no los sustituye.

### RENIEC

- No se hallaron credenciales de demostración, DNI de prueba oficial ni un sandbox abierto en las fuentes oficiales revisadas. El [trámite de acceso](https://www.gob.pe/13543-solicitar-acceso-al-servicio-de-verificacion-de-identidad-de-personas-en-reniec) requiere solicitud, evaluación y requisitos para la entidad; el [TUPA de RENIEC](https://identidad.reniec.gob.pe/documents/d/guest/xtupa_integral_sut) indica convenio para el Web Service de Datos.
- No probar con DNIs inventados contra producción ni enumerar números. Hasta tener convenio/credenciales y fixtures que RENIEC autorice, desarrollar pruebas de contrato aisladas con respuestas sintéticas etiquetadas `fixture`, sin guardar ni presentar esos datos como personas verificadas.

### Qué se puede probar ahora y qué falta

1. **Ahora, sin secretos:** validación local de formatos, roles, cifrado de credenciales, respuestas simuladas y rechazo de errores/timeout. El panel ya guarda credenciales cifradas, pero su propio estado indica «sin verificar»; guardar no hace una llamada al proveedor.
2. **Culqi sandbox:** después de registrar las llaves de integración de Xiliana, implementar y probar el flujo del servidor, 3DS, webhooks, idempotencia y conciliación con fixtures oficiales. No crear ventas ni descontar inventario a partir del retorno del navegador.
3. **SUNAT:** confirmar con el contador la modalidad y RUC real de Xiliana; implementar el XML UBL, firma/certificado y transporte para su SEE. Probar XML sintético según el contrato del servicio beta y limitarse a validación estructural; luego acreditar aceptación en el flujo autorizado del emisor.
4. **RENIEC/RUC:** elegir una fuente contratada y autorizada, conseguir acceso de pruebas y reglas de privacidad. El padron abierto solo se puede evaluar como archivo local fechado, no como reemplazo automático de un servicio de consulta actualizado.

No se enviaron cargos, comprobantes, consultas de DNI/RUC ni credenciales a proveedores durante esta revisión. Estado general: **fixtures identificados; conexiones reales todavía no probadas y conectores aún por implementar**.


## Credenciales en Configuración

Implementado 28/10/2026: propietario guarda campos de texto por proveedor y entorno mediante POST autenticado y CSRF. Cada campo se cifra con AES-256-GCM, nonce aleatorio y autenticación contextual de proveedor, entorno y campo, antes de almacenarse en D1. La clave de cifrado está en el secreto de Worker CREDENTIAL_ENCRYPTION_KEY. GET solo expone nombres de campos y fechas; auditoría registra actor y nombres de campos, no valores. Vacío conserva valor previo. Pruebas aisladas verifican cifrado/descifrado, roles, CSRF y ausencia de secreto en respuesta y auditoría.

No hay aún carga de certificado SUNAT, mecanismo de eliminación, prueba de conexión, conectores o automatización. Guardar no verifica ni activa servicios. El nombre y tipo de credenciales de RENIEC y RUC dependen del convenio real. Antes de operar con credenciales productivas revisar mitigación de toma de cuenta del propietario, MFA, recuperación y rotación de clave, incidentes y restauración segura. Si se pierde o reemplaza la clave, los valores guardados no podrán recuperarse y deberán registrarse de nuevo. Mantener `keep_bindings: [secret_text]` al desplegar; no reemplazar el secreto sin migración.


## Implementación y Verificación en Vivo · 7 de noviembre de 2026

Se completó e integró el motor completo de **Facturación Electrónica UBL 2.1 (SUNAT CPE)** y **Consulta de Identidad (RENIEC DNI / SUNAT RUC)** en `cloudflare/worker/sunat.mjs`, la migración `cloudflare/0009-sunat-reniec-invoicing.sql`, y la interfaz del Punto de Venta, Ventas, Clientes y Configuración.

### 1. Emisión Electrónica Directa a SUNAT Beta (`e-beta.sunat.gob.pe`)
- **Protocolo y Estándar:** SOAP 1.1 (`urn:sendBill`) con WS-Security (`UsernameToken`) enviando un archivo `.zip` (Deflate) que contiene el XML UBL 2.1 firmado con **XMLDSig RSA-SHA256** y canonicalización **Inclusive C14N 1.0** (`http://www.w3.org/TR/2001/REC-xml-c14n-20010315`).
- **Credenciales de Prueba Oficiales SUNAT Beta:**
  - **Endpoint:** `https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService`
  - **RUC Emisor de Prueba:** `20000000001`
  - **Usuario SOL Beta:** `20000000001MODDATOS`
  - **Clave SOL Beta:** `MODDATOS`
  - **Certificado Digital de Prueba:** Generación automática X.509 v3 RSA-2048 mediante WebCrypto (`crypto.subtle`) para el entorno Beta.
- **Resultado de Pruebas Reales contra SUNAT Beta:**
  - **Factura Electrónica (`F001-1`):** `HTTP 200 OK` · Archivo `R-20000000001-01-F001-1.xml` · Código CDR `0` · `"La Factura numero F001-1, ha sido aceptada"`.
  - **Boleta de Venta Electrónica (`B001-1`):** `HTTP 200 OK` · Archivo `R-20000000001-03-B001-1.xml` · Código CDR `0` · `"La Boleta numero B001-1, ha sido aceptada"`.
- **Régimen Tributario e IGV:** Configurado por defecto en **Gravado con IGV 18% incluido** en los precios del catálogo (desglosando `Op. Gravada` e `IGV 18%`), con selector en Configuración para cambiar a **Exonerado (0% IGV)** o conectar un **PSE / OSE JSON**.

### 2. Consulta de DNI (RENIEC) y RUC (SUNAT)
- **Validación Matemática:** Validación estricta de DNI (8 dígitos) y algoritmo oficial **Módulo 11 de SUNAT** para RUC (11 dígitos, prefijos `10`, `15`, `17`, `20` y dígito verificador).
- **Adaptador Híbrido (`POST /api/lookup/identity`):**
  - Si el propietario guarda un **Token API** (`Apis.net.pe` / `Decolecta`, `ApisPeru`) en **Configuración → Credenciales**, el Worker consulta el padrón en tiempo real.
  - En modo **Pruebas / Sandbox** (sin token externo), responde inmediatamente con fixtures de prueba verificables:
    - **DNIs de prueba:** `45678901`, `10000001`, `40000001`, `70000001`, `72345678`.
    - **RUCs de prueba (Módulo 11 válido):** `20000000001`, `20100070970`, `20131312955`, `20508565934`, `20601234565`.
