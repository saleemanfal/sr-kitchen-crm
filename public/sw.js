// SR Kitchen CRM – background worker for phone notifications
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { title: 'SR Kitchen CRM', body: e.data ? e.data.text() : '' } }
  const silent = !!d.silent
  e.waitUntil(self.registration.showNotification(d.title || 'SR Kitchen CRM', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'badge.png',
    tag: d.tag || undefined,
    renotify: true,
    silent,
    vibrate: silent ? [] : [250, 120, 250],
    data: { url: d.url || '' },
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const hash = (e.notification.data && e.notification.data.url) || ''
  const target = new URL('./' + (hash.startsWith('#') ? hash : ''), self.registration.scope).href
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); c.postMessage({ open: hash }); return }
    }
    await self.clients.openWindow(target)
  })())
})
