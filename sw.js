// Descansos en vuelo: guarda la app en el dispositivo para usarla sin conexión.
const PREFIX = 'descansos-';
const CACHE = PREFIX + 'v2';
const FILES = ["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "b612-400.woff2", "b612-700.woff2", "b612-mono-400.woff2", "b612-mono-700.woff2"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function responder(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, {ignoreSearch: true});
  if (hit) return hit;
  try {
    const res = await fetch(req);
    // Si falta la copia, se vuelve a guardar al usar la app con conexión.
    if (res.status === 200 && req.url.startsWith(self.registration.scope)) {
      cache.put(req, res.clone()).catch(() => {});
    }
    return res;
  } catch (err) {
    if (req.mode !== 'navigate') return Response.error();
    return (await cache.match('index.html')) || new Response(
      '<meta charset="utf-8"><p>Abre la app una vez con conexión.</p>',
      {headers: {'Content-Type': 'text/html; charset=utf-8'}});
  }
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(responder(e.request));
});
