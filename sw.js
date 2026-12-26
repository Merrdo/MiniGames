const CACHE = 'dd-v165'; // dosyaları değiştirince sürümü artır
const ASSETS = [
  './', './index.html', './manifest.json', './js/app.js', './js/alev.js', './js/dev.js', './js/death.js', './js/win.js', './js/quotes.js', './js/boss.js', './js/hunt.js', './js/taunts.js', './js/sapan.js', './js/map.js', './js/shop.js', './js/wiki.js', './js/catalog.js', './js/skins.js', './js/audio.js', './js/levels.js', './js/ice.js', './js/multiplier.js', './js/rules.js', './js/intro.js', './audio/battle.mp3', './audio/boom.mp3', './audio/bounce.mp3', './audio/break.mp3', './audio/calm.mp3', './audio/chop.mp3', './audio/clang.mp3', './audio/click.mp3', './audio/coin.mp3', './audio/death.mp3', './audio/drum.mp3', './audio/fire.mp3', './audio/helmet.mp3', './audio/hub.mp3', './audio/lose.mp3', './audio/menu.mp3', './audio/over.mp3', './audio/pop.mp3', './audio/shop.mp3', './audio/split.mp3', './audio/throw.mp3', './audio/thud.mp3', './audio/win.mp3', './audio/wood.mp3', './audio/wound.mp3', './icons/icon-192.png', './icons/icon-512.png',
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
