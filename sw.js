/* 離線快取：市集現場訊號差也打得開。改了檔案就把 VERSION 加一。 */
const VERSION = 'mn-v63-20261225';
const FONTS = 'mn-fonts-v1';
const FILES = ['./index.html', './manifest.webmanifest', './css/style.css', './js/data.js', './js/sound.js', './js/app.js',
  './assets/NotoSansTC.woff', './assets/logo_green.png', './assets/logo_white.png', './assets/xiaogualong.png', './assets/pattern_seeds.svg', './assets/pattern_trail.svg',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/apple-touch-icon.png', './assets/og.png'];
// 後龍實地錄音（tools/import-audio.ps1 會自動改這一行）
const AUDIO = [];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.concat(AUDIO).map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== FONTS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 先問網路上有沒有新版（no-cache：不用瀏覽器暫存 10 分鐘的舊檔），失敗（沒訊號）才用快取
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const host = new URL(r.url).host;
  // Google 字型：用過的字存起來，離線也維持同樣字型
  if (host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }))));
    return;
  }
  if (host !== location.host) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./index.html'))));
});
