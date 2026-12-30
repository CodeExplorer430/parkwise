/* ParkWise BCP Offline Service Worker — Shell Cache + Non-PII Public API Fallback Only */
const CACHE_NAME = "parkwise-bcp-v5";
const PUBLIC_API_ALLOWLIST = new Set([
  "/api/types.php",
  "/api/fees.php",
  "/api/health.php",
  "/api/public_occupancy.php",
]);
const SHELL_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/bcp-logo.png",
  "/images/bcp-mv-campus-hero.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "PURGE_API_CACHE") {
    event.waitUntil(
      caches.open(CACHE_NAME).then((cache) =>
        cache.keys().then((reqs) =>
          Promise.all(
            reqs
              .filter((r) => new URL(r.url).pathname.startsWith("/api/"))
              .map((r) => cache.delete(r))
          )
        )
      )
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    // NEVER cache authenticated or PII endpoints (/api/auth/*, /api/customers.php, /api/sessions.php)
    if (!PUBLIC_API_ALLOWLIST.has(url.pathname)) {
      return;
    }
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
