const PREFIX = 'shinzai-trpg-';
const CACHE = PREFIX + 'v1';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'battle.js', 'scenes.js', 'manifest.webmanifest', 'image/icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const TIMEOUT = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  const own = url.origin === location.origin;
  if (req.method !== 'GET' || (!own && !FONT_HOSTS.includes(url.hostname))) return;

  const network = fetch(req, own ? { cache: 'no-cache' } : undefined).then(async res => {
    if (res.ok || (!own && res.type === 'opaque')) {
      const copy = res.clone();
      const c = await caches.open(CACHE);
      await c.put(req, copy);
    }
    return res;
  });
  e.waitUntil(network.catch(() => {}));

  const cached = () => caches.match(req, { ignoreSearch: own })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined));

  e.respondWith(new Promise((resolve, reject) => {
    const timer = setTimeout(() => cached().then(hit => hit && resolve(hit)), TIMEOUT);
    network.then(
      res => { clearTimeout(timer); resolve(res); },
      err => { clearTimeout(timer); cached().then(hit => hit ? resolve(hit) : reject(err)); });
  }));
});
