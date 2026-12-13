// Minimal service worker: makes the app installable and readable offline.
// - Navigations: network first, fall back to the cached shell.
// - Hashed build assets and icons: cache first.
// - API: network first, fall back to the last good response.
// - /feed.xml and anything cross-origin: untouched.
const VERSION = 'v1'
const SHELL = `shell-${VERSION}`
const RUNTIME = `runtime-${VERSION}`

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL).then(c => c.addAll(['/', '/manifest.webmanifest', '/icons/icon.svg'])))
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => ![SHELL, RUNTIME].includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const networkFirst = async (request, cacheName, fallbackUrl) => {
  const cache = await caches.open(cacheName)
  try {
    const res = await fetch(request)
    if (res.ok) cache.put(fallbackUrl ?? request, res.clone())
    return res
  } catch (err) {
    const hit = await cache.match(fallbackUrl ?? request)
    if (hit) return hit
    throw err
  }
}

const cacheFirst = async request => {
  const cache = await caches.open(RUNTIME)
  const hit = await cache.match(request)
  if (hit) return hit
  const res = await fetch(request)
  if (res.ok) cache.put(request, res.clone())
  return res
}

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return

  if (request.mode === 'navigate') return event.respondWith(networkFirst(request, SHELL, '/'))
  if (url.pathname.startsWith('/api/img')) return event.respondWith(cacheFirst(request))
  if (url.pathname.startsWith('/api/')) return event.respondWith(networkFirst(request, RUNTIME))
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) return event.respondWith(cacheFirst(request))
})
