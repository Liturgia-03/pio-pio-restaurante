const CACHE_NAME = "pio-pio-menu-v4";
const STATIC_ASSETS = [
  "/menu",
  "/logo-pio-pio.png",
  "/manifest.json",
  "/manifest-menu.json",
  "/manifest-waiter.json",
  "/favicon.ico",
];

// Instalación: Cachear assets esenciales sin abortar si alguno falla individualmente
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        STATIC_ASSETS.map((asset) => cache.add(asset))
      );
    })
  );
  self.skipWaiting();
});

// Activación: Limpieza de caches antiguos
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Intercepción de peticiones
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // 1. REGLA ESTRICTA: NUNCA cachear APIs ni panel administrativo ni vista de mesero
  if (
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/waiter")
  ) {
    return;
  }

  // 2. Navegación principal (HTML de la carta digital /menu): NETWORK FIRST con fallback a caché de /menu
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then((res) => res || caches.match("/menu"))
        )
    );
    return;
  }

  // 3. Bundles versionados de Next.js (/_next/static/*) y assets estáticos: CACHE FIRST
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/logo-pio-pio.png" ||
    url.pathname.startsWith("/manifest") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".woff2")
  ) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Por defecto, red directa
  event.respondWith(fetch(event.request));
});
