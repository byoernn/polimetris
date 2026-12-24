// Service Worker von Polimetris: hält alle Dateien im Cache, damit das Spiel offline läuft.
// Wenn sich eine ausgelieferte Datei ändert, VERSION hochzählen. Sonst behalten Geräte die alten Dateien.
const VERSION = 'polimetris-v17';
const FILES = [
  './',
  'index.html',
  'data.js',
  'engine.js',
  'worker.js',
  'i18n/de.json',
  'i18n/en.json',
  'vendor/truegames-core/src/client/diag.js',
  'vendor/truegames-core/src/client/files.js',
  'vendor/truegames-core/src/shared/diag.js',
  'vendor/truegames-core/src/shared/engine.js',
  'vendor/truegames-core/src/shared/rng.js',
  'vendor/truegames-core/src/shared/names.js',
  'manifest.json',
  'fonts/inter-latin-400-normal.woff2',
  'fonts/inter-latin-600-normal.woff2',
  'fonts/chakra-petch-latin-600-normal.woff2',
  'fonts/chakra-petch-latin-700-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-48.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('polimetris-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Für die Seite selbst zuerst das Netz, damit Updates online ankommen.
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put('index.html', copy));
        return res;
      }).catch(() => caches.match('index.html'))
    );
    return;
  }
  // Für Schriften, Icons und andere statische Dateien zuerst der Cache.
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
