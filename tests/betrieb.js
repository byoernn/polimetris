// Prüft Versionen, Cache-Liste, Sicherheits-Header und die Worker-Route. Start: node tests/betrieb.js
'use strict';
const fs = require('fs'), path = require('path');
const { hash, entries } = require('../tools/hashes.js');
const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok, info) => { ok ? pass++ : fail++; console.log(`  ${ok ? 'ok ' : 'FEHLER'}  ${name}${ok || info === undefined ? '' : ' · ' + JSON.stringify(info)}`); };

(async () => {
  const v = read('version.txt').trim(), html = read('index.html'), sw = read('sw.js');
  const found = { 'game.js': /APP_VERSION='([^']+)'/.exec(read('game.js'))?.[1], 'sw.js': /VERSION = 'polimetris-([^']+)'/.exec(sw)?.[1], 'index.html': /game\.js\?v=([^"]+)"/.exec(html)?.[1], 'CHANGELOG.md': /^## (\S+)/m.exec(read('CHANGELOG.md'))?.[1] };
  check('version.txt ist eine Version', /^\d+\.\d+\.\d+$/.test(v), v);
  for (const [f, x] of Object.entries(found)) check(`${f} nennt Version ${v}`, x === v, x);

  const files = entries().map(([f]) => f).filter((f) => f !== './');
  check('Alle Dateien im Cache gibt es', files.every((f) => fs.existsSync(path.join(ROOT, f))), files.filter((f) => !fs.existsSync(path.join(ROOT, f))));
  const old = entries().filter(([f, h]) => fs.existsSync(path.join(ROOT, f)) && h !== hash(f)).map(([f]) => f);
  check('Fingerabdrücke in sw.js sind aktuell (sonst: node tools/hashes.js)', files.length > 20 && !old.length, old);
  const used = [...html.matchAll(/(?:src|href)="([\w./-]+\.\w+)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((f) => !f.endsWith('.md'));
  check('Alle Dateien der Seite liegen im Cache', used.every((f) => files.includes(f)), used.filter((f) => !files.includes(f)));

  check('Kein Skript im HTML', !/<script(?![^>]*\bsrc=)/.test(html) && !/\son\w+="/.test(html));
  const meta = /Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1], head = /Content-Security-Policy: (.+)/.exec(read('_headers'))?.[1];
  check('CSP in index.html und _headers gleich', !!meta && head === meta + "; frame-ancestors 'none'", [meta, head]);

  const src = Buffer.from(read('cloudflare/index-route.js')).toString('base64');
  const worker = (await import('data:text/javascript;base64,' + src)).default;
  const env = { ASSETS: { fetch: async (r) => new Response(new URL(r.url).pathname, { headers: { 'content-type': 'text/html' } }) } };
  const r = await worker.fetch(new Request('https://x.test/'), env);
  check('Worker liefert index.html mit denselben Headern', (await r.text()) === '/index.html' && r.headers.get('content-security-policy') === head && r.headers.get('x-content-type-options') === 'nosniff' && r.headers.get('content-type') === 'text/html');
  check('Worker ohne Collector: 404', (await worker.fetch(new Request('https://x.test/api/v1/diag', { method: 'POST' }), env)).status === 404);
  console.log(`\n${pass}/${pass + fail} bestanden.`);
  process.exit(fail ? 1 : 0);
})();
