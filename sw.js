// Sube el número de versión cada vez que cambies index.html
const CACHE = 'agenda-hulp-v1';

const LOCALES = ['./', './index.html', './manifest.json', './icono-180.png', './icono-192.png', './icono-512.png'];
const TAILWIND = 'https://cdn.tailwindcss.com';
const FUENTES_CSS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Archivos propios: si falla alguno, la instalación falla (así no queda a medias)
    await cache.addAll(LOCALES);

    // Recursos externos: se intentan guardar, pero si fallan no se rompe nada
    try {
      const r = await fetch(TAILWIND, { mode: 'no-cors' });
      await cache.put(TAILWIND, r);
    } catch (e) {}

    try {
      const r = await fetch(FUENTES_CSS);
      const css = await r.clone().text();
      await cache.put(FUENTES_CSS, r);
      const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
      await Promise.all(urls.map(async u => {
        try { await cache.put(u, await fetch(u)); } catch (e) {}
      }));
    } catch (e) {}

    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(req, { ignoreVary: true, ignoreSearch: req.mode === 'navigate' });
    if (guardado) return guardado;

    try {
      const resp = await fetch(req);
      if (resp && (resp.ok || resp.type === 'opaque')) {
        cache.put(req, resp.clone());
      }
      return resp;
    } catch (e) {
      if (req.mode === 'navigate') {
        const inicio = await cache.match('./index.html');
        if (inicio) return inicio;
      }
      return new Response('Sin conexión', { status: 503, statusText: 'Sin conexión' });
    }
  })());
});
