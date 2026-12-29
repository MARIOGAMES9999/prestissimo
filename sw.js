// Prestissimo sin conexión. La página tiene una caja por versión; los demás archivos van en un paquete aparte y se piden con su huella (?h=)
const CAJA = 'prestissimo-4.3-ddb4f416e0', PAQ = 'paquete-prestissimo', FIJOS = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(FIJOS.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('prestissimo-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => L[0] ? L[0].focus() : clients.openWindow('./'))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('x-paquete')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CAJA), guardada = await c.match('./');
      if (guardada && u.searchParams.has('app')) return guardada; // instalado: abre al momento lo que tiene; la versión nueva se prepara por detrás y avisa
      const red = fetch('./', { cache: 'no-cache' }).then(r => { if (r.ok) c.put('./', r.clone()); return r; });
      if (!guardada) return red; red.catch(() => { }); const lento = new Promise(f => setTimeout(() => f(null), 6000)); try { return await Promise.race([red, lento]) || guardada; } catch { return guardada; }
    })()); return;
  }
  if (u.searchParams.has('h')) { e.respondWith(caches.open(PAQ).then(c => c.match(e.request.url, { ignoreVary: true }).then(r => r || fetch(e.request).then(q => { if (q.ok && q.status === 200) c.put(e.request.url, q.clone()).catch(() => { }); return q; })))); return; }
  e.respondWith(caches.open(CAJA).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
});
