// Service Worker von Polimetris: hält alle Dateien im Cache, damit das Spiel offline läuft.
// Wenn sich eine ausgelieferte Datei ändert, VERSION hochzählen und danach `node tools/sw-hashes.mjs` ausführen.
// Sonst behalten Geräte die alten Dateien.
const VERSION = 'polimetris-1.24.1';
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
  'vendor/truegames-core/src/client/navigation.js',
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
// Fingerabdrücke (SHA-256, gekürzt), erzeugt mit tools/sw-hashes.mjs
const HASHES = {
  "./": 'e29f7d6a810def9b',
  "index.html": 'e29f7d6a810def9b',
  "data.js": 'f27a77081550f331',
  "engine.js": '10b758bc80540160',
  "game.js": '778334c230fa8914',
  "styles.js": '80435f82c415ced4',
  "worker.js": '626282a23c40bc67',
  "i18n/de.json": '5cbe4a6e2c35d558',
  "i18n/en.json": 'fdaa5e2afc83f7fe',
  "vendor/truegames-core/src/client/diag.js": 'b7713e39cac0d0ad',
  "vendor/truegames-core/src/client/files.js": 'c314a6e13eabc805',
  "vendor/truegames-core/src/client/navigation.js": '305a28d5b728c529',
  "vendor/truegames-core/src/shared/diag.js": '63617e7454f019d0',
  "vendor/truegames-core/src/shared/engine.js": '0d319453b970e5b9',
  "vendor/truegames-core/src/shared/rng.js": '0280ae36d2f19e84',
  "vendor/truegames-core/src/shared/names.js": '55a4dd07266c7ab5',
  "manifest.json": 'cffcfe864d6b0ac3',
  "fonts/inter-latin-400-normal.woff2": '8909904ab6c872eb',
  "fonts/inter-latin-600-normal.woff2": 'f9a06e79cd3a2a20',
  "fonts/chakra-petch-latin-600-normal.woff2": 'a5888696e9eb1b4b',
  "fonts/chakra-petch-latin-700-normal.woff2": 'ce5095dc1cb200aa',
  "icons/icon-192.png": 'adff4f895ef7fd76',
  "icons/icon-512.png": '839955f08b212204',
  "icons/icon-maskable-192.png": '8e179fe74593183f',
  "icons/icon-maskable-512.png": '2de56406eca01821',
  "icons/apple-touch-icon.png": '635b5a708f0b7d23',
  "icons/favicon-48.png": 'cab16ba5c5e03f66'
};

// Kurz nach einem Deploy liefert Cloudflare einzelne Dateien noch in der alten Fassung. Darum zählt nur eine Datei mit
// passendem Fingerabdruck. Passt sie nach drei Versuchen nicht, scheitert die Installation, und die bisherige Version bleibt.
// Der Browser versucht es beim nächsten Prüfen auf Updates neu.
async function load(file, tries = 3) {
  // cache: 'reload' umgeht den Browser-Cache
  const res = await fetch(new Request(file, { cache: 'reload' }));
  if (res.ok) {
    const sum = await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer());
    const hex = [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (HASHES[file] && hex.startsWith(HASHES[file])) return res;
  }
  if (tries <= 1) throw new Error('Falsche Fassung: ' + file);
  await new Promise((r) => setTimeout(r, 1500));
  return load(file, tries - 1);
}

// Erst alle Dateien prüfen, dann speichern
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all(FILES.map(async (f) => [f, await load(f)]))
    .then((list) => caches.open(VERSION).then((c) => Promise.all(list.map(([f, res]) => c.put(f, res))))));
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
