// Browsertests für Polimetris mit Playwright.
// Start: node tests/browser.js   (braucht das Paket playwright mit Chromium)
// Startet einen eigenen Webserver auf einem freien Port und prüft Oberfläche, Sprachen,
// Pause, Spielende, gesicherte Partie, Handy-Ansicht, Offline-Start und Diagnose. Exit-Code 1 bei Fehlern.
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

    console.log('Partie sichern');
    {
      const k = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE' });
      const g = await k.newPage(); watch(g);
      const load = async () => { await g.goto(URL0); await ready(g); await g.waitForFunction(() => !document.getElementById('ovb').hidden); };
      const game = () => g.evaluate(() => JSON.parse(localStorage.getItem('polimetris.game')));
      const put = (v) => g.evaluate((x) => localStorage.setItem('polimetris.game', typeof x === 'string' ? x : JSON.stringify(x)), v);
      // Beim Verlassen der Seite sichert das Spiel nur eine laufende Partie. Darum gilt put() erst nach einer Pause.
      const board = (x) => JSON.stringify([x.B, x.cur, x.q, x.bag, x.hold, x.canHold, x.score, x.lines, x.level, x.pieces, x.combo]);
      await k.addInitScript(() => { if (!localStorage.getItem('polimetris.settings')) { localStorage.setItem('polimetris.settings', JSON.stringify({ cfg: { n: 4, mode: 'einseitig', W: 10, H: 20, auto: true }, opt: { hint: true, fair: true, snd: true } })); localStorage.setItem('polimetris.best', '{"4-einseitig-10x20":777}'); } });
      await load();
      check('Alter Stand ohne Partie startet mit „Bereit“', (await $t(g, 'ovt')) === 'Bereit' && (await game()) === null);
      await g.click('#ovb'); await g.keyboard.press('c');
      for (let i = 0; i < 4; i++) await g.keyboard.press('Space');
      await g.keyboard.press('ArrowLeft'); await g.keyboard.press('p');
      const s1 = await game();
      check('Pause sichert die Partie', s1 && s1.pieces === 4 && s1.score > 0 && s1.hold !== null, s1);
      await load();
      check('Nach Neuladen „Weiterspielen“ und „Neues Spiel“', (await $t(g, 'ovb')) === 'Weiterspielen' && (await $t(g, 'ovb2')) === 'Neues Spiel' && !(await hidden(g, 'ovb2')));
      await g.click('#ovb'); await g.keyboard.press('p');
      const s2 = await game();
      check('Weiterspielen stellt alles wieder her', board(s1) === board(s2), [board(s1), board(s2)]);
      await g.keyboard.press('p'); await g.keyboard.press('Space');
      await load();
      check('Neuladen ohne Pause behält die Partie', (await $t(g, 'ovt')) === 'Partie gesichert' && (await game()).pieces === 5);
      await g.locator('#n').fill('5'); await ready(g); await g.waitForFunction(() => document.getElementById('ovt').textContent === 'Bereit');
      await g.locator('#n').fill('4'); await g.waitForFunction(() => document.getElementById('ovt').textContent === 'Partie gesichert');
      check('Andere Größe ansehen verwirft die Partie nicht', (await game()).pieces === 5);

      // Abräum-Phase: unterste Reihe bis auf die Zellen des fallenden Steins füllen.
      const s3 = await game();
      const s4 = await g.evaluate((x) => {
        const E = window.PolyEngine, F = { W: x.W, H: x.H, top: -6, B: E.blank(x.W, x.H) };
        let c = x.cur; while (E.fits(F, { ...c, y: c.y + 1 })) c = { ...c, y: c.y + 1 };
        const own = new Set(E.cellsOf(c).map(String));
        F.B[x.H - 1] = F.B[x.H - 1].map((_, i) => (own.has(i + ',' + (x.H - 1)) ? 0 : 1));
        return { ...x, B: F.B };
      }, s3);
      await put(s4); await load(); await g.click('#ovb');
      // Drücken und lesen im selben Schritt, damit die Phase sicher noch läuft
      const mid = await g.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); return JSON.parse(localStorage.getItem('polimetris.game')); });
      await load();
      check('Abräum-Phase wird gesichert', mid.clr && mid.clr.rows.length === 1 && mid.lines === s3.lines + 1, mid.clr);
      await g.click('#ovb'); await g.waitForTimeout(700); await g.keyboard.press('p');
      const s5 = await game();
      check('Abräum-Phase läuft nach dem Laden zu Ende', !s5.clr && s5.cur && s5.lines === mid.lines && !s5.B.some((r) => r.every(Boolean)));

      for (const [name, bad] of [['kaputter Text', '{"v":1,'], ['fremder Steinsatz', { ...s3, sig: '7:0' }], ['Stein im Feldboden', { ...s3, cur: { ...s3.cur, y: 19 } }], ['fehlende Felder', { v: 1, n: 4, mode: 'einseitig', W: 10, H: 20, sig: s3.sig }]]) {
        await put(bad); await load();
        check(`Ungültige Partie (${name}): „Bereit“`, (await $t(g, 'ovt')) === 'Bereit');
      }
      await put(s3); await load(); await g.click('#ovb2');
      check('„Neues Spiel“ beginnt von vorn', (await hidden(g, 'ov')) && (await game()).pieces === 0);
      for (let i = 0; i < 80 && (await hidden(g, 'ov')); i++) { await g.keyboard.press('Space'); if (i % 10 === 9) await g.waitForTimeout(500); }
      check('Spielende löscht die gesicherte Partie', (await $t(g, 'ovt')) === 'Spiel vorbei' && (await game()) === null);
      check('Alter Bestwert bleibt erhalten', (await g.evaluate(() => JSON.parse(localStorage.getItem('polimetris.best'))['4-einseitig-10x20'])) >= 777);
      await k.close();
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
    await q.reload(); await ready(q); await q.waitForFunction(() => !document.getElementById('ovb').hidden);
    check('Handy: „Weiterspielen“ nach Neuladen', (await $t(q, 'ovb')) === 'Weiterspielen');
    await q.tap('#ovb'); await q.waitForTimeout(300);
    check('Handy: Tippen setzt die Partie im Vollbild fort', (await hidden(q, 'ov')) && await q.evaluate(() => document.body.classList.contains('play')));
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
