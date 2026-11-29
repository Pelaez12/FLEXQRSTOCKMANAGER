# Auditoría de permisos y herramientas

**Fecha:** 5 de noviembre de 2026  
**Ámbito:** `XILIANA/`, `FLEXQR STOCK MANAGER/`, las carpetas de Skills visibles para Codex y las herramientas MCP disponibles en esta sesión.

## Resultado

- La sesión informa acceso al sistema de archivos sin sandbox. Esto describe las capacidades del runtime de Codex; no modifica las ACL de Windows.
- Se inspeccionaron permisos NTFS en el proyecto y las carpetas de Skills. Un recorrido de 5,738 rutas no encontró excepciones de ACL explícitas. Los directorios principales heredan las ACL de sus padres.
- Propietarios observados: `XILIANA/` — `DESKTOP-CM2M598\\CodexSandboxOffline`; `FLEXQR STOCK MANAGER/`, `cloudflare/` y `app/` — `DESKTOP-CM2M598\\USER`; carpetas de Skills inspeccionadas — `DESKTOP-CM2M598\\USER`.
- Las ACL heredadas del proyecto incluyen Control total para `SYSTEM`, `Administrators` y el usuario; grupos/SID de sandbox con modificación; `Todos` tiene una denegación de eliminación de subdirectorios y archivos. No se modificaron ACL.
- Carpetas locales de Skills: `C:\\Users\\USER\\.codex\\skills` (21 subcarpetas) y `C:\\Users\\USER\\.agents\\skills` (30). `C:\\Users\\USER\\.codex\\plugins\\cache` también se inspeccionó. Permisos generales: usuario/SYSTEM/Administrators con Control total; `CodexSandboxUsers` con lectura y ejecución.
- El inventario de herramientas de esta sesión mostró los namespaces MCP `artifact_session`, `cloudflare`, `codex_app`, `codex_apps`, `node_repl` y `rea`, además de búsqueda web y ejecución local. No existe en esta sesión una consulta única que enumere las autorizaciones internas de cada MCP o de todos los conectores instalables; el inventario refleja herramientas expuestas aquí, no una auditoría de sus servidores.

## Credencial Cloudflare usada por Wrangler

`wrangler whoami` identificó `fabrizziopelaez91@gmail.com`. Cloudflare mostró estos permisos efectivos en el token OAuth local: `user(read)`, `offline_access`, `k2.read`, `k2.write`, `account(read)`, `workers(write)`, `workers_kv(write)`, `workers_routes(write)`, `workers_scripts(write)`, `workers_tail(read)`, `d1(write)`, `pages(write)`, `zone(read)`, `ssl_certs(write)`, `ai(write)`, `ai-search(write)`, `ai-search(run)`, `agent-memory(write)`, `queues(write)`, `pipelines(write)`, `secrets_store(write)`, `artifacts(write)`, `flagship(write)`, `containers(write)`, `cloudchamber(write)`, `connectivity(admin)`, `email_routing(write)`, `email_sending(write)`, `browser(write)` y `challenge-widgets.write`.

El alcance excede Stock Manager y permite modificar varios productos de la cuenta. No se alteró ni revocó el token porque podría afectar otros servicios; la siguiente renovación debería usar una credencial dedicada con acceso mínimo para Workers, D1, R2 y la ruta necesaria. Los valores secretos no se leyeron ni se copiaron a este informe.

## Archivos y datos

El escaneo de nombres sensibles solo encontró `.env.example` y una migración cuyo nombre alude a secretos; ninguno contiene valores de credenciales. La llave `CREDENTIAL_ENCRYPTION_KEY` existe como secreto del Worker y se mantuvo fuera del reporte. Los secretos omitidos se conservan con `keep_vars` en Wrangler.

No se cambió ningún permiso local, token, rol, secreto ni conexión MCP durante esta auditoría.
