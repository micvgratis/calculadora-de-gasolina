// Guarda la calculadora para que funcione sin conexión (solo en la web).
const C = 'gam-v3';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'install.js', 'config.js', 'vendor/capacitor.js', 'manifest.webmanifest',
  'privacidad.html', 'aviso-legal.html', 'sobre.html', 'icons/icon-192.png',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-800-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // anuncios y Google: siempre de la red
  // Red primero (para ver siempre la última versión), caché si no hay conexión
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
