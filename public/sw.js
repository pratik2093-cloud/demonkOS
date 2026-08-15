const CACHE_NAME = "demonk-os-cache-v1"
const OFFLINE_URLS = [
  "/dashboard",
  "/auth/login",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
]

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(OFFLINE_URLS).catch(err => console.warn("PWA cache pre-fetch notice:", err))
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

self.addEventListener("fetch", event => {
  // Stale-while-revalidate for static assets, network-first for API and pages
  if (event.request.method !== "GET") return

  const url = new URL(event.request.url)

  // Only handle same-origin or font requests
  if (url.origin !== location.origin && !url.hostname.includes("fonts.bunny.net")) return

  if (url.pathname.startsWith("/api/")) {
    // API calls: Network only (never serve stale dynamic DB data)
    return
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.status === 200) {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone)
          })
        }
        return response
      })
      .catch(() => {
        return caches.match(event.request).then(cached => {
          return cached || caches.match("/dashboard")
        })
      })
  )
})
