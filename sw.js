// 咚咚豬：離線也能打開。先用快取裡的畫面，背景再抓新版，下次打開就是新版。
// 改了 App 檔案要上線時，把版本號加一，舊快取才會清掉。
const CACHE = 'plinky-v84';
const FILES = ['./', './index.html', './manifest.webmanifest', './widget.html', './widget.webmanifest','./icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png', './icons/mascot.svg', './icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // Firebase 程式（登入與同步用）：網址裡有版本號、內容不會變，存一份，沒網路也能打開
  // 圓體字型（Google Fonts）也存一份，沒網路時字型不會跑掉
  const font = url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com';
  if (req.method === 'GET' && (font || (url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')))) {
    e.respondWith(caches.open(CACHE).then(async c => (await c.match(req)) || fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; })));
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true});
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
