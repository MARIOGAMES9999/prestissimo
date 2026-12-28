// Prestissimo sin conexión: la página se pide siempre a la red para tener la última versión y, si no responde, se usa la guardada
const CAJA = 'prestissimo-2.2', FIJOS = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(FIJOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('prestissimo-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CAJA), guardada = await c.match('./'), red = fetch('./', { cache: 'no-cache' }).then(r => { if (r.ok) c.put('./', r.clone()); return r; });
      if (!guardada) return red; red.catch(() => { }); const lento = new Promise(f => setTimeout(() => f(null), 6000)); try { return await Promise.race([red, lento]) || guardada; } catch { return guardada; }
    })()); return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(q => { if (q.ok && q.status === 200 && /\/(datos|videos|son)\//.test(u.pathname)) { const c = q.clone(); caches.open(CAJA).then(k => k.put(e.request, c)).catch(() => { }); } return q; })));
});
