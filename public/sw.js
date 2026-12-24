const CACHE_NAME = "demonk-os-static-v2"
const STATIC_PRECACHE = [
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
]

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_PRECACHE).catch(err => console.warn("PWA cache pre-fetch notice:", err))
    })
  )
  self.skipWaiting()
})

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            return caches.delete(key)
          }
        })
      )
    })
  )
  self.clients.claim()
})

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".woff2") ||
    url.hostname.includes("fonts.bunny.net")
  )
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return

  const url = new URL(event.request.url)

  // Only cache same-origin static assets and fonts — NEVER cache authenticated HTML, RSC, or API responses
  if (url.origin !== location.origin && !url.hostname.includes("fonts.bunny.net")) return
  if (!isStaticAsset(url)) return

  event.respondWith(
    caches.match(event.request).then(cached => {
      const networkFetch = fetch(event.request)
        .then(response => {
          if (response && response.status === 200) {
            const responseClone = response.clone()
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone)
            })
          }
          return response
        })
        .catch(() => cached)
      return cached || networkFetch
    })
  )
})
