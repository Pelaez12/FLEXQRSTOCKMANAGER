// Service Worker para FLEXQR Stock Manager
const CACHE_NAME = "flexqr-stock-v45";
const APP_SHELL = [
  "/panel",
  "/app.js",
  "/styles.css",
  "/roles.css",
  "/transitions.css",
  "/favicon.svg",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/icons/yape-official.png"
];

// 1. Instalación: Precarga del App Shell (resiliente por URL con allSettled)
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL.map(async (url) => {
            const res = await fetch(url, { cache: "no-cache" });
            if (res && res.ok) await cache.put(url, res);
          })
        )
      )
      .then(() => self.skipWaiting())
  );
});

// 2. Activación: Limpieza de cachés antiguas y reclamo de clientes
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Manejo de Mensajes (e.g. forzar actualización) y clic en alertas Yape/Bancos
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsArr) => {
      for (const c of clientsArr) {
        if ("focus" in c) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("/panel");
    }),
  );
});

async function fetchWithTimeout(req, timeoutMs = 3500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(req, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

function offlineFallbackResponse(contentType = "text/plain; charset=utf-8", body = "Sin conexión") {
  return new Response(body, {
    status: 503,
    headers: { "Content-Type": contentType },
  });
}

// 4. Intercepción de Peticiones de Red
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Solo interceptamos peticiones del mismo origen y método GET
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/descargar-apk" || url.pathname === "/conectar-apk") return;

  // A. Peticiones de API o Auth: Network-First con fallback amigable en offline
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) {
    if (req.method !== "GET") return; // POST, PUT, DELETE van directos a la red
    event.respondWith(
      fetch(req).catch(() =>
        offlineFallbackResponse(
          "application/json; charset=utf-8",
          JSON.stringify({
            error: "Sin conexión",
            offline: true,
          })
        )
      )
    );
    return;
  }

  // B. Peticiones de Navegación HTML (ej. /panel o recargas) con timeout rápido para 3G lento
  if (req.mode === "navigate") {
    event.respondWith(
      fetchWithTimeout(req, 3500)
        .then((networkResp) => {
          if (networkResp && networkResp.status === 200 && networkResp.type === "basic") {
            const copy = networkResp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkResp;
        })
        .catch(async () => {
          const cached = (await caches.match(req)) || (await caches.match("/panel"));
          return (
            cached ||
            offlineFallbackResponse(
              "text/html; charset=utf-8",
              "<!doctype html><html lang='es'><meta charset='utf-8'><title>Sin conexión</title><body><h1>Sin conexión</h1><p>No se pudo cargar el panel. Verifica tu internet e intenta nuevamente.</p></body></html>"
            )
          );
        })
    );
    return;
  }

  // B2. Código principal de la app: Network-First con timeout rápido para 3G lento
  if (["/app.js", "/styles.css", "/roles.css", "/transitions.css"].includes(url.pathname)) {
    event.respondWith(
      fetchWithTimeout(req, 3500)
        .then((networkResp) => {
          if (networkResp && networkResp.status === 200 && networkResp.type === "basic") {
            const copy = networkResp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkResp;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          return cached || offlineFallbackResponse();
        })
    );
    return;
  }

  // C. Recursos Estáticos (iconos, fuentes): Stale-While-Revalidate sin devolver nunca null/undefined
  event.respondWith(
    caches.match(req).then((cachedResp) => {
      const fetchPromise = fetch(req)
        .then((networkResp) => {
          if (networkResp && networkResp.status === 200) {
            const respClone = networkResp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, respClone));
          }
          return networkResp;
        })
        .catch(() => cachedResp || offlineFallbackResponse());

      return cachedResp || fetchPromise;
    })
  );
});
