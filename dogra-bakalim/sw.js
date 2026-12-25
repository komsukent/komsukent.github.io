// Doğra Bakalım: oyun sadece internet varken açılır (girişler sayılabilsin diye). Büyük dosyalar saklanır ki her seferinde yeniden inmesin.
const AD = 'dogra-bakalim-2', DOSYA = ['manifest.json', 'icon-192.png'];
const YOK = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Doğra Bakalım</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#15233f;color:#fff;font:700 17px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;padding:24px;box-sizing:border-box}h1{font-size:28px;line-height:1.2;margin:18px 0 8px}p{margin:0 auto 24px;max-width:300px}img{width:104px;border-radius:24px}button{border:0;border-radius:28px;background:#ffd23f;color:#3d2c00;font:800 20px system-ui;padding:16px 34px}</style></head><body><div><img src="icon-192.png" alt=""><h1>İnternet yok</h1><p>Doğra Bakalım için internet lazım. Bağlanınca kaldığın yerden devam edersin.</p><button onclick="location.reload()">Tekrar dene</button></div><script>function bak(){fetch('manifest.json?'+Date.now(),{method:'HEAD',cache:'no-store'}).then(function(r){if(r.ok)location.reload()}).catch(function(){})}addEventListener('online',bak);setInterval(bak,3000)</script></body></html>`;
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(DOSYA)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dogra-bakalim-') && x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => new Response(YOK, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
