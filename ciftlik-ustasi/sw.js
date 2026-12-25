// Çiftlik Ustası: internetsiz de açılsın. İnternet varsa yeni sürümü alır, yoksa saklanan sürümle açar.
const AD = 'ciftlik-ustasi-1', DOSYA = ['./', 'manifest.json', 'icon-192.png', 'three.min.js', 'model-1.js', 'nunito-1.woff2', 'nunito-2.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ciftlik-ustasi-') && x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const anahtar = e.request.mode === 'navigate' ? './' : e.request;
  const ag = fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(AD).then(c => c.put(anahtar, k)); } return r; });
  e.respondWith(Promise.race([ag, new Promise((_, x) => setTimeout(x, 4000))]).catch(() => caches.match(anahtar).then(r => r || ag)));
});
