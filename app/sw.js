// Service Worker para FLEXQR Stock Manager
const CACHE_NAME = "flexqr-stock-v44";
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

// 1. Instalación: Precarga del App Shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL).catch((err) => {
        console.warn("[SW] Advertencia al precachear recursos:", err);
      });
    }).then(() => self.skipWaiting())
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
      fetch(req).catch(() => {
        return new Response(
          JSON.stringify({
            error: "Sin conexión a internet. La información se actualizará al reconectar.",
            offline: true
          }),
          {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          }
        );
      })
    );
    return;
  }

  // B. Peticiones de Navegación HTML (ej. /panel o recargas)
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match("/panel");
        return cached || new Response("Sin conexión", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      })
    );
    return;
  }

  // B2. Código principal de la app: Network-First para ver cambios al instante al recargar
  if (["/app.js", "/styles.css", "/roles.css", "/transitions.css"].includes(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((networkResp) => {
          if (networkResp && networkResp.status === 200 && networkResp.type === "basic") {
            const copy = networkResp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkResp;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // C. Recursos Estáticos (iconos, fuentes): Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cachedResp) => {
      const fetchPromise = fetch(req).then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const respClone = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, respClone));
        }
        return networkResp;
      }).catch(() => null);

      return cachedResp || fetchPromise;
    })
  );
});
