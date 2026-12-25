// Service Worker von Polimetris: hält alle Dateien im Cache, damit das Spiel offline läuft.
// Wenn sich eine ausgelieferte Datei ändert, VERSION hochzählen. Sonst behalten Geräte die alten Dateien.
const VERSION = 'polimetris-1.22.0';
const FILES = [
  './',
  'index.html',
  'data.js',
  'engine.js',
  'game.js',
  'styles.js',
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

// Am HTTP-Cache vorbei laden, damit alle Dateien zur selben Version gehören.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

// Die Seite schickt das, wenn die Person „Aktualisieren“ tippt.
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('polimetris-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Immer zuerst der Cache dieser Version, auch für die Seite selbst. So startet das Spiel bei hängendem Netz sofort,
// und Seite, Skripte und Texte passen immer zusammen. Updates kommen über eine neue sw.js.
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  const base = new URL('./', location.href).pathname;
  const page = req.mode === 'navigate' && (url.pathname === base || url.pathname === base + 'index.html');
  e.respondWith(
    caches.open(VERSION)
      .then(c => c.match(page ? 'index.html' : req, { ignoreSearch: true }))
      .then(hit => hit || fetch(req))
  );
});
