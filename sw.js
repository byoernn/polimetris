// Service Worker von Polimetris: hält alle Dateien im Cache, damit das Spiel offline läuft.
// Wenn sich eine ausgelieferte Datei ändert, VERSION hochzählen und danach `node tools/hashes.js` ausführen.
// Sonst behalten Geräte die alten Dateien.
const VERSION = 'polimetris-1.23.1';
// Alle Dateien im Cache mit Fingerabdruck (SHA-256, gekürzt). `node tools/hashes.js` schreibt die Werte.
const HASH = {
  './': '0ee3101c8a4057dc',
  'index.html': '0ee3101c8a4057dc',
  'data.js': 'f27a77081550f331',
  'engine.js': '10b758bc80540160',
  'game.js': '62dc9df99806228b',
  'styles.js': '80435f82c415ced4',
  'worker.js': '626282a23c40bc67',
  'i18n/de.json': '2305d8a214ba5a29',
  'i18n/en.json': '4373311f621223c1',
  'vendor/truegames-core/src/client/diag.js': 'b7713e39cac0d0ad',
  'vendor/truegames-core/src/client/files.js': 'c314a6e13eabc805',
  'vendor/truegames-core/src/shared/diag.js': '63617e7454f019d0',
  'vendor/truegames-core/src/shared/engine.js': 'f3c7e27f983925cf',
  'vendor/truegames-core/src/shared/rng.js': '0280ae36d2f19e84',
  'vendor/truegames-core/src/shared/names.js': '55a4dd07266c7ab5',
  'manifest.json': 'cffcfe864d6b0ac3',
  'fonts/inter-latin-400-normal.woff2': '8909904ab6c872eb',
  'fonts/inter-latin-600-normal.woff2': 'f9a06e79cd3a2a20',
  'fonts/chakra-petch-latin-600-normal.woff2': 'a5888696e9eb1b4b',
  'fonts/chakra-petch-latin-700-normal.woff2': 'ce5095dc1cb200aa',
  'icons/icon-192.png': 'adff4f895ef7fd76',
  'icons/icon-512.png': '839955f08b212204',
  'icons/icon-maskable-192.png': '8e179fe74593183f',
  'icons/icon-maskable-512.png': '2de56406eca01821',
  'icons/apple-touch-icon.png': '635b5a708f0b7d23',
  'icons/favicon-48.png': 'cab16ba5c5e03f66'
};

// Cloudflare verteilt neue Dateien nicht überall gleichzeitig. Darum prüft load jede Datei und versucht es bis zu dreimal.
// Der HTTP-Cache wird umgangen.
const TRIES = 3, WAIT = 1500;
async function load(f) {
  for (let i = 1; ; i++) {
    const r = await fetch(new Request(f, { cache: 'reload' }));
    if (r.ok) {
      const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()));
      if ([...d].map(x => x.toString(16).padStart(2, '0')).join('').startsWith(HASH[f])) return [f, r];
    }
    if (i === TRIES) throw new Error('Falsche Fassung: ' + f);
    await new Promise(ok => setTimeout(ok, WAIT));
  }
}

// Erst wenn alle Dateien passen, kommen sie in den Cache. Sonst schlägt install fehl, und die alte Version bleibt aktiv.
// Der Browser versucht es bei der nächsten Suche nach Updates erneut.
self.addEventListener('install', e => {
  e.waitUntil(Promise.all(Object.keys(HASH).map(load)).then(async all => {
    const c = await caches.open(VERSION);
    await Promise.all(all.map(([f, r]) => c.put(f, r)));
  }));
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
