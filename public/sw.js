const CACHE_NAME = "sayso-shell-v2";
const HASHED_ASSET_RE = /^\/assets\/.+-[A-Za-z0-9_-]{8}\.(?:js|mjs|css)$/;
const PRECACHE_URLS = [
  "/",
  "/app",
  "/index.html",
  "/sayso-logo.svg",
  "/manifest.webmanifest",
];

const STATIC_ASSET_RE =
  /\.(?:js|mjs|css|svg|png|jpg|jpeg|webp|woff2?|webmanifest)$/i;

const BYPASS_PATH_RE =
  /\/(?:functions\/v1|auth|rest|storage|realtime)(?:\/|$)/i;

function shouldBypass(url) {
  const host = url.hostname.toLowerCase();
  if (
    host.endsWith(".supabase.co") ||
    host.endsWith(".supabase.in") ||
    host === "supabase.co" ||
    host.includes("supabase")
  ) {
    return true;
  }
  return BYPASS_PATH_RE.test(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(url).catch((err) => {
              // Fault-tolerant precache: never block SW install on a missing route/asset
              console.warn("[sw] precache skipped:", url, err);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return;
  }

  // Never intercept or cache Supabase / API traffic
  if (shouldBypass(url)) {
    return;
  }

  // Navigation requests: network-first, fall back to cached SPA shell (/index.html)
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (
            response.ok &&
            url.origin === self.location.origin &&
            (response.headers.get("content-type") || "").includes("text/html")
          ) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put("/index.html", copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match("/index.html")) || (await caches.match("/"));
          return (
            cached ||
            new Response("Offline — please reconnect to load SaySo.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  // Static same-origin assets: cache-first for immutable hashed bundles, stale-while-revalidate otherwise
  if (
    url.origin === self.location.origin &&
    STATIC_ASSET_RE.test(url.pathname)
  ) {
    const isImmutable = HASHED_ASSET_RE.test(url.pathname);
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached && isImmutable) {
          return cached;
        }
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const networkResponse = await networkPromise;
        return networkResponse || Response.error();
      })
    );
  }
});
