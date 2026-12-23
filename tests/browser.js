// Browsertests für Polimetris mit Playwright.
// Start: node tests/browser.js   (braucht das Paket playwright mit Chromium)
// Startet einen eigenen Webserver auf einem freien Port und prüft Oberfläche, Sprachen,
// Pause, Spielende, Handy-Ansicht, Offline-Start und Diagnose. Exit-Code 1 bei Fehlern.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

// Einfacher Webserver für die Dateien des Repos
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

let pass = 0, fail = 0;
function check(name, cond, info) {
  if (cond) { pass++; console.log('  ok  ' + name); } else { fail++; console.log('  FEHLER  ' + name + (info !== undefined ? ' · ' + JSON.stringify(info) : '')); }
}
const $t = (p, id) => p.evaluate((i) => document.getElementById(i).textContent, id);
// Bereit, wenn die Vorprüfung ihr Ergebnis zeigt
const ready = (p) => p.waitForFunction(() => /spielbar|playable/.test(document.getElementById('verdict').textContent));
const hidden = (p, id) => p.evaluate((i) => document.getElementById(i).hidden, id);

(async () => {
  const srv = await serve();
  const URL0 = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch();
  const errs = [], ext = [];
  const watch = (p) => {
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('request', (r) => { if (!r.url().startsWith(URL0) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
  };
  try {
    console.log('Start und Sprachen');
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', acceptDownloads: true });
    const p = await c.newPage(); watch(p);
    await p.goto(URL0);
    await ready(p);
    check('Deutsch nach Browsersprache', (await p.evaluate(() => document.documentElement.lang)) === 'de');
    check('Vorprüfung meldet spielbar', /spielbar/.test(await $t(p, 'verdict')), await $t(p, 'verdict'));
    check('Service Worker aktiv', await p.evaluate(async () => !!(await navigator.serviceWorker.ready).active));
    await p.selectOption('#lang', 'en');
    check('Umschalten auf Englisch', (await p.evaluate(() => document.documentElement.lang)) === 'en');
    await p.reload(); await ready(p);
    check('Sprache bleibt nach Neuladen', (await p.evaluate(() => document.documentElement.lang)) === 'en');
    await p.selectOption('#lang', 'de');

    console.log('Pause und Spielende');
    await p.click('#pz2'); await p.waitForTimeout(200);
    check('Spiel startet', await hidden(p, 'ov'));
    await p.click('#pz2'); await p.waitForTimeout(200);
    check('Pause zeigt Überlagerung', !(await hidden(p, 'ov')));
    await p.keyboard.press('p'); await p.waitForTimeout(200);
    check('Taste P setzt fort', await hidden(p, 'ov'));
    for (let i = 0; i < 80 && (await hidden(p, 'ov')); i++) await p.keyboard.press('Space');
    await p.waitForTimeout(300);
    check('Spielende nach vielen harten Würfen', !(await hidden(p, 'ov')));
    check('Bestwert gespeichert', (await p.evaluate(() => localStorage.getItem('polimetris.best'))) !== null);

    console.log('Diagnose: Schalter, Band, Datei');
    check('Diagnose standardmäßig aus', (await hidden(p, 'diagbar')) && (await p.evaluate(() => localStorage.getItem('truegames.diag.v1'))) === null);
    await p.check('#diagc'); await p.waitForTimeout(200);
    const band = await $t(p, 'diagt');
    check('Band mit Lauf-ID', !(await hidden(p, 'diagbar')) && /^Diagnose aktiv · [0-9A-Z]{10}$/.test(band), band);
    const run = band.slice(-10);
    await p.reload(); await p.waitForFunction(() => !document.getElementById('diagbar').hidden);
    check('Lauf-ID bleibt nach Neuladen', (await $t(p, 'diagt')).endsWith(run));
    await p.evaluate(() => { setTimeout(() => { throw new Error('Testfehler https://x.de/a?token=geheim'); }, 0); });
    await p.waitForTimeout(100); errs.pop();
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#diagsave')]);
    check('Dateiname mit Lauf-ID', dl.suggestedFilename() === `truegames-diag-polimetris-${run}.json`, dl.suggestedFilename());
    const j = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    const rl = j.resourceLogs[0], recs = rl.scopeLogs[0].logRecords;
    const attr = (o) => Object.fromEntries(o.attributes.map((a) => [a.key, Object.values(a.value)[0]]));
    check('Resource service.name = polimetris', attr(rl.resource)['service.name'] === 'polimetris');
    const names = recs.map((r) => attr(r)['event.name']);
    check('Einträge game.setup und js.error vorhanden', names.includes('game.setup') && names.includes('js.error'), names);
    check('Token in der Adresse geschwärzt', !JSON.stringify(j).includes('geheim'));
    await p.click('#diagstop'); await p.waitForTimeout(200);
    check('Beenden blendet Band aus und löscht Puffer', (await hidden(p, 'diagbar')) && (await p.evaluate(() => localStorage.getItem('truegames.diag.v1'))) === null);

    console.log('Offline');
    await c.setOffline(true); await p.reload();
    await ready(p);
    check('Start ohne Netz', /spielbar/.test(await $t(p, 'verdict')));
    await c.close();

    console.log('Diagnose: ?diag=1 und TrueGames-App');
    for (const api of [1, 2]) {
      const a = await b.newContext({ locale: 'de-DE' });
      await a.addInitScript((v) => { window.__msgs = []; window.TrueGames = { apiVersion: v, postMessage: (m) => window.__msgs.push(JSON.parse(m)) }; }, api);
      const q = await a.newPage(); watch(q);
      let asked = 0; q.on('dialog', (d) => { asked++; d.accept(); });
      await q.goto(URL0 + '?diag=1');
      await q.waitForFunction(() => !document.getElementById('diagbar').hidden);
      check(`App ${api}: Rückfrage einmal, Parameter entfernt`, asked === 1 && !q.url().includes('diag='), [asked, q.url()]);
      await q.click('#diagsave'); await q.waitForTimeout(300);
      const msgs = await q.evaluate(() => window.__msgs.map((m) => ({ type: m.type, name: m.name, n: m.records?.length })));
      if (api === 1) check('App 1: Einträge als diag an die App', msgs.some((m) => m.type === 'diag' && m.n > 0), msgs);
      else check('App 2: Datei per saveFile an die App', msgs.some((m) => m.type === 'saveFile' && /^truegames-diag-polimetris-[0-9A-Z]{10}\.json$/.test(m.name)), msgs);
      check(`App ${api}: Hinweis angezeigt`, (await $t(q, 'toast')).length > 0);
      await a.close();
    }

    console.log('Handy');
    const m = await b.newContext({ ...devices['Pixel 7'], locale: 'de-DE' });
    const q = await m.newPage(); watch(q);
    await q.goto(URL0); await ready(q);
    check('Keine waagrechte Scrollleiste', (await q.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    await q.evaluate(() => document.getElementById('diagc').click());
    await q.tap('#ovb'); await q.waitForTimeout(600);
    check('Vollbild-Spielmodus', await q.evaluate(() => document.body.classList.contains('play')));
    const lay = await q.evaluate(() => [document.getElementById('diagbar').getBoundingClientRect().bottom, document.getElementById('mstat').getBoundingClientRect().top]);
    check('Band verdeckt die Spielleiste nicht', lay[0] <= lay[1], lay);
    const id = await q.evaluate(() => { const e = document.querySelector('#diagt b'); return e && e.scrollWidth <= e.clientWidth + 1 && /^[0-9A-Z]{10}$/.test(e.textContent); });
    check('Lauf-ID vollständig sichtbar', id);
    await q.tap('#pz'); await q.waitForTimeout(300);
    check('Pause auf dem Handy', !(await hidden(q, 'ov')));
    await m.close();

    console.log('Gesamt');
    check('Keine Fehler auf den Seiten', errs.length === 0, errs);
    check('Keine Anfragen an fremde Server', ext.length === 0, ext);
  } catch (e) {
    fail++; console.log('  FEHLER  Abbruch: ' + e.message);
  } finally {
    await b.close(); srv.close();
  }
  console.log(`\n${pass}/${pass + fail} bestanden.`);
  process.exit(fail ? 1 : 0);
})();
