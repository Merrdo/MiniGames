const CACHE = 'dd-v63'; // dosyaları değiştirince sürümü artır
const ASSETS = [
  './', './index.html', './manifest.json', './js/app.js', './js/dev.js', './js/boss.js', './js/sapan.js', './js/map.js', './js/shop.js', './js/catalog.js', './js/skins.js',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Önce ağ: güncelleme ilk açılışta gelir. İnternet yoksa ya da çok yavaşsa önbellekten açılır.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const net = fetch(req.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
    return res;
  });
  const cached = () => caches.match(req, { ignoreSearch: true });
  const slow = new Promise(done => setTimeout(done, 3000)).then(cached);
  e.respondWith(Promise.race([net, slow.then(hit => hit || net)]).catch(() => cached()));
  e.waitUntil(net.catch(() => {}));
});
