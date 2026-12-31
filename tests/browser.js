// Browsertests für Polimetris mit Playwright.
// Start: node tests/browser.js   (braucht das Paket playwright mit Chromium)
// Startet einen eigenen Webserver auf einem freien Port und prüft Oberfläche, Sprachen,
// Startseite, Pause, Spielende, gesicherte Partie, Steuerung, Handy-Ansicht, Offline-Start und Diagnose. Exit-Code 1 bei Fehlern.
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
    if (srv.hang) return; // hängendes Netz: nie antworten
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    if (srv.next && p === '/sw.js') { res.end(fs.readFileSync(f, 'utf8').replace(/polimetris-[\d.]+/, 'polimetris-99.0.0')); return; }
    // Halb verteilte Veröffentlichung: Diese Datei kommt noch srv.stale.n-mal in alter Fassung. Ein weiterer Abruf setzt n auf unter 0.
    if (srv.stale && p === srv.stale.p && srv.stale.n-- > 0) { res.end(fs.readFileSync(f, 'utf8') + '\n// alte Fassung'); return; }
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

// Ohne Angabe laufen alle Teile. Mit Namen nur diese, zum Beispiel: node tests/browser.js basis handy
const PARTS = ['basis', 'partie', 'handy', 'steuerung', 'start', 'betrieb', 'design', 'ziele', 'sicherung', 'fenster'], want = process.argv.slice(2);
if (want.some((x) => !PARTS.includes(x))) { console.error('Teile: ' + PARTS.join(', ')); process.exit(2); }
const part = (x) => !want.length || want.includes(x);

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
    // „Testfehler“ löst der Diagnose-Test absichtlich aus
    p.on('pageerror', (e) => { if (!e.message.startsWith('Testfehler')) errs.push(e.message); });
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('request', (r) => { if (!r.url().startsWith(URL0) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
  };
  try {
    if (part('basis')) {
    console.log('Start und Sprachen');
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', acceptDownloads: true });
    const p = await c.newPage(); watch(p);
    await p.goto(URL0);
    await ready(p);
    check('Deutsch nach Browsersprache', (await p.evaluate(() => document.documentElement.lang)) === 'de');
    check('Vorprüfung meldet spielbar', /spielbar/.test(await $t(p, 'verdict')), await $t(p, 'verdict'));
    check('Service Worker aktiv', await p.evaluate(async () => !!(await navigator.serviceWorker.ready).active));
    await p.click('#opts summary');
    await p.selectOption('#lang', 'en');
    check('Umschalten auf Englisch', (await p.evaluate(() => document.documentElement.lang)) === 'en');
    await p.reload(); await ready(p);
    check('Sprache bleibt nach Neuladen', (await p.evaluate(() => document.documentElement.lang)) === 'en');
    await p.click('#opts summary');
    await p.selectOption('#lang', 'de');

    console.log('Pause und Spielende');
    await p.click('#hplay'); await p.waitForTimeout(200);
    check('Spiel startet', await hidden(p, 'ov'));
    await p.click('#pz2'); await p.waitForTimeout(200);
    check('Pause zeigt Überlagerung', !(await hidden(p, 'ov')));
    await p.keyboard.press('p'); await p.waitForTimeout(200);
    check('Taste P setzt fort', await hidden(p, 'ov'));
    for (let i = 0; i < 80 && (await hidden(p, 'ov')); i++) await p.keyboard.press('Space');
    await p.waitForTimeout(1000);
    check('Spielende nach vielen harten Würfen', !(await hidden(p, 'ov')));
    check('Bestwert gespeichert', (await p.evaluate(() => localStorage.getItem('polimetris.best'))) !== null);

    console.log('Diagnose: Schalter, Band, Datei');
    check('Diagnose standardmäßig aus', (await hidden(p, 'diagbar')) && (await p.evaluate(() => localStorage.getItem('truegames.diag.v1'))) === null);
    await p.click('#ovb2'); await p.waitForTimeout(100);
    check('Vom Spielende zurück zur Startseite', await p.locator('#hplay').isVisible() && !(await p.locator('#boardcase').isVisible()));
    await p.check('#diagc'); await p.waitForTimeout(200);
    const band = await $t(p, 'diagt');
    check('Band mit Lauf-ID', !(await hidden(p, 'diagbar')) && /^Diagnose aktiv · [0-9A-Z]{10}$/.test(band), band);
    const run = band.slice(-10);
    await p.reload(); await p.waitForFunction(() => !document.getElementById('diagbar').hidden);
    check('Lauf-ID bleibt nach Neuladen', (await $t(p, 'diagt')).endsWith(run));
    await p.evaluate(() => { setTimeout(() => { throw new Error('Testfehler https://x.de/a?token=geheim'); }, 0); });
    await p.waitForTimeout(100);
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
    }

    if (part('partie')) {
      console.log('Partie sichern');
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
      await g.click('#hplay'); await g.keyboard.press('c');
      for (let i = 0; i < 4; i++) await g.keyboard.press('Space');
      await g.keyboard.press('ArrowLeft'); await g.keyboard.press('p');
      const s1 = await game();
      check('Pause sichert die Partie', s1 && s1.pieces === 4 && s1.score > 0 && s1.hold !== null, s1);
      await load();
      check('Nach Neuladen „Weiterspielen“ und „Neues Spiel“', (await $t(g, 'hplay')) === 'Weiterspielen' && !(await hidden(g, 'hnew')));
      await g.click('#hplay'); await g.keyboard.press('p');
      const s2 = await game();
      check('Weiterspielen stellt alles wieder her', board(s1) === board(s2), [board(s1), board(s2)]);
      await g.keyboard.press('p'); await g.keyboard.press('Space');
      await load();
      check('Neuladen ohne Pause behält die Partie', (await $t(g, 'ovt')) === 'Partie gesichert' && (await game()).pieces === 5);
      await g.click('#sizes [data-n="5"]'); await ready(g); await g.waitForFunction(() => document.getElementById('ovt').textContent === 'Bereit');
      await g.click('#sizes [data-n="4"]'); await g.waitForFunction(() => document.getElementById('ovt').textContent === 'Partie gesichert');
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
      await put(s4); await load(); await g.click('#hplay');
      // Drücken und lesen im selben Schritt, damit die Phase sicher noch läuft
      const mid = await g.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); return JSON.parse(localStorage.getItem('polimetris.game')); });
      await load();
      check('Abräum-Phase wird gesichert', mid.clr && mid.clr.rows.length === 1 && mid.lines === s3.lines + 1, mid.clr);
      await g.click('#hplay'); await g.waitForTimeout(700); await g.keyboard.press('p');
      const s5 = await game();
      check('Abräum-Phase läuft nach dem Laden zu Ende', !s5.clr && s5.cur && s5.lines === mid.lines && !s5.B.some((r) => r.every(Boolean)));

      for (const [name, bad] of [['kaputter Text', '{"v":1,'], ['fremder Steinsatz', { ...s3, sig: '7:0' }], ['Stein im Feldboden', { ...s3, cur: { ...s3.cur, y: 19 } }], ['fehlende Felder', { v: 1, n: 4, mode: 'einseitig', W: 10, H: 20, sig: s3.sig }]]) {
        await put(bad); await load();
        check(`Ungültige Partie (${name}): „Bereit“`, (await $t(g, 'ovt')) === 'Bereit');
      }
      await put(s3); await load(); await g.click('#hnew');
      check('„Neues Spiel“ beginnt von vorn', (await hidden(g, 'ov')) && (await game()).pieces === 0);
      for (let i = 0; i < 80 && (await hidden(g, 'ov')); i++) { await g.keyboard.press('Space'); if (i % 10 === 9) await g.waitForTimeout(500); }
      check('Spielende löscht die gesicherte Partie', (await $t(g, 'ovt')) === 'Spiel vorbei' && (await game()) === null);
      check('Alter Bestwert bleibt erhalten', (await g.evaluate(() => JSON.parse(localStorage.getItem('polimetris.best'))['4-einseitig-10x20'])) >= 777);
      await k.close();
    }

    if (part('handy')) {
    console.log('Handy');
    const m = await b.newContext({ ...devices['Pixel 7'], locale: 'de-DE' });
    const q = await m.newPage(); watch(q);
    await q.goto(URL0); await ready(q);
    check('Keine waagrechte Scrollleiste', (await q.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
    await q.evaluate(() => document.getElementById('diagc').click());
    await q.tap('#hplay'); await q.waitForTimeout(600);
    check('Vollbild-Spielmodus', await q.evaluate(() => document.body.classList.contains('play')));
    const lay = await q.evaluate(() => [document.getElementById('diagbar').getBoundingClientRect().bottom, document.getElementById('mstat').getBoundingClientRect().top]);
    check('Band verdeckt die Spielleiste nicht', lay[0] <= lay[1], lay);
    const id = await q.evaluate(() => { const e = document.querySelector('#diagt b'); return e && e.scrollWidth <= e.clientWidth + 1 && /^[0-9A-Z]{10}$/.test(e.textContent); });
    check('Lauf-ID vollständig sichtbar', id);
    await q.tap('#pz'); await q.waitForTimeout(300);
    check('Pause auf dem Handy', !(await hidden(q, 'ov')));
    await q.reload(); await ready(q); await q.waitForFunction(() => !document.getElementById('ovb').hidden);
    check('Handy: „Weiterspielen“ nach Neuladen', (await $t(q, 'hplay')) === 'Weiterspielen');
    await q.tap('#hplay'); await q.waitForTimeout(300);
    check('Handy: Tippen setzt die Partie im Vollbild fort', (await hidden(q, 'ov')) && await q.evaluate(() => document.body.classList.contains('play')));
    await m.close();
    }

    if (part('steuerung')) {
      console.log('Steuerung');
      const k = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
      const g = await k.newPage(); watch(g);
      // Ohne echtes Vollbild, sonst lässt sich die Fenstergröße nicht ändern
      await k.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
      const cdp = await k.newCDPSession(g);
      const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
      const at = async (sel, id) => { const r = await g.locator(sel).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id }; };
      const start = async (mode) => {
        await g.goto(URL0); await ready(g);
        await g.evaluate((m) => { localStorage.setItem('polimetris.settings', JSON.stringify({ cfg: { n: 4, mode: m, W: 10, H: 20, auto: true }, opt: { hint: false, fair: true, snd: false } })); }, mode);
        await g.goto('about:blank'); await g.goto(URL0); await g.evaluate(() => localStorage.removeItem('polimetris.game'));
        await g.goto(URL0); await ready(g); await g.waitForFunction(() => document.getElementById('ovt').textContent === 'Bereit');
        await g.tap('#hplay'); await g.waitForTimeout(150);
      };
      // Stand lesen: kurz pausieren, die Pause sichert die Partie
      const peek = async () => { await g.evaluate(() => document.getElementById('pz').click()); const x = await g.evaluate(() => JSON.parse(localStorage.getItem('polimetris.game'))); await g.evaluate(() => document.getElementById('ovb').click()); return x; };
      const key = (key, type = 'keydown', repeat = false) => g.evaluate(([a, t, r]) => document.body.dispatchEvent(new KeyboardEvent(t, { key: a, bubbles: true, cancelable: true, repeat: r })), [key, type, repeat]);
      const painted = (id) => g.evaluate((i) => { const c = document.getElementById(i), r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return r.width > 0 && r.top >= 0 && r.right <= innerWidth && d.some(Boolean); }, id);

      await start('einseitig');
      check('Spiegeltaste fehlt im Steinsatz „einseitig“', !(await g.locator('#pad [data-m=f]').isVisible()));
      check('Vorschau sichtbar, Halten leer', (await painted('nx3')) && !(await painted('hold1')));
      let p0 = await peek();
      const R = await at('#pad [data-m=r]', 1), L = await at('#pad [data-m=l]', 1);
      await touch('touchStart', [R]); await g.waitForTimeout(90); await touch('touchEnd', []);
      let p1 = await peek();
      check('Kurzer Druck bewegt genau 1 Spalte', p1.cur.x === p0.cur.x + 1, [p0.cur, p1.cur]);
      await touch('touchStart', [L]); await g.waitForTimeout(700); await touch('touchEnd', []);
      p1 = await peek();
      check('Langer Druck erreicht den Rand', p1.cur.x === 0, p1.cur);
      p0 = await peek();
      const D = await at('#pad [data-m=d]', 1), C = await at('#pad [data-m=cw]', 2);
      await touch('touchStart', [D]); await g.waitForTimeout(60);
      await touch('touchStart', [D, C]);
      const a0 = await $t(g, 'msc'); await g.waitForTimeout(350); const a1 = await $t(g, 'msc');
      await touch('touchEnd', []);
      check('Zweiter Finger bricht den schnellen Fall nicht ab', +a1 >= +a0 + 3, [a0, a1]);
      await g.tap('#pad [data-m=hold]'); await g.waitForTimeout(100);
      check('Gehaltener Stein ist sichtbar', await painted('hold1'));

      await start('einseitig');
      for (let i = 0; i < 10; i++) { await key('ArrowDown'); await key('ArrowDown', 'keyup'); }
      for (let i = 0; i < 5; i++) { const x = i % 2 ? 'ArrowLeft' : 'ArrowRight'; await key(x); await key(x, 'keyup'); }
      p1 = await peek();
      check('Züge in der Luft verbrauchen keine Landeverzögerung', p1.pieces === 0 && p1.cur.y >= 10 && p1.resets === 0, [p1.cur, p1.resets]);
      p0 = await peek();
      await key(' '); for (let i = 0; i < 4; i++) await key(' ', 'keydown', true); await key(' ', 'keyup');
      p1 = await peek();
      check('Gehaltene Leertaste setzt nur einen Stein', p1.pieces === p0.pieces + 1, [p0.pieces, p1.pieces]);
      // Am Boden hin und her: Nach 15 Zügen landet der Stein trotzdem.
      for (let i = 0; i < 25; i++) { await key('ArrowDown'); await key('ArrowDown', 'keyup'); if ((await peek()).pieces > p1.pieces) break; if (i > 18) break; }
      const n0 = (await peek()).pieces; let landed = false;
      for (let i = 0; i < 60 && !landed; i++) { const x = i % 2 ? 'ArrowLeft' : 'ArrowRight'; await key(x); await key(x, 'keyup'); await g.waitForTimeout(60); landed = +(await g.evaluate(() => JSON.parse(localStorage.getItem('polimetris.game')).pieces)) > n0; }
      check('Stein landet trotz ständiger Züge am Boden', landed);

      await start('frei');
      check('Spiegeltaste im Steinsatz „frei“ sichtbar, mindestens 44 px', await g.evaluate(() => { const r = document.querySelector('#pad [data-m=f]').getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }));
      await g.tap('#pad [data-m=f]'); p1 = await peek();
      check('Spiegeltaste spiegelt', p1.cur.o >= 4, p1.cur);
      for (const [w, h] of [[390, 844], [360, 640], [844, 390]]) {
        await g.setViewportSize({ width: w, height: h }); await g.waitForTimeout(250); await g.tap('#pad [data-m=hold]'); await g.waitForTimeout(80);
        const lap = await g.evaluate(() => { const f = document.getElementById('cv').getBoundingClientRect(); return ['trH', 'trN'].some((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.right > f.left + 1 && r.left < f.right - 1 && r.bottom > f.top + 1 && r.top < f.bottom - 1; }); });
        check(`${w}×${h}: Halten und Vorschau sichtbar, verdecken das Feld nicht`, (await painted('hold1')) && (await painted('nx3')) && !lap);
        if (process.env.SHOTS) await g.screenshot({ path: `${process.env.SHOTS}/${w}.png` });
      }
      // Direkt nach einem schnellen Wisch: Chromium darf den Tipp auf Pause nicht als Stopp des Schwungs verschlucken
      await g.setViewportSize({ width: 390, height: 844 }); await start('einseitig'); let lost = 0;
      for (let i = 0; i < 3; i++) {
        const c = await at('#cv', 0), z = await at('#pz', 0);
        await touch('touchStart', [c]); for (let q = 1; q <= 4; q++) await touch('touchMove', [{ ...c, x: c.x + 25 * q }]); await touch('touchEnd', []);
        await touch('touchStart', [z]); await touch('touchEnd', []); await g.waitForTimeout(300);
        if (await hidden(g, 'ov')) lost++; else await g.evaluate(() => document.getElementById('ovb').click());
        await g.waitForTimeout(100);
      }
      check('Pause reagiert direkt nach schnellem Wischen', lost === 0, lost);
      await k.close();
    }

    if (part('start')) {
      console.log('Startseite');
      const k = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
      await k.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
      const g = await k.newPage(); watch(g);
      const shot = async (n) => { if (process.env.SHOTS) await g.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); };
      const bereit = () => g.waitForFunction(() => document.getElementById('ovt').textContent === 'Bereit');
      const vis = (i) => g.locator(i).isVisible();
      await g.goto(URL0); await bereit();
      check('360×640: Titel, Größe, Bestwert und Spielen ohne Scrollen', await g.evaluate(() => ['h1', '#sizes', '#hbest', '#hplay'].every((i) => { const r = document.querySelector(i).getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight; })));
      check('Startseite ohne Mathematik und ohne Feld', !(await vis('#cat')) && !(await vis('#pre')) && !(await vis('#boardcase')));
      await shot('home');
      await g.tap('#nav a[href="#labor"]'); await g.waitForTimeout(200);
      check('Labor zeigt Prüfung und Katalog', (await vis('#cat')) && (await vis('#pre')) && !(await vis('#start')) && await g.evaluate(() => { const c = document.getElementById('catcv'); return c.width > 100 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); }));
      await shot('labor');
      await g.goBack(); await g.waitForTimeout(150);
      check('Zurück-Geste führt zur Startseite', await vis('#start'));
      await g.goto(URL0 + '#erfolge'); await g.reload(); await bereit();
      check('Adresse #erfolge öffnet die Erfolge', (await vis('#achl')) && !(await vis('#start')));
      await g.tap('.back'); await g.waitForTimeout(150);
      for (const n of [4, 5, 6, 7, 8]) {
        await g.tap(`#sizes [data-n="${n}"]`); await g.waitForTimeout(60); await bereit();
        for (const [id, w] of [['#fn', n + 1], ['#fw', Math.max(10, 2 * n + 2)]]) {
          await g.tap(id); await g.waitForTimeout(60);
          await g.waitForFunction((x) => document.getElementById('ovt').textContent === 'Bereit' && document.getElementById('hs').textContent.includes(` ${x} ×`), w).catch(() => {});
          check(`Größe ${n}: Feld mit Breite ${w} spielbar`, (await $t(g, 'hs')).includes(` ${w} ×`), await $t(g, 'hs'));
        }
      }
      // Mischung 4+5: beide Größen im Satz, eigene Partie, eigener Bestwert, bleibt nach Neuladen
      await g.tap('#sizes [data-n="4+5"]'); await g.waitForTimeout(60); await bereit();
      check('Mischung 4+5: 25 Steine, Feld 12 × 24', /25 .*12 × 24/.test(await $t(g, 'hs')), await $t(g, 'hs'));
      await g.tap('#hplay'); await g.waitForTimeout(80);
      for (let i = 0; i < 4; i++) { await g.tap('#pad [data-m=drop]'); await g.waitForTimeout(40); }
      await shot('spielmix'); await g.tap('#pz'); await g.tap('#ovb2'); await g.waitForTimeout(100);
      const mix = await g.evaluate(() => { const x = JSON.parse(localStorage['polimetris.game']); const c = {}; x.I.flat().forEach((v) => v && (c[v] = (c[v] || 0) + 1)); return { n: x.n, lo: x.lo, all: new Set([...x.bag, ...x.q, x.cur.p]).size, per: Object.values(c) }; });
      check('Mischung 4+5: Partie gesichert, Steine aus 4 oder 5 Zellen', mix.n === 5 && mix.lo === 4 && mix.all >= 20 && mix.per.length === 4 && mix.per.every((v) => v === 4 || v === 5), mix);
      await g.reload(); await ready(g); await g.waitForTimeout(150);
      check('Mischung 4+5: Partie nach Neuladen da', (await $t(g, 'hplay')) === 'Weiterspielen' && (await g.getAttribute('#sizes [data-n="4+5"]', 'aria-pressed')) === 'true', await $t(g, 'hplay'));
      await g.tap('#sizes [data-n="5"]'); await g.waitForTimeout(60); await bereit();
      check('Größe 5 übernimmt die gemischte Partie nicht', (await $t(g, 'hs')).includes('18 '), await $t(g, 'hs'));
      await g.tap('#sizes [data-n="8"]'); await g.waitForTimeout(60); await bereit();
      await g.tap('#fn'); await g.waitForTimeout(60); await bereit(); await shot('home8');
      await g.reload(); await bereit();
      check('Schmales Feld bleibt nach Neuladen', (await g.getAttribute('#fn', 'aria-pressed')) === 'true');
      await g.tap('#hplay'); await g.waitForTimeout(200); await shot('spiel8');
      await g.goBack(); await g.waitForTimeout(200);
      check('Zurück-Geste im Spiel: Die Partie pausiert', !(await vis('#start')) && (await $t(g, 'ovt')) === 'Pause' && !(await hidden(g, 'ov')));
      await g.goBack(); await g.waitForTimeout(200);
      check('Zurück-Geste in der Pause: Startseite mit „Weiterspielen“', (await vis('#start')) && (await $t(g, 'hplay')) === 'Weiterspielen');
      await k.close();
    }

    if (part('start')) {
      // Im Menü darf kein Eintrag im Verlauf übrig sein. Sonst führt „Zurück“ ins Labor oder bewirkt nichts,
      // und die TrueGames-App zeigt ihre Frage „Weiterspielen oder beenden“ nicht.
      const wrong = [], lab = '#nav a[href="#labor"]';
      const flow = async (name, hash, steps) => {
        const k = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
        await k.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
        const g = await k.newPage(), cdp = await k.newCDPSession(g); watch(g);
        const free = async () => { await ready(g); await g.waitForFunction(() => !document.getElementById('hplay').disabled); await g.waitForTimeout(100); };
        const do1 = { labor: () => g.tap(lab), erfolge: () => g.tap('#nav a[href="#erfolge"]'), menü: () => g.tap('.back'), zurück: () => g.goBack(), spielen: () => g.tap('#hplay'), pause: () => g.tap('#pz'), ende: () => g.tap('#ovb2'), weiter: () => g.tap('#ovb'), neu: async () => { await g.reload(); await free(); } };
        await g.goto(URL0 + hash); await free();
        for (const x of steps) { await do1[x](); await g.waitForTimeout(120); }
        const h = await cdp.send('Page.getNavigationHistory'), home = await g.evaluate(() => document.body.dataset.view === 'home' && !location.hash);
        // Eintrag 0 ist die leere Seite des Tests, Eintrag 1 die Startseite
        if (h.currentIndex !== 1 || !home) wrong.push([name, h.currentIndex, home]);
        await k.close();
      };
      await Promise.all([
        flow('Labor und zurück', '', ['labor', 'menü']), flow('Labor, Menü, Partie, Menü', '', ['labor', 'menü', 'spielen', 'pause', 'ende']),
        flow('Labor mit Zurück-Geste', '', ['labor', 'zurück']), flow('mehrmals', '', ['labor', 'menü', 'erfolge', 'menü', 'labor', 'menü']),
        flow('Partie, 2-mal zurück', '', ['spielen', 'zurück', 'zurück']), flow('Partie, zurück, weiter, 2-mal zurück', '', ['labor', 'menü', 'spielen', 'zurück', 'weiter', 'zurück', 'zurück']), flow('Partie, zurück, Menü', '', ['spielen', 'zurück', 'ende']),
        flow('Partie neu geladen', '', ['spielen', 'neu']), flow('Labor neu geladen', '', ['labor', 'neu', 'menü']),
        flow('Kurzbefehl #labor', '#labor', ['menü']), flow('Kurzbefehl #labor, Zurück-Geste', '#labor', ['zurück']), flow('Kurzbefehl #labor neu geladen', '#labor', ['neu', 'menü']),
      ]);
      check('Im Menü bleibt kein Eintrag im Verlauf übrig', !wrong.length, wrong);
    }

    if (part('betrieb')) {
      console.log('Betrieb');
      const k = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
      const g = await k.newPage(); watch(g);
      await g.goto(URL0); await ready(g);
      await g.evaluate(() => navigator.serviceWorker.ready); await g.waitForFunction(() => navigator.serviceWorker.controller);
      check('Erster Start: kein Hinweis auf neue Version', await hidden(g, 'upd'));
      check('CSP blockiert eingeschleustes Skript', await g.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.boese=1'; document.body.append(s); return !window.boese; }));
      errs.splice(0, errs.length, ...errs.filter((e) => !/Content Security Policy/.test(e)));

      srv.hang = true; const t0 = Date.now();
      await g.reload({ waitUntil: 'commit' }); await ready(g);
      check('Start bei hängendem Netz unter 3 s', Date.now() - t0 < 3000, Date.now() - t0);
      srv.hang = false; srv.closeAllConnections();

      // Fehler beim Zeichnen: Das Spiel läuft danach weiter.
      await g.goto(URL0); await ready(g); await g.waitForFunction(() => !document.getElementById('hplay').disabled);
      await g.click('#hplay');
      const moves = await g.evaluate(async () => {
        const P = CanvasRenderingContext2D.prototype, old = P.drawImage, wait = (ms) => new Promise((o) => setTimeout(o, ms)); let n = 0;
        P.drawImage = () => { throw new Error('Test'); }; await wait(150);
        P.drawImage = function (...a) { n++; return old.apply(this, a); }; await wait(200); P.drawImage = old; return n;
      });
      check('Schleife übersteht Fehler beim Zeichnen', moves > 0 && await hidden(g, 'ov'), moves);
      await g.keyboard.press('Space'); await g.keyboard.press('p'); await g.click('#ovb2');

      // Neue sw.js, aber game.js kommt noch alt: Die neue Version darf sich nicht installieren.
      const update = () => g.evaluate(() => navigator.serviceWorker.getRegistration().then(async (r) => {
        await r.update().catch(() => {}); const w = r.installing;
        if (w) await new Promise((ok) => { const f = () => { if (w.state !== 'installing') ok(); }; w.addEventListener('statechange', f); f(); });
        return !!r.waiting;
      }));
      srv.next = true; srv.stale = { p: '/game.js', n: 99 };
      const mixed = await update(), kept = await g.evaluate(() => caches.keys());
      check('Halb verteilte Version installiert sich nicht, die alte bleibt', !mixed && await hidden(g, 'upd') && kept.length === 1 && !kept[0].includes('99.0.0'), [mixed, kept]);
      // Beim nächsten Versuch kommt nur die erste Antwort alt: Der Service Worker lädt die Datei noch einmal.
      srv.stale = { p: '/game.js', n: 1 }; await update();
      await g.waitForFunction(() => !document.getElementById('upd').hidden, null, { timeout: 8000 });
      check('Neue Version meldet sich auf der Startseite', await g.locator('#updb').isVisible());
      await Promise.all([g.waitForEvent('load'), g.click('#updb')]); await ready(g);
      const keys = await g.evaluate(() => caches.keys());
      check('Der neue Cache enthält die richtige Fassung', srv.stale.n < 0 && await g.evaluate(async () => !(await (await caches.match('game.js')).text()).includes('// alte Fassung')), srv.stale);
      check('Aktualisieren lädt neu, nur der neue Cache bleibt', keys.length === 1 && keys[0] === 'polimetris-99.0.0', keys);
      await g.waitForFunction(() => !document.getElementById('hplay').disabled);
      check('Partie übersteht die Aktualisierung', (await $t(g, 'hplay')) === 'Weiterspielen');
      srv.next = false; srv.stale = null;
      await k.close();
    }

    if (part('design')) {
      console.log('Design');
      const k = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
      await k.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
      const g = await k.newPage(); watch(g);
      const shot = async (n) => { if (process.env.SHOTS) await g.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); };
      const free = () => g.waitForFunction(() => !document.getElementById('hplay').disabled);
      const pic = () => g.evaluate(() => document.getElementById('cv').toDataURL());
      const style = () => g.evaluate(() => document.body.dataset.style);
      // Alter Stand ohne Design und ohne Steinnummern je Zelle (I)
      await g.goto(URL0); await ready(g); await free();
      await g.tap('#hplay'); for (let i = 0; i < 6; i++) { await g.tap('#pad [data-m=drop]'); await g.waitForTimeout(40); }
      await g.tap('#pz'); await g.goto('about:blank'); await g.goto(URL0); await ready(g); await free();
      await g.evaluate(() => { const s = JSON.parse(localStorage['polimetris.settings']), x = JSON.parse(localStorage['polimetris.game']); delete s.opt.style; delete x.I; x.level = 6; x.lines = 50; localStorage['polimetris.settings'] = JSON.stringify(s); localStorage['polimetris.game'] = JSON.stringify(x); });
      await g.reload(); await ready(g); await free();
      check('Standard ist Glas, alte Partie lädt', (await style()) === 'glas' && (await $t(g, 'hplay')) === 'Weiterspielen');
      await shot('home-glas'); await g.tap('#opts summary');
      const seen = [];
      for (const id of ['glas', 'holz', 'klassisch']) {
        await g.tap(`#styles [data-s=${id}]`); await g.tap('#hplay'); await g.waitForTimeout(120);
        await g.tap('#pz'); await g.waitForTimeout(60); seen.push(await pic());
        await g.evaluate(() => { document.getElementById('ov').style.visibility = 'hidden'; }); await shot('spiel-' + id); await g.evaluate(() => { document.getElementById('ov').style.visibility = ''; });
        await g.tap('#ovb2'); await g.waitForTimeout(80);
        check(`${id}: gewählt und in der laufenden Partie sichtbar`, (await style()) === id && (await g.getAttribute(`#styles [data-s=${id}]`, 'aria-pressed')) === 'true');
      }
      check('Alle Designs sehen verschieden aus', new Set(seen).size === 3);
      await shot('home-klassisch');
      await g.reload(); await ready(g); await free();
      check('Design bleibt nach Neuladen', (await style()) === 'klassisch');
      // Abräumen je Material: Bilder in der Riss- und in der Bruchphase vergleichen
      for (const id of ['glas', 'holz']) {
        await g.evaluate((s) => {
          const c = JSON.parse(localStorage['polimetris.settings']); c.opt.style = s; c.opt.hint = false;
          localStorage['polimetris.settings'] = JSON.stringify(c);
        }, id);
        // Unterste Reihe bis auf die Zellen des fallenden Steins füllen, dann den Stein fallen lassen
        await g.evaluate(() => {
          const x = JSON.parse(localStorage['polimetris.game']), E = window.PolyEngine, F = { W: 10, H: 20, top: -6, B: E.blank(10, 20) };
          x.B = E.blank(10, 20); x.I = E.blank(10, 20); x.clr = null; let c = E.spawnAt(F, x.q[0]); x.cur = { ...c };
          while (E.fits(F, { ...c, y: c.y + 1 })) c = { ...c, y: c.y + 1 };
          const own = new Set(E.cellsOf(c).map(String));
          for (let i = 0; i < 10; i++) if (!own.has(i + ',19')) { x.B[19][i] = 1 + (i >> 1); x.I[19][i] = 900 + (i >> 1); }
          localStorage['polimetris.game'] = JSON.stringify(x);
        });
        await g.reload(); await ready(g); await free(); await g.tap('#hplay'); await g.waitForTimeout(80);
        const imgs = await g.evaluate(async () => {
          const cv = document.getElementById('cv'), out = [], wait = (ms) => new Promise((o) => setTimeout(o, ms));
          document.querySelector('#pad [data-m=drop]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })); dispatchEvent(new Event('blur'));
          for (const ms of [90, 120, 130]) { await wait(ms); out.push(cv.toDataURL()); } return out;
        });
        if (process.env.SHOTS) imgs.forEach((d, i) => fs.writeFileSync(`${process.env.SHOTS}/bruch-${id}-${i}.png`, Buffer.from(d.split(',')[1], 'base64')));
        await g.waitForTimeout(500); await g.tap('#pz'); await g.waitForTimeout(60);
        const x = await g.evaluate(() => JSON.parse(localStorage['polimetris.game']));
        check(`${id}: Reihen zerbrechen und verschwinden`, new Set(imgs).size === 3 && !x.clr && x.cur && !x.B.some((r) => r.every(Boolean)) && x.lines > 0, [x.lines, x.clr]);
        await g.tap('#ovb2'); await g.waitForTimeout(80);
      }
      // Zeichenzeit im schwersten Fall: Größe 8, volles Feld
      await g.tap('#sizes [data-n="8"]'); await g.waitForTimeout(100); await free(); await g.tap('#opts summary');
      for (const id of ['holz', 'glas']) {
        await g.tap(`#styles [data-s=${id}]`); await g.tap('#hplay'); for (let i = 0; i < 5; i++) { await g.tap('#pad [data-m=drop]'); await g.waitForTimeout(30); }
        const ms = await g.evaluate(() => new Promise((ok) => { let n = 0, t0; const f = (t) => { if (!n++) t0 = t; if (n > 40) ok((t - t0) / 40); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
        check(`${id}, Größe 8: höchstens 25 ms je Bild`, ms <= 25, ms); await shot('gross-' + id);
        await g.tap('#pz'); await g.tap('#ovb2'); await g.waitForTimeout(80);
      }
      await k.close();
    }

    if (part('ziele')) {
      console.log('Ziele, Tagespartie, Hinweis');
      const k = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
      await k.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
      const g = await k.newPage(); watch(g);
      const shot = async (n) => { if (process.env.SHOTS) await g.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); };
      const free = () => g.waitForFunction(() => !document.getElementById('hplay').disabled);
      const get = (x) => g.evaluate((i) => JSON.parse(localStorage.getItem('polimetris.' + i)), x);
      // Stand setzen, ohne dass die offene Seite ihn beim Verlassen überschreibt
      const open = async (o = {}) => { await g.goto(URL0 + 'manifest.json'); await g.evaluate((v) => { for (const [i, x] of Object.entries(v)) x === null ? localStorage.removeItem('polimetris.' + i) : localStorage.setItem('polimetris.' + i, typeof x === 'string' ? x : JSON.stringify(x)); }, o); await g.goto(URL0); await ready(g); await g.waitForTimeout(150); };
      const cfg = (c, o = {}) => ({ cfg: { n: 4, lo: 4, mode: 'einseitig', W: 10, H: 20, auto: true, ...c }, opt: { fair: true, snd: false, ...o } });
      const drop = async (n, end) => { for (let i = 0; i < n; i++) { if (end && !(await hidden(g, 'ov'))) break; await g.evaluate(() => { const e = document.querySelector('#pad [data-m=drop]'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })); }); await g.waitForTimeout(12); } };
      const over = () => g.waitForFunction(() => document.getElementById('ov').classList.contains('end') && !document.getElementById('ov').hidden);

      await open(); await shot('neu-home');
      check('Neue Person: Hinweis an, 0 Sterne, nächster Stern genannt', (await g.isChecked('#hint')) && /★/.test(await $t(g, 'sizes')) === false && /1 Reihe/.test(await $t(g, 'goal')), await $t(g, 'goal'));
      const pic = () => g.evaluate(() => document.getElementById('demo').toDataURL()); const d1 = await pic(); await g.waitForTimeout(400);
      check('Startseite lebt: Steine fallen im Kopf', d1 !== await pic());
      check('Keine waagrechte Scrollleiste auf der Startseite', await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await g.tap('#hplay'); await g.waitForTimeout(80); await drop(4);
      await g.tap('#pz'); await g.waitForTimeout(80); const own = await get('game');
      await g.tap('#ovb3'); await g.waitForTimeout(60);
      check('Hinweis lässt sich in der Pause ausschalten und bleibt so', !(await g.isChecked('#hint')) && (await get('settings')).opt.hintBy === true && (await $t(g, 'ovb3')) === 'Hinweis an');
      await g.tap('#ovb2'); await g.waitForTimeout(100);

      // Unspielbares Feld: gesicherte Partie und Zähler bleiben
      const spiele = (await get('progress')).st.games;
      await g.evaluate(() => { const w = document.getElementById('w'); w.value = 1; w.dispatchEvent(new Event('change')); });
      await g.waitForFunction(() => document.getElementById('ovt').textContent === 'Nicht spielbar'); await g.waitForTimeout(1000);
      check('Unspielbares Feld löscht die Partie nicht', JSON.stringify(await get('game')) === JSON.stringify(own) && (await get('progress')).st.games === spiele && await g.isDisabled('#hplay'), (await get('progress')).st);
      await g.evaluate(() => document.getElementById('auto').click()); await free();
      check('Danach ist die Partie wieder da', (await $t(g, 'hplay')) === 'Weiterspielen');

      // Tagespartie
      await g.tap('#dayP'); await g.waitForFunction(() => document.body.dataset.view === 'game'); await g.waitForTimeout(120); await shot('tag');
      await drop(2); await g.tap('#pz'); await g.waitForTimeout(60); const t1 = await get('daily');
      check('Tagespartie hat einen eigenen Platz, die eigene Partie bleibt', t1.day && t1.pieces === 2 && JSON.stringify(await get('game')) === JSON.stringify(own));
      check('Anzeige zählt die übrigen Steine', (await $t(g, 'mlv')) === '48' && (await $t(g, 'mlvL')) === 'Übrig');
      await g.tap('#ovb2'); await g.waitForTimeout(150); await free();
      check('Zurück auf der Startseite: eigene Größe, beide Partien offen', (await $t(g, 'hplay')) === 'Weiterspielen' && (await $t(g, 'dayP')) === 'Weiterspielen' && (await get('settings')).cfg.n === 4 && (await g.getAttribute('#sizes [data-n="4"]', 'aria-pressed')) === 'true');
      await g.goto('about:blank'); await g.goto(URL0); await ready(g); await free(); await g.tap('#dayP'); await g.waitForFunction(() => document.body.dataset.view === 'game'); await g.waitForTimeout(80); await g.tap('#pz'); await g.waitForTimeout(60);
      const t2 = await get('daily'); check('Tagespartie übersteht das Neuladen', JSON.stringify([t1.bag, t1.q, t1.cur, t1.rs, t1.B]) === JSON.stringify([t2.bag, t2.q, t2.cur, t2.rs, t2.B]));
      const seq = async () => { await open({ daily: null }); await g.tap('#dayP'); await g.waitForFunction(() => document.body.dataset.view === 'game'); await g.waitForTimeout(80); await g.tap('#pz'); await g.waitForTimeout(60); const x = await get('daily'); return JSON.stringify([x.cur.p, x.q, x.bag]); };
      check('Gleiche Steinfolge bei jedem Versuch', (await seq()) === (await seq()));
      // Kurz vor dem letzten Stein, gestern schon gespielt
      const iso = (d) => g.evaluate((n) => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }, d);
      const near = { ...(await get('daily')), pieces: 48 }, p6 = { ...(await get('progress')), day: { last: await iso(-1), streak: 6, max: 6, best: 9 } };
      await open({ daily: near, progress: p6 }); await g.tap('#dayP'); await g.waitForFunction(() => document.body.dataset.view === 'game'); await g.waitForTimeout(80);
      await drop(4); await over(); await g.waitForTimeout(100); await shot('tag-ende');
      const pg = await get('progress');
      check('Nach 50 Steinen: „Tagespartie geschafft“, Serie 7, Erfolge', (await $t(g, 'ovt')) === 'Tagespartie geschafft' && pg.day.streak === 7 && pg.day.last === await iso(0) && !!pg.ach.daily && !!pg.ach.streak_7 && (await get('daily')) === null, [await $t(g, 'ovt'), pg.day]);
      check('Tagespartie ändert den Bestwert des Felds nicht', !(await get('best')) && pg.day.best > 0, await get('best'));
      await g.tap('#ovb2'); await free(); await g.waitForTimeout(100);
      check('Startseite zeigt Ergebnis und Serie', /Heute: .*7/.test(await $t(g, 'dayB')) && (await $t(g, 'dayP')) === 'Noch einmal', await $t(g, 'dayB'));
      await open({ progress: { ...pg, day: { ...pg.day, last: await iso(-3) } } });
      check('Nach einem Tag Lücke gilt die Serie nicht mehr', !/Serie/.test(await $t(g, 'dayB')), await $t(g, 'dayB'));

      // Hinweis ohne eigene Wahl: an in den ersten 3 Partien, danach aus
      await open({ game: null, settings: cfg({}, { hint: true }), progress: { st: { games: 2 } } });
      const h2 = await g.isChecked('#hint'); await open({ progress: { st: { games: 3 } } }); const h3 = await g.isChecked('#hint');
      await g.tap('#hplay'); await g.waitForTimeout(100);
      check('Hinweis: an bis zur 3. Partie, dann aus mit Meldung', h2 && !h3 && /Hinweis/.test(await $t(g, 'toast')), [h2, h3, await $t(g, 'toast')]);
      await g.tap('#pz'); await g.waitForTimeout(60); check('Ohne Hinweis gestartet: zählt als ohne Hinweis', (await get('game')).hintUsed === false);
      await open({ game: null, settings: cfg({}, { hint: false }), progress: { st: { games: 0 } } });
      check('Früher ausgeschalteter Hinweis bleibt aus', !(await g.isChecked('#hint')));

      // Sterne: 3 Reihen gespielt, die nächste gibt den 2. Stern
      await g.tap('#hplay'); await g.waitForTimeout(60); await g.tap('#pz'); await g.waitForTimeout(60); const x0 = await get('game');
      const x1 = await g.evaluate((x) => { const E = window.PolyEngine, F = { W: 10, H: 20, top: -6, B: E.blank(10, 20) }; let c = x.cur; while (E.fits(F, { ...c, y: c.y + 1 })) c = { ...c, y: c.y + 1 }; const o = new Set(E.cellsOf(c).map(String)); for (let i = 0; i < 10; i++) if (!o.has(i + ',19')) { x.B[19][i] = 1; x.I[19][i] = 900 + i; } x.lines = 3; return x; }, x0);
      await open({ game: x1, progress: { st: {}, goal: { 4: 3 } } }); await g.tap('#hplay'); await g.waitForTimeout(80); await drop(1); await g.waitForTimeout(1500);
      check('4 Reihen in einer Partie geben den 2. Stern', (await get('progress')).goal['4'] === 4 && await g.evaluate(() => document.querySelector('#sizes [data-n="4"] i').textContent) === '★★☆', await $t(g, 'toast'));
      // Alle Reihen aus derselben Geste: Der Wisch gilt nur für den Stein, bei dem er begann
      const cdp = await k.newCDPSession(g), touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 195, y, id: 1 }] : [] });
      const n0 = (await get('game')).pieces; await touch('touchStart', 300); await drop(1); await touch('touchMove', 380); await touch('touchMove', 460); await touch('touchEnd'); await g.waitForTimeout(80);
      check('Wisch trifft nicht den nächsten Stein', (await get('game')).pieces === n0 + 1, [(await get('game')).pieces, n0]);
      // Wischen oder ziehen: Weg als [ms, px]. Die Zeitstempel sind fest, damit die Last des Rechners nicht zählt.
      const swipe = async (way) => {
        const n = (await get('game')).pieces, T = Date.now() / 1000;
        const at = (type, ms, y) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: T + ms / 1000, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y: 250 + y, id: 1 }] });
        await at('touchStart', 0, 0); let [t0, y0] = [0, 0];
        for (const [t1, y1] of way) { for (let t = t0 + 16; t <= t1; t += 16) await at('touchMove', t, y0 + (y1 - y0) * (t - t0) / (t1 - t0)); await at('touchMove', t1, y1); [t0, y0] = [t1, y1]; }
        await at('touchEnd', t0 + 4); await g.waitForTimeout(60); const drop = (await get('game')).pieces > n;
        // Der nächste Versuch beginnt mit einem frischen Stein oben
        if (!drop) await dropOne(); return drop;
      };
      const dropOne = () => drop(1);
      const fresh = async () => { await open({ game: null, settings: cfg({}, { hint: false }) }); await free(); await g.tap('#hplay'); await g.waitForTimeout(80); await drop(1); };
      const ways = { 'zügig, 130 px in 200 ms': [[[200, 130]], true], 'kurz und schnell, 52 px in 60 ms': [[[60, 52]], true], 'Finger ruht 400 ms, dann Wisch': [[[400, 0], [490, 100]], true], 'erst ziehen, dann Wisch': [[[400, 80], [490, 180]], true],
        'langsam ziehen, 150 px in 500 ms': [[[500, 150]], false], 'schnell ziehen, dann halten': [[[200, 100], [600, 104]], false], 'kurz ziehen, 40 px in 150 ms': [[[150, 40]], false] };
      await fresh();
      const wrong = []; for (const [name, [way, want]] of Object.entries(ways)) if ((await swipe(way)) !== want) wrong.push(name);
      check('Wisch nach unten lässt fallen, Ziehen nicht', !wrong.length, wrong);
      const n1 = (await get('game')).pieces;
      await g.focus('#pad [data-m=drop]'); await g.keyboard.press('Enter'); await g.waitForTimeout(80);
      check('Spielknopf reagiert auf Enter', (await get('game')).pieces === n1 + 1);

      // Ergebnis und Vorschlag für das schmale Feld
      await open({ game: null, settings: cfg({ n: 8, lo: 8, W: 18, H: 36 }, { hint: false }) }); await free(); await g.tap('#hplay'); await g.waitForTimeout(80); await drop(60, true); await over(); await g.waitForTimeout(80); await shot('ende8');
      check('Ergebnis: Punkte aus Steinen, Ansage, Vorschlag schmales Feld', (await g.evaluate(() => { const c = document.getElementById('ovn'); return !c.hidden && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); })) && /Spiel vorbei.*Punkte/.test(await $t(g, 'say')) && !(await hidden(g, 'ovb3')));
      await g.tap('#ovb3'); await g.waitForFunction(() => document.getElementById('ov').hidden); await g.tap('#pz'); await g.waitForTimeout(60);
      check('Vorschlag startet die Partie im schmalen Feld', (await get('game')).W === 9 && (await get('settings')).cfg.narrow === true);

      // Beschädigte Daten und eigenes Feld
      await open({ game: null, best: 'null', progress: '"kaputt"', settings: cfg({ W: 11, H: 21, auto: false }) }); await free();
      const t0 = await get('check'); await open(); await free();
      check('Beschädigter Fortschritt: Spiel startet, eigenes Feld ist gemerkt', !!t0 && t0.k.includes('11,21') && (await $t(g, 'hplay')) === 'Spielen');
      // Zweiter Tab
      const g2 = await k.newPage(); watch(g2); await g2.goto(URL0); await ready(g2);
      await g2.evaluate(() => localStorage.setItem('polimetris.progress', JSON.stringify({ st: { lines: 77 } }))); await g.waitForTimeout(100);
      await g.tap('#hplay'); await g.waitForTimeout(60); await drop(1); await g.waitForTimeout(60);
      check('Fortschritt aus einem zweiten Tab bleibt erhalten', (await get('progress')).st.lines === 77, (await get('progress')).st);
      await k.close();
      const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', reducedMotion: 'reduce' }), r = await c2.newPage(); watch(r); await r.goto(URL0); await ready(r); await r.waitForTimeout(300);
      const s1 = await r.evaluate(() => document.getElementById('demo').toDataURL()); await r.waitForTimeout(400);
      check('„Bewegung reduzieren“: Startseite steht still', s1 === await r.evaluate(() => document.getElementById('demo').toDataURL()) && s1.length > 2000);
      await c2.close();
    }

    if (part('sicherung')) {
      console.log('Spielstand als Datei');
      const k = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', acceptDownloads: true }), g = await k.newPage(); watch(g);
      const get = (x) => g.evaluate((i) => JSON.parse(localStorage.getItem('polimetris.' + i)), x);
      const all = () => g.evaluate(() => JSON.stringify(['progress', 'best', 'settings', 'lang', 'game', 'daily'].map((i) => localStorage.getItem('polimetris.' + i))));
      const free = async () => { await ready(g); await g.waitForFunction(() => !document.getElementById('hplay').disabled); };
      const asked = []; let yes = true; g.on('dialog', (d) => { asked.push(d.message()); yes ? d.accept() : d.dismiss(); });
      const load = async (text) => { const [c] = await Promise.all([g.waitForEvent('filechooser'), g.click('#saveIn')]); await c.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) }); };
      await g.goto(URL0); await free(); await g.selectOption('#mode', 'frei', { force: true }).catch(() => {});
      await g.evaluate(() => { localStorage['polimetris.progress'] = JSON.stringify({ st: { games: 9, lines: 123, pieces: 400, best: 5000, multi: 4 }, ach: { quad: '2026-12-01T10:00:00.000Z' }, goal: { 4: 12 } }); localStorage['polimetris.best'] = JSON.stringify({ x: 5000 }); });
      await g.reload(); await free(); await g.click('#hplay'); await g.waitForTimeout(80); await g.keyboard.press('Space'); await g.waitForTimeout(80); await g.keyboard.press('p'); await g.click('#ovb2'); await g.waitForTimeout(100);
      await g.click('#opts summary'); const [d] = await Promise.all([g.waitForEvent('download'), g.click('#saveOut')]);
      const text = fs.readFileSync(await d.path(), 'utf8'), file = JSON.parse(text), was = await all();
      if (process.env.SHOTS) { await g.locator('#saveOut').scrollIntoViewIfNeeded(); await g.screenshot({ path: `${process.env.SHOTS}/sicherung.png` }); }
      check('Sichern: Datei mit Fortschritt, Bestwerten, Einstellungen und Partie', /^polimetris-spielstand-\d{4}-\d\d-\d\d\.json$/.test(d.suggestedFilename()) && file.data.progress.st.lines === 123 && file.data.best.x === 5000 && file.data.game.pieces === 1 && !text.includes('truegames'), d.suggestedFilename());
      // Fremde und neuere Dateien, Abbruch der Rückfrage
      for (const bad of ['kein json', '[]', '{"app":"anders","v":1,"data":{}}', '{"app":"polimetris","v":1}']) { await load(bad); await g.waitForTimeout(100); }
      await load(JSON.stringify({ ...file, v: 2 })); await g.waitForTimeout(100); const none = asked.length; yes = false; await load(text); await g.waitForTimeout(150);
      check('Falsche Datei oder „Abbrechen“ ändert nichts', none === 0 && asked.length === 1 && (await all()) === was, asked);
      // Neues Gerät
      yes = true; await g.evaluate(() => localStorage.clear()); await g.goto('about:blank'); await g.goto(URL0); await free(); await g.click('#opts summary');
      await Promise.all([g.waitForEvent('load'), load(text)]); await free(); await g.waitForTimeout(150);
      const pg = await get('progress');
      check('Laden auf einem neuen Gerät stellt alles wieder her', pg.st.lines === 123 && !!pg.ach.quad && pg.goal['4'] === 12 && (await get('best')).x === 5000 && (await $t(g, 'hplay')) === 'Weiterspielen' && /geladen/.test(await $t(g, 'toast')), [pg, await $t(g, 'toast')]);
      check('Fortschritt für TrueGames ist neu geschrieben', await g.evaluate(() => JSON.parse(localStorage['truegames.progress']).xp) === 123);
      // Falsche Typen in einer sonst gültigen Datei
      await g.click('#opts summary'); await Promise.all([g.waitForEvent('load'), load(JSON.stringify({ app: 'polimetris', v: 1, date: 'x', data: { progress: { ach: { quad: 5, boese: 'x' }, st: 'x' }, best: [1], settings: { cfg: { n: 'x', W: {} }, opt: { style: 'constructor' } }, lang: 'constructor', game: { v: 1 }, daily: 'x' } }))]); await free();
      check('Unsinnige Werte in der Datei: Spiel startet mit Standardwerten', (await $t(g, 'hplay')) === 'Spielen' && await g.evaluate(() => { const a = JSON.parse(localStorage['truegames.progress']); return a.xp === 0 && a.achievements.every((x) => x.unlockedAt === null); }));
      // TrueGames-App: Die Datei geht über window.TrueGames
      await g.evaluate(() => { window.TrueGames = { apiVersion: 2, postMessage(m) { const x = JSON.parse(m); window.sent = x; setTimeout(() => this.onmessage({ data: JSON.stringify({ type: 'saveFileResult', id: x.id, ok: true }) }), 20); } }; });
      await g.waitForTimeout(1900); await g.evaluate(() => { document.getElementById('opts').open = true; }); await g.click('#saveOut'); await g.waitForTimeout(150);
      check('In der App geht die Datei an die App', await g.evaluate(() => window.sent?.type === 'saveFile' && window.sent.mime === 'application/json' && JSON.parse(window.sent.data).app === 'polimetris') && /gesichert/.test(await $t(g, 'toast')), await $t(g, 'toast'));
      await k.close();
    }

    if (part('fenster')) {
      console.log('Zwei Fenster');
      const k = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' }), a = await k.newPage(), c = await k.newPage(); watch(a); watch(c);
      const free = async (p) => { await ready(p); await p.waitForFunction(() => !document.getElementById('hplay').disabled); }, raw = () => c.evaluate(() => localStorage['polimetris.game'] ?? null), put = (x) => c.evaluate((v) => { v === null ? localStorage.removeItem('polimetris.game') : localStorage['polimetris.game'] = v; }, x), toast = () => a.evaluate(() => document.getElementById('toast').textContent), pieces = async () => JSON.parse(await raw())?.pieces;
      // Playwright hält jedes Fenster für vorn. Darum stellen wir Vorder- und Hintergrund selbst.
      const front = (p, on) => p.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: !v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); if (v) dispatchEvent(new Event('focus')); }, on);
      const drop = async (p, n) => { for (let i = 0; i < n; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(60); } };
      const swap = async (act) => { await Promise.all([a.waitForEvent('load'), act()]); await free(a); await a.waitForTimeout(150); };
      await c.goto(URL0 + 'sw.js');       await a.goto(URL0); await free(a); await a.click('#hplay'); await a.waitForTimeout(80); await drop(a, 1); await front(a, false); const early = await raw();
      await c.goto(URL0); await free(c); await c.click('#hplay'); await c.waitForTimeout(80); await drop(c, 3); await front(c, false); const far = await raw();
      check('Vorbereitung: B spielt die Partie von A weiter', JSON.parse(early).pieces === 1 && JSON.parse(far).pieces === 4, [early, far].map((x) => JSON.parse(x)?.pieces));
      await a.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('pagehide')); }); check('A im Hintergrund: Der neuere Stand bleibt', (await raw()) === far);
      await swap(() => front(a, true)); check('A übernimmt ihn und sagt es', (await raw()) === far && /anderes Fenster hat weitergespielt/.test(await toast()) && /Weiter/.test(await $t(a, 'hplay')), [await toast(), await $t(a, 'hplay')]);
      const on = async () => { if (await a.isVisible('#ovb')) await a.click('#ovb'); else await a.click('#hplay'); await a.waitForTimeout(80); };
      await on(); await drop(a, 1); await a.keyboard.press('p'); check('A spielt von dort weiter und speichert', (await pieces()) === 5, await pieces());
      // Beide sichtbar: Ein Zug auf dem alten Feld gilt nicht. „Weiter“ auch nicht.
      await on(); await put(far); await swap(() => a.keyboard.press('Space')); check('Zug auf dem alten Feld überschreibt nichts', (await raw()) === far);
      await put(early); await swap(on); check('„Weiter“ nimmt den Stand des anderen Fensters', (await raw()) === early);
      // Gelöscht: Die laufende Partie bleibt im Fenster
      await on(); await put(null); await drop(a, 1); await a.keyboard.press('p'); check('Partie gelöscht: A spielt weiter und speichert wieder', (await pieces()) === 2, await pieces());
      // Partie endet in A, während B eine andere Partie gesichert hat
      await on(); await a.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); }); await put(far); for (let i = 0; i < 60 && !(await a.evaluate(() => document.getElementById('ov').classList.contains('end'))); i++) await drop(a, 1);
      check('Partie zu Ende: Der Stand des anderen Fensters bleibt', (await raw()) === far && await a.evaluate(() => document.getElementById('ov').classList.contains('end')));
      await a.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); }); await swap(() => a.click('#ovb')); check('„Nochmal“ ersetzt ihn auch nicht', (await raw()) === far);
      await k.close();
    }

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
