// Uygulamanın internetsiz çalışması için tüm dosyaları cihaza kaydeder.
// Dosyalarda değişiklik yapınca VERSION'u artırın; cihazlar yeni sürümü indirir.
const VERSION = 'yzlab-v13';
const ASSETS = [
  './', 'index.html', 'kamera.html', 'cizim.html', 'manifest.webmanifest',
  'lib/tf.min.js', 'lib/face-api.js', 'lib/face-models.js', 'lib/model-data.js', 'lib/doodle-data.js', 'lib/doodle-tr.js', 'lib/doodle-svg.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google Fonts: önce önbellek, arka planda güncelle (internet yoksa yedek yazı tipi kullanılır)
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION + '-fonts').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // Bazı barındırıcılar (Netlify) bağlantıları uzantısız yazar: /kamera → kamera.html
  const alt = url.pathname.endsWith('/') ? url.pathname + 'index.html'
            : /\.[a-z0-9]+$/i.test(url.pathname) ? null : url.pathname + '.html';
  e.respondWith(caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (alt && caches.match(alt)))
    .then(hit => hit || fetch(req)));
});
