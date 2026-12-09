/* Wavvy service worker — app-shell cache for slow mobile data.
 *
 * - /_next/static/* (hashed JS/CSS/fonts): cache-first. These URLs are
 *   immutable per build, so a repeat visit downloads almost no JS/CSS.
 * - Page navigations: network-first with a 3s timeout, falling back to
 *   the cached copy of that page (then "/"). On a slow connection the
 *   shell appears from cache and fresh song data loads via the APIs.
 * - Icons: cache-first. Big install icons / keepalive.wav are NOT
 *   precached (they cost ~150 kB on first visit); they cache on use.
 * - /api/* and cross-origin (YouTube, thumbnails): never cached here.
 */
const CACHE = "wavvy-shell-v2";
const PRECACHE = ["/", "/icon-192.png", "/manifest.webmanifest"];
const NEVER_CACHE_PAGE = /^\/(api|admin|login|register)(\/|$)/;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE && k !== "wavvy-offline-v1").map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

function cachePut(request, response) {
  if (response && response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Immutable build assets + icons: cache-first, fill on miss.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icon") ||
    url.pathname === "/apple-touch-icon.png" ||
    url.pathname === "/keepalive.wav" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    e.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((r) => cachePut(request, r)))
    );
    return;
  }

  // Navigations: network-first, 3s timeout -> cached shell.
  if (request.mode === "navigate") {
    if (NEVER_CACHE_PAGE.test(url.pathname)) return; // auth/admin: network only
    e.respondWith(
      (async () => {
        const cached = (await caches.match(request)) || (await caches.match("/"));
        try {
          const network = fetch(request).then((r) => cachePut(request, r));
          if (!cached) return await network;
          const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
          return (await Promise.race([network, timeout])) || cached;
        } catch {
          if (cached) return cached;
          throw new Error("offline and no cached shell");
        }
      })()
    );
  }
  // Everything else (RSC payloads etc.): straight to network.
});
