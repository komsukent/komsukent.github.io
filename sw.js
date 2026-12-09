// Komşukent service worker: uygulama olarak yüklenebilsin diye. Önbelleğe almaz, oyun her zaman en güncel sürümle açılır.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; e.respondWith(fetch(e.request).catch(() => new Response('<meta charset="utf-8"><body style="font:600 18px system-ui;text-align:center;padding-top:40vh;background:#0f1a2e;color:#fff">📡 İnternet bağlantısı yok.<br>Bağlanınca tekrar dene.</body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))); });
