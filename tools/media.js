#!/usr/bin/env node
// Erzeugt die App-Icons (icons/) und die Katalogbilder (store/) aus dem echten Spiel. Aufruf: node tools/media.js
// Icons und Cover zeichnet styles.js. Die Screenshots zeigen das laufende Spiel mit gespielten, festen Stellungen.
// Braucht Playwright mit Chromium, wie tests/browser.js.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), zlib = require('zlib');
const { chromium } = require('playwright');
const E = require('../engine.js'), ROOT = path.join(__dirname, '..');
// Packt ein PNG aus Chromium kleiner: je Zeile der Filter mit der kleinsten Summe, beste Kompression. Die Pixel bleiben gleich.
function pack(b) {
  const idat = [], head = []; let end;
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), c = b.subarray(i, i + 12 + n); if (t === 'IDAT') idat.push(b.subarray(i + 8, i + 8 + n)); else if (t === 'IEND') end = c; else if (t === 'IHDR') head.push(c); i += 12 + n; }
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), ch = b[25] === 6 ? 4 : 3, L = w * ch, raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(L * h), res = Buffer.alloc((L + 1) * h);
  const pred = (t, y, i) => { const a = i >= ch ? px[y * L + i - ch] : 0, u = y ? px[(y - 1) * L + i] : 0, c = y && i >= ch ? px[(y - 1) * L + i - ch] : 0; if (t < 2) return t ? a : 0; if (t === 2) return u; if (t === 3) return (a + u) >> 1; const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? u : c; };
  for (let y = 0; y < h; y++) { const t = raw[y * (L + 1)]; for (let i = 0; i < L; i++) px[y * L + i] = raw[y * (L + 1) + 1 + i] + pred(t, y, i); }
  for (let y = 0; y < h; y++) { let best = null, bs = Infinity; for (let t = 0; t < 5; t++) { const row = Buffer.alloc(L + 1); row[0] = t; let sum = 0; for (let i = 0; i < L; i++) { const v = row[i + 1] = px[y * L + i] - pred(t, y, i); sum += Math.min(v & 255, 256 - (v & 255)); } if (sum < bs) { bs = sum; best = row; } } best.copy(res, y * (L + 1)); }
  const data = zlib.deflateSync(res, { level: 9 }), c = Buffer.alloc(12 + data.length); c.writeUInt32BE(data.length, 0); c.write('IDAT', 4, 'latin1'); data.copy(c, 8); c.writeUInt32BE(zlib.crc32(c.subarray(4, 8 + data.length)), 8 + data.length);
  const r = Buffer.concat([b.subarray(0, 8), ...head, c, end]); return r.length < b.length ? r : b;
}
const out = (f, b) => { b = pack(b); fs.writeFileSync(path.join(ROOT, f), b); console.log(f, (b.length / 1024).toFixed(0), 'KB'); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Spielt eine Partie ohne Oberfläche. Die rechte Spalte bleibt frei, bis ein Stein dort mindestens min Reihen löscht.
// Ergebnis: die Stellung vor diesem Zug, frühestens nach from Steinen und mit einem Stapel von high bis max Reihen.
function play({ n, lo = n, mode = 'einseitig', seed, min, from, high, max = 99 }) {
  E.build(n, mode, lo);
  const W = E.defW(n), H = E.defH(n), R = rng(seed), F = E.field(W, H, n); let I = E.blank(W, H), bag = [], lines = 0, score = 0;
  const pull = () => { if (!bag.length) { bag = [...E.P.keys()]; for (let i = bag.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.shift(); };
  const q = [pull(), pull(), pull()];
  for (let k = 1; k < 400; k++) {
    const p = q.shift(); q.push(pull()); const s = E.spawnAt(F, p); if (!E.fits(F, s)) return null;
    const top = F.B.findIndex(r => r.some(Boolean)), pile = top < 0 ? 0 : H - top; let best = null, bv = -Infinity;
    for (const l of E.search(F, s).locks) {
      const c = E.cellsOf(l), G = { ...F, B: F.B.map(r => r.slice()) }, m = E.place(G, l); if (m < 0) continue;
      const v = E.rate(F, l) + (m >= min ? 100 : -4 * c.filter(z => z[0] === W - 1).length - 3 * m); if (v > bv) { bv = v; best = { l, m }; }
    }
    if (!best) return null;
    if (best.m >= min && k >= from && pile >= high && pile <= max) {
      let c = { ...best.l, y: 0 }, free = true; for (let y = 0; y <= best.l.y; y++) free = free && E.fits(F, { ...c, y });
      if (free) return { B: F.B, I, q, bag, cur: c, pieces: k, lines, level: 1 + Math.floor(lines / 10), score, low: Math.max(...E.cellsOf(c).map(z => z[1])), hold: E.P.findIndex(x => x.key !== E.P[p].key) };
    }
    for (const [x, y] of E.cellsOf(best.l)) { F.B[y][x] = p + 1; I[y][x] = k; }
    const keep = F.B.map((r, y) => y).filter(y => !F.B[y].every(Boolean)), m = H - keep.length;
    F.B = [...E.blank(W, m), ...keep.map(y => F.B[y])]; I = [...E.blank(W, m), ...keep.map(y => I[y])];
    lines += m; score += 2 * (best.l.y) + 100 * m * m * (1 + Math.floor((lines - m) / 10));
  }
  return null;
}
function position(o) { for (let seed = 1; seed < 400; seed++) { const g = play({ ...o, seed }); if (g) return g; } throw new Error('Keine Stellung gefunden'); }

/* ---------- Icons und Cover: läuft im Browser ---------- */
const PIECES = [[0, [[1, 0], [2, 0], [3, 0], [2, 1]]], [2, [[0, 2], [0, 3], [1, 3], [2, 3]]], [6, [[1, 2], [2, 2], [3, 2], [3, 3]]]];
function drawIcon({ size, cell, round, pieces }) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), S = PolyStyles.STYLES.glas;
  if (round) { g.beginPath(); g.roundRect(0, 0, size, size, size * round); g.clip(); }
  const q = g.createLinearGradient(0, 0, 0, size); q.addColorStop(0, '#101c42'); q.addColorStop(.55, '#33346f'); q.addColorStop(1, '#a9627a'); g.fillStyle = q; g.fillRect(0, 0, size, size);
  const m = g.createRadialGradient(size * .74, size * .24, 1, size * .74, size * .24, size * .6); m.addColorStop(0, '#fff0c088'); m.addColorStop(1, '#fff0c000'); g.fillStyle = m; g.fillRect(0, 0, size, size);
  const s = cell * size, o = (size - 4 * s) / 2; g.translate(o, o);
  for (const [k, cells] of pieces) { g.save(); g.shadowColor = '#050a2099'; g.shadowBlur = s * .25; g.shadowOffsetY = s * .1; g.fillStyle = S.color(k).b; g.fill(PolyStyles.shape(cells, s, s * .04, s * .16)); g.restore(); S.piece(g, cells, k, s); }
  return c.toDataURL('image/png');
}
async function drawCover({ pos, cells }) {
  await Promise.all(['700 100px "Chakra Petch"', '600 40px Inter'].map(f => document.fonts.load(f)));
  const W = 1920, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), S = PolyStyles.STYLES.glas;
  g.save(); g.scale(2, 2); S.world(g, W / 2, H / 2); g.restore();
  const v = g.createLinearGradient(0, 0, W, 0); v.addColorStop(0, '#0b1230d0'); v.addColorStop(.6, '#0b123030'); v.addColorStop(1, '#0b123080'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  // Fenster mit gespielter Stellung: die untersten 14 Reihen
  const s = 70, rows = 14, bw = pos.B[0].length, y0 = pos.B.length - rows, X = 1090, Y = 50;
  g.fillStyle = '#aeb9cf'; g.beginPath(); g.roundRect(X - 12, Y - 12, bw * s + 24, rows * s + 24, 14); g.fill();
  g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, bw * s, rows * s); g.clip(); S.well(g, bw, rows, s, .5);
  const by = new Map(); pos.I.forEach((r, y) => r.forEach((id, x) => { if (id) { if (!by.has(id)) by.set(id, { k: pos.B[y][x] - 1, c: [] }); by.get(id).c.push([x, y - y0]); } }));
  for (const p of by.values()) S.piece(g, p.c, p.k, s);
  const fall = cells.map(([x, y]) => [x, y + 1]); S.piece(g, fall, pos.cur.p, s); g.restore();
  // Scherben links vom Fenster
  let z = 5; const R = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  for (let i = 0; i < 26; i++) { const t = S.shards(R)[0], k = 95 * (.35 + R() * .75), a = R() * 6.3, x = 120 + R() * 860, y = 800 + R() * 230; g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = .9; g.fillStyle = S.color(i).b; g.beginPath(); t.forEach(([u, w], j) => g[j ? 'lineTo' : 'moveTo']((u - .5) * k, (w - .5) * k)); g.closePath(); g.fill(); g.strokeStyle = S.edge; g.lineWidth = 3; g.stroke(); g.restore(); }
  g.fillStyle = '#fff'; g.font = '700 190px "Chakra Petch"'; g.shadowColor = '#050a20'; g.shadowBlur = 30; g.fillText('Poli', 120, 370); g.fillText('metris', 120, 560);
  g.fillStyle = '#ffd98a'; g.font = '600 46px Inter'; g.fillText('Polyomino Puzzle · 4 – 8 · 4+5', 128, 665);
  return c.toDataURL('image/png');
}

