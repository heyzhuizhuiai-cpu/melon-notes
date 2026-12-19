/* 離線快取：市集現場訊號差也打得開。改了檔案就把 VERSION 加一。 */
const VERSION = 'mn-v2-20261219';
const FILES = ['./', './index.html', './manifest.webmanifest', './css/style.css', './js/data.js', './js/sound.js', './js/app.js',
  './assets/logo_green.png', './assets/logo_white.png', './assets/xiaogualong.png', './assets/pattern_seeds.svg', './assets/pattern_trail.svg',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/apple-touch-icon.png', './assets/og.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 先拿網路上最新的，失敗（沒訊號）才用快取
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
});