(async () => {
  const TYPE = { html: 'text/html', js: 'text/javascript', json: 'application/json', woff2: 'font/woff2', png: 'image/png' };
  const srv = http.createServer((q, r) => { const p = q.url.split('?')[0]; try { const d = fs.readFileSync(path.join(ROOT, p === '/' ? 'index.html' : path.normalize(p))); r.setHeader('content-type', TYPE[p === '/' ? 'html' : p.split('.').pop()] || 'text/plain'); r.end(d); } catch (e) { r.statusCode = 404; r.end(); } });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const URL0 = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch(), png = d => Buffer.from(d.split(',')[1], 'base64');
  try {
    const page = await b.newPage(); await page.goto(URL0); await page.waitForFunction(() => window.PolyStyles);
    for (const [f, size, cell, round] of [['icon-512', 512, .195, .22], ['icon-192', 192, .195, .22], ['favicon-48', 48, .215, .2], ['apple-touch-icon', 180, .185, 0], ['icon-maskable-512', 512, .14, 0], ['icon-maskable-192', 192, .14, 0]])
      out(`icons/${f}.png`, png(await page.evaluate(drawIcon, { size, cell, round, pieces: PIECES })));
    const pos = position({ n: 4, min: 4, from: 14, high: 6, max: 10 });
    E.build(4, 'einseitig'); out('store/cover.png', png(await page.evaluate(drawCover, { pos, cells: E.cellsOf(pos.cur) })));
    await page.close();

    // Ein Bild: Einstellungen und Stellung in den Speicher legen, Spiel laden, act ausführen, aufnehmen
    const shot = async (file, { lang, style, n = 4, lo = n, mode = 'einseitig', pos, hint = true, act }) => {
      const k = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: lang, serviceWorkers: 'block' });
      await k.addInitScript(() => { Element.prototype.requestFullscreen = undefined; });
      const g = await k.newPage(), ready = () => g.waitForFunction(() => /spielbar|playable/.test(document.getElementById('verdict').textContent));
      await g.goto(URL0); await ready();
      await g.evaluate(c => { localStorage['polimetris.settings'] = JSON.stringify(c); }, { cfg: { n, lo, mode, W: E.defW(n), H: E.defH(n), auto: true, narrow: false }, opt: { hint, fair: true, snd: true, style } });
      await g.reload(); await ready(); await g.waitForTimeout(200);
      if (pos) {
        await g.tap('#hplay'); await g.waitForTimeout(100); await g.tap('#pz'); await g.waitForTimeout(100);
        await g.evaluate(p => { const x = JSON.parse(localStorage['polimetris.game']); localStorage['polimetris.game'] = JSON.stringify(Object.assign(x, p, { clr: null, combo: -1, canHold: true })); }, pos);
        await g.clock.install(); await g.reload(); await ready(); await g.clock.runFor(300); await g.tap('#hplay'); await g.clock.runFor(120);
      }
      await act?.(g); out('store/' + file, await g.screenshot()); await k.close();
    };
    // Sofort-Fall auslösen und die Uhr bis in die Bruchphase vorstellen
    const smash = ms => async g => { await g.clock.pauseAt(Date.now() + 5000); await g.evaluate(() => { document.querySelector('#pad [data-m=drop]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })); dispatchEvent(new Event('blur')); }); await g.clock.runFor(ms); };
    await shot('screenshot-1-de.png', { lang: 'de-DE', style: 'glas', pos: position({ n: 4, min: 4, from: 40, high: 9 }), act: smash(380) });
    await shot('screenshot-2-en.png', { lang: 'en-GB', style: 'holz', n: 5, mode: 'frei', pos: position({ n: 5, mode: 'frei', min: 2, from: 25, high: 9 }) });
    await shot('screenshot-3-de.png', { lang: 'de-DE', style: 'glas', n: 5, lo: 4 });
    await shot('screenshot-4-en.png', { lang: 'en-GB', style: 'klassisch', pos: position({ n: 4, min: 3, from: 55, high: 8 }) });
    await shot('screenshot-5-de.png', { lang: 'de-DE', style: 'glas', n: 5, act: async g => { await g.goto(URL0 + '#labor'); await g.waitForTimeout(400); await g.evaluate(() => document.getElementById('cath').scrollIntoView()); await g.waitForTimeout(200); } });
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
