#!/usr/bin/env node
/* Testsuite von Polimetris: prüft engine.js gegen die Sätze aus BEWEIS.md.
   Aufruf: node tests/run.js     (schreibt tests/ERGEBNIS.md, Exit-Code 1 bei jedem Fehler)
   Option: --quick (weniger simulierte Steine) */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');

const QUICK = process.argv.includes('--quick');
const results = [];
let failed = 0;
function check(group, name, ok, detail = '') {
  results.push({ group, name, ok: !!ok, detail });
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} [${group}] ${name}${detail ? ' – ' + detail : ''}`);
}
// Zufallszahlen mit festem Startwert, damit jeder Lauf gleich ist.
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 1. Anzahlen gegen OEIS ---------- */
// A000105 (free), A000988 (one-sided), A001168 (fixed), n = 1..10
const OEIS = {
  free: [1, 1, 2, 5, 12, 35, 108, 369, 1285, 4655],
  one: [1, 1, 2, 7, 18, 60, 196, 704, 2500, 9189],
  fixed: [1, 2, 6, 19, 63, 216, 760, 2725, 9910, 36446],
};
const NMAX = 10;
for (let n = 1; n <= NMAX; n++) {
  const { stat } = E.build(n, 'einseitig');
  const ok = stat.free === OEIS.free[n - 1] && stat.one === OEIS.one[n - 1] && stat.fixed === OEIS.fixed[n - 1];
  check('Satz 3: Anzahlen', `n = ${n}`, ok, `frei ${stat.free}, einseitig ${stat.one}, fest ${stat.fixed}`);
  const freeSet = E.build(n, 'frei').P.length;
  check('Satz 3: Anzahlen', `n = ${n}: Spielsatz frei hat ${freeSet} Steine`, freeSet === OEIS.free[n - 1]);
}

/* ---------- 2. Unabhängige Zählung (Redelmeier) ---------- */
// Der Algorithmus von Redelmeier zählt feste Polyominos ohne Hashing. Zellen (x, y) mit y > 0 oder y = 0 und x >= 0.
function redelmeier(nmax, collect) {
  const counts = Array(nmax + 1).fill(0), shapes = [];
  const key = (x, y) => (y + nmax) * 4 * nmax + (x + 2 * nmax);
  const valid = (x, y) => y > 0 || (y === 0 && x >= 0);
  const used = new Set(), poly = [];
  function rec(untried) {
    while (untried.length) {
      const c = untried.pop();
      poly.push(c);
      const n = poly.length; counts[n]++;
      if (collect && n === collect) shapes.push(poly.slice());
      if (n < nmax) {
        const add = [];
        for (const [dx, dy] of E.D4) {
          const x = c[0] + dx, y = c[1] + dy, k = key(x, y);
          if (!valid(x, y) || used.has(k)) continue;
          // nur Zellen, die Nachbarn der neuen Zelle und keiner früheren Zelle des Polyominos sind
          if (poly.slice(0, -1).some(([px, py]) => Math.abs(px - x) + Math.abs(py - y) === 1)) continue;
          used.add(k); add.push([x, y]);
        }
        rec(untried.concat(add));
        for (const [x, y] of add) used.delete(key(x, y));
      }
      poly.pop();
    }
  }
  used.add(key(0, 0));
  rec([[0, 0]]);
  return { counts, shapes };
}
{
  const t0 = Date.now(), R = redelmeier(NMAX, 8);
  for (let n = 1; n <= NMAX; n++) check('Unabhängige Zählung', `Redelmeier n = ${n}: ${R.counts[n]} feste Formen`, R.counts[n] === OEIS.fixed[n - 1]);
  // Gleiche Klassen: Jedes 8-Omino nach Redelmeier hat einen erzeugten Schlüssel und umgekehrt.
  const genKeys = new Set(E.gen(8).map(c => E.canon(c, true)[0]));
  const redKeys = new Set(R.shapes.map(c => E.canon(E.norm(c), true)[0]));
  const same = genKeys.size === redKeys.size && [...genKeys].every(k => redKeys.has(k));
  check('Unabhängige Zählung', 'n = 8: gleiche 369 Klassen wie die Erzeugung', same, `${redKeys.size} Klassen, ${Date.now() - t0} ms`);
}

/* ---------- 3. Eigenschaften jeder erzeugten Form ---------- */
for (let n = 1; n <= 8; n++) {
  const free = E.gen(n);
  const okShape = free.every(c => c.length === n && E.connected(c) && Math.min(...c.map(p => p[0])) === 0 && Math.min(...c.map(p => p[1])) === 0 && new Set(c.map(p => p + '')).size === n);
  check('Satz 1: Erzeugung', `n = ${n}: alle Formen zusammenhängend, normiert, ${n} Zellen`, okShape);
  const keys = free.map(c => E.canon(c, true)[0]);
  check('Satz 1: Erzeugung', `n = ${n}: keine zwei Formen äquivalent`, new Set(keys).size === keys.length);
  // Der Hash ist eindeutig: Er lässt sich zurück in die Zellmenge übersetzen.
  const decode = h => { const [, w, hh, hex] = h.match(/^(\d+)×(\d+):([0-9A-F]+)$/); const bits = BigInt('0x' + hex).toString(2).padStart(w * hh, '0'); const c = []; [...bits].forEach((b, i) => { if (b === '1') c.push([i % w, Math.floor(i / w)]); }); return E.norm(c); };
  const fixedAll = free.flatMap(c => E.all8(c));
  const roundtrip = fixedAll.every(c => JSON.stringify(decode(E.hash(c))) === JSON.stringify(c));
  check('Satz 2: Matrix-Hash', `n = ${n}: Hash lässt sich eindeutig zurückrechnen (${fixedAll.length} Lagen)`, roundtrip);
}
{
  // Zufallstest: Gleichwertige Formen bekommen denselben Schlüssel. Der Schlüssel erkennt genau die richtige Gruppe.
  const r = rng(42), free = E.gen(7);
  let okInv = true, okSep = true, cases = 0;
  for (let i = 0; i < 3000; i++) {
    const c = free[Math.floor(r() * free.length)];
    const g = Math.floor(r() * 8), dx = Math.floor(r() * 20) - 10, dy = Math.floor(r() * 20) - 10;
    const moved = E.all8(c)[g].map(([x, y]) => [x + dx, y + dy]);
    const m = E.norm(moved);
    if (E.canon(m, true)[0] !== E.canon(c, true)[0]) okInv = false;
    if (g < 4 && E.canon(m, false)[0] !== E.canon(c, false)[0]) okInv = false;
    // Eine Spiegelung behält den einseitigen Schlüssel nur, wenn die Form spiegelsymmetrisch ist.
    if (g >= 4) { const achiral = E.rots(c).some(o => E.hash(o) === E.hash(E.refl(c))); if ((E.canon(m, false)[0] === E.canon(c, false)[0]) !== achiral) okSep = false; }
    cases++;
  }
  check('Satz 2: Matrix-Hash', `Zufallstest: gleicher Schlüssel unter Verschiebung, Drehung, Spiegelung (${cases} Fälle)`, okInv);
  check('Satz 2: Matrix-Hash', 'Spiegelbild hat genau dann denselben einseitigen Schlüssel, wenn die Form achsensymmetrisch ist', okSep);
}

/* ---------- 4. Reihen-Garantie ---------- */
// Legt Stein p in Lage o in Spalte x ab, auf einem Weg der Pfadsuche. Ergebnis false, wenn unerreichbar.
function dropAt(F, p, wantO, x) {
  const s = E.spawnAt(F, p);
  if (!E.fits(F, s)) return false;
  const R = E.search(F, s);
  const t = R.locks.find(l => l.x === x && E.P[p].d[l.o][0] === 1 && (wantO == null || l.o === wantO));
  if (!t) return false;
  const pathOk = E.route(R, t).length >= 1;
  return pathOk && E.place(F, t);
}
const SIZES = [4, 5, 6, 7, 8];
for (const mode of ['einseitig', 'frei']) for (const n of SIZES) {
  E.build(n, mode);
  const W = E.defW(n), H = E.defH(n), I = E.P.findIndex(pc => pc.line);
  // Satz 4: W senkrechte gerade Steine löschen im leeren Feld genau n Reihen.
  const F = E.field(W, H, n); let cleared = 0, reach = true;
  for (let x = 0; x < W; x++) { const k = dropAt(F, I, null, x); if (k === false) { reach = false; break; } cleared += k; }
  const empty = F.B.every(r => r.every(v => !v));
  check('Satz 4: Reihen-Garantie', `${mode}, n = ${n}, Feld ${W} × ${H}: ${W} senkrechte Striche löschen ${cleared} Reihen, Feld danach leer`, reach && cleared === n && empty);
  // Satz 5: Senkrechte gerade Steine räumen jedes Profil lückenloser Säulen mit Höhen gleichen Rests mod n ab.
  const r = rng(1000 + n), trials = QUICK ? 10 : 40; let okAll = true, totalRows = 0, worst = '';
  for (let tr = 0; tr < trials && okAll; tr++) {
    const G = E.field(W, H, n), c = Math.floor(r() * n), hs = [];
    for (let x = 0; x < W; x++) hs.push(c + n * Math.floor(r() * ((H / 2 - c) / n)));
    hs[Math.floor(r() * W)] = c; // mindestens eine niedrigste Säule
    for (let x = 0; x < W; x++) for (let k = 0; k < hs[x]; k++) G.B[H - 1 - k][x] = 99;
    // schon volle Reihen entfernen (lückenlose Säulen mit Höhe >= c)
    const keep = G.B.filter(row => !row.every(v => v)); while (keep.length < H) keep.unshift(Array(W).fill(0)); G.B = keep;
    let guard = 0;
    while (G.B.some(row => row.some(v => v)) && guard++ < 500) {
      const heights = [...Array(W).keys()].map(x => { for (let y = 0; y < H; y++) if (G.B[y][x]) return H - y; return 0; });
      const x = heights.indexOf(Math.min(...heights));
      const k = dropAt(G, I, null, x);
      if (k === false || k < 0) { okAll = false; worst = `Profil ${hs.join(',')} Spalte ${x} unerreichbar`; break; }
      totalRows += k;
    }
    if (G.B.some(row => row.some(v => v))) okAll = false;
  }
  check('Satz 5: Säulen-Lemma', `${mode}, n = ${n}: ${trials} zufällige Profile (Höhen ≡ c mod ${n}) restlos abgeräumt, ${totalRows} Reihen`, okAll, worst);
}

/* ---------- 4b. Mischungen ---------- */
// Summen aus den Größen lo..n: rep(k) liefert eine Zerlegung von k oder null.
function rep(k, lo, n) { if (k === 0) return []; for (let s = lo; s <= n; s++) if (k >= s) { const r = rep(k - s, lo, n); if (r) return [s, ...r]; } return null; }
{
  const un = [...Array(60).keys()].filter(k => !rep(k, 4, 5));
  check('Satz 5: Säulen-Lemma', 'Hilfssatz: Summen aus 4 und 5 erreichen jede Zahl ab 12, 11 nicht', un.join() === '1,2,3,6,7,11', un.join());
}
// (V5′): Im Feld der kleinsten Höhe 2n + 2 erreicht jeder senkrechte gerade Stein jede Spalte.
for (const [lo, n] of [...SIZES.map(n => [n, n]), [4, 5]]) for (const mode of ['einseitig', 'frei']) {
  E.build(n, mode, lo); let ok = true;
  for (const W of [E.defW(n), n + 1]) E.P.forEach((pc, p) => {
    if (!pc.line) return;
    for (let x = 0; x < W; x++) { const F = E.field(W, 2 * n + 2, n); if (dropAt(F, p, null, x) !== 0 || !F.B[2 * n + 1][x]) ok = false; }
  });
  check('Satz 5: Säulen-Lemma', `${mode}, Größen ${E.setId(n, lo)}: V5′ gilt in Höhe ${2 * n + 2} für Breite ${E.defW(n)} und ${n + 1}`, ok);
}
// Dieselben Sätze für Mischungen. 5 + 6 ist nicht im Spiel und zeigt, dass keine Regel an 4 + 5 hängt.
for (const [lo, n] of [[4, 5], [5, 6]]) for (const mode of ['einseitig', 'frei']) {
  const { P, stat } = E.build(n, mode, lo), id = E.setId(n, lo), H = E.defH(n), keys = P.map(p => p.key);
  const sum = [0, 0, 0], all = []; for (let s = lo; s <= n; s++) { const b = E.build(s, mode); sum[0] += b.stat.free; sum[1] += b.stat.one; sum[2] += b.stat.fixed; all.push(...b.P.map(p => p.key)); }
  E.build(n, mode, lo);
  check('Mischung', `${mode}, ${id}: ${P.length} Steine sind genau die Vereinigung der einzelnen Größen`,
    new Set(keys).size === keys.length && [...keys].sort().join() === all.sort().join() && [stat.free, stat.one, stat.fixed].join() === sum.join());
  for (const W of [E.defW(n), n + 1]) {
    let ok4 = true; const I = {}; E.P.forEach((p, i) => { if (p.line) I[p.size] = i; });
    for (let s = lo; s <= n; s++) { const F = E.field(W, H, n); let c = 0; for (let x = 0; x < W; x++) { const k = dropAt(F, I[s], null, x); if (k === false) ok4 = false; else c += k; } if (c !== s || F.B.some(r => r.some(v => v))) ok4 = false; }
    check('Satz 4: Reihen-Garantie', `${mode}, ${id}, Feld ${W} × ${H}: jeder gerade Stein füllt allein seine Reihen, Feld danach leer`, ok4);
    const r = rng(77 + n + W), trials = QUICK ? 8 : 40, lim = H - (2 * n + 2); let ok5 = true, why = '', stones = 0, peak = 0;
    for (let tr = 0; tr < trials && ok5; tr++) {
      const F = E.field(W, H, n), hs = Array.from({ length: W }, () => Math.floor(r() * (lim + 1)));
      hs[Math.floor(r() * W)] = 0; if (tr === 0) hs[(hs.indexOf(0) + 1) % W] = lim; // keine volle Reihe, größte erlaubte Höhe kommt vor
      hs.forEach((h, x) => { for (let k = 0; k < h; k++) F.B[H - 1 - k][x] = 99; });
      const M = Math.max(...hs); let T = M; while (!hs.every(h => rep(T - h, lo, n))) T++;
      const planX = hs.map(h => rep(T - h, lo, n)), Hx = [...hs]; let guard = 0;
      while (Hx.some(h => h < T) && ok5 && guard++ < 2000) {
        const x = Hx.indexOf(Math.min(...Hx)), s = planX[x].shift(), k = dropAt(F, I[s], null, x), m0 = Math.min(...Hx);
        if (k === false || k < 0) { ok5 = false; why = `Spalte ${x} unerreichbar bei ${hs}`; break; }
        Hx[x] += s; stones++; const m = Math.min(...Hx), top = Math.max(...Hx) - m0; peak = Math.max(peak, top);
        if (k !== m - m0 || top > Math.max(M, n)) { ok5 = false; why = `Höhe ${top}, ${k} Reihen bei ${hs}`; }
      }
      if (T > M + (n - 1) * (lo - 1) || F.B.some(q => q.some(v => v))) { ok5 = false; why = why || `nicht leer bei ${hs}`; }
    }
    check('Satz 5: Säulen-Lemma', `${mode}, ${id}, Feld ${W} × ${H}: ${trials} beliebige lückenlose Profile bis Höhe ${lim} restlos abgeräumt, ${stones} Steine, nie höher als max(M, ${n})`, ok5, why);
  }
}

/* ---------- 5. Vorberechnung ---------- */
const DATA = require('../data.js');
for (const n of SIZES) {
  const fresh = E.gen(n).map(E.hash), stored = DATA.free[n] || [];
  check('Statische Daten', `n = ${n}: ${stored.length} gespeicherte freie Formen gleich der Erzeugung`,
    stored.length === fresh.length && stored.every((h, i) => h === fresh[i] && E.hash(E.fromHash(h)) === h));
}
for (const mode of ['einseitig', 'frei']) for (const [lo, n] of [...SIZES.map(n => [n, n]), [4, 5]]) {
  E.build(n, mode, lo);
  const W = E.defW(n), H = E.defH(n), A = E.analyze(n, W, H), id = E.setId(n, lo);
  check('Vorberechnung', `${mode}, n = ${id}: Standardfeld ${W} × ${H} spielbar`, A.ok, `${A.states} Zustände, ${A.ms} ms`);
  // data.js muss genau das enthalten, was die Engine berechnet (dieser Lauf nutzt keine gespeicherten Daten).
  const D = DATA.analysis[E.dataKey(n, mode, W, H, lo)];
  const same = D && D.pieces === E.P.length && D.ok === A.ok && D.states === A.states &&
    JSON.stringify(D.C) === JSON.stringify(A.C) && JSON.stringify(D.per) === JSON.stringify(A.per.map(p => [p.i, p.pl]));
  check('Statische Daten', `${mode}, n = ${id}: data.js gleich der Neuberechnung im Standardfeld`, same);
  const ext = Math.max(...E.P.flatMap(p => p.d.flat()));
  check('Vorberechnung', `${mode}, n = ${id}: Breite ${ext - 1} < Ausdehnung wird abgelehnt`, !E.analyze(n, ext - 1, H).ok);
  check('Vorberechnung', `${mode}, n = ${id}: Höhe ${2 * ext + 1} wird abgelehnt`, !E.analyze(n, W, 2 * ext + 1).ok);
}

{
  // Mit data.js liefert die Engine dieselben Steine und dasselbe Prüfergebnis, ohne zu suchen.
  E.useData(DATA); let okAll = true; const t0 = Date.now();
  for (const mode of ['einseitig', 'frei']) for (const [lo, n] of [...SIZES.map(n => [n, n]), [4, 5]]) {
    const keys = E.build(n, mode, lo).P.map(p => p.key).join();
    const c = E.cachedAnalysis(n, mode, E.defW(n), E.defH(n), lo);
    E.useData(null); const ref = E.build(n, mode, lo).P.map(p => p.key).join(); E.useData(DATA);
    okAll = okAll && keys === ref && !!c && c.ok && c.cached;
  }
  E.useData(null);
  check('Statische Daten', `Spielstart aus data.js für n = ${SIZES[0]}..${SIZES[SIZES.length - 1]} und 4+5, beide Modi: gleiche Steine, Prüfung ohne Suche`, okAll, `${Date.now() - t0} ms für alle zusammen`);
}

/* ---------- 6. Pfadsuche ---------- */
{
  // Jeder Weg der Pfadsuche besteht aus erlaubten Einzelzügen. Jeder Ablageort liegt auf.
  E.build(5, 'frei');
  const F = E.field(12, 24, 5), r = rng(7);
  for (let i = 0; i < 40; i++) { const x = Math.floor(r() * 12), y = 23 - Math.floor(r() * 6); F.B[y][x] = 1; }
  let ok = true, routes = 0;
  for (let p = 0; p < E.P.length; p++) {
    const R = E.search(F, E.spawnAt(F, p));
    for (const l of R.locks) {
      if (!E.grounded(F, l)) ok = false;
      const path = E.route(R, l);
      for (let k = 1; k < path.length; k++) if (!E.next(F, path[k - 1]).some(s => E.K(s) === E.K(path[k]))) ok = false;
      routes++;
    }
  }
  check('Pfadsuche', `Pentominos frei auf unebenem Feld: ${routes} Wege bestehen nur aus gültigen Einzelzügen`, ok);
}

/* ---------- 6b. Drehen ---------- */
{
  // SRS-Referenz: die 4 Drehlagen jedes Tetrominos in seiner Box (Tetris-Richtlinie, y zeigt nach unten).
  const SRS_STATES = {
    I: [[[0,1],[1,1],[2,1],[3,1]], [[2,0],[2,1],[2,2],[2,3]], [[0,2],[1,2],[2,2],[3,2]], [[1,0],[1,1],[1,2],[1,3]]],
    J: [[[0,0],[0,1],[1,1],[2,1]], [[1,0],[2,0],[1,1],[1,2]], [[0,1],[1,1],[2,1],[2,2]], [[1,0],[1,1],[0,2],[1,2]]],
    L: [[[2,0],[0,1],[1,1],[2,1]], [[1,0],[1,1],[1,2],[2,2]], [[0,1],[1,1],[2,1],[0,2]], [[0,0],[1,0],[1,1],[1,2]]],
    S: [[[1,0],[2,0],[0,1],[1,1]], [[1,0],[1,1],[2,1],[2,2]], [[1,1],[2,1],[0,2],[1,2]], [[0,0],[0,1],[1,1],[1,2]]],
    T: [[[1,0],[0,1],[1,1],[2,1]], [[1,0],[1,1],[2,1],[1,2]], [[0,1],[1,1],[2,1],[1,2]], [[1,0],[0,1],[1,1],[1,2]]],
    Z: [[[0,0],[1,0],[1,1],[2,1]], [[2,0],[1,1],[2,1],[1,2]], [[0,1],[1,1],[1,2],[2,2]], [[1,0],[0,1],[1,1],[0,2]]],
    O: [[[0,0],[1,0],[0,1],[1,1]], [[0,0],[1,0],[0,1],[1,1]], [[0,0],[1,0],[0,1],[1,1]], [[0,0],[1,0],[0,1],[1,1]]],
  };
  const setKey = c => c.map(p => p + '').sort().join(';');
  E.build(4, 'einseitig');
  const matched = [];
  for (const [name, states] of Object.entries(SRS_STATES)) {
    const pc = E.P.find(p => setKey(p.box[p.sp]) === setKey(states[0]));
    const ok = !!pc && states.every((st, j) => setKey(pc.box[(pc.sp + j) & 3]) === setKey(st));
    if (ok) matched.push(name);
    check('Satz 9: Drehen', `Tetromino ${name}: Startlage und alle 4 Drehlagen wie im Tetris-SRS`, ok);
  }
  // Jeder Stein der Größen 4..8, beide Steinsätze: 4 Drehungen führen genau zurück. Jede Drehung behält die Box, die Mitte wandert höchstens eine halbe Zelle.
  for (const mode of ['einseitig', 'frei']) for (const n of [4, 5, 6, 7, 8]) {
    E.build(n, mode);
    const W = 3 * n + 6, H = 6 * n, F = E.field(W, H, n);
    let back = true, drift = 0, boxOk = true;
    E.P.forEach((pc, p) => {
      if (!pc.box.every((b, i) => E.hash(E.norm(b)) === E.hash(pc.o[i]))) boxOk = false;
      const start = { p, o: pc.sp, x: n + 2, y: 2 * n };
      for (const dir of [1, -1]) {
        let s = start;
        for (let i = 0; i < 4; i++) {
          const t = E.turn(F, s, dir);
          const c0 = E.cellsOf(s), c1 = E.cellsOf(t), cx = c => (Math.min(...c.map(q => q[0])) + Math.max(...c.map(q => q[0]))) / 2, cy = c => (Math.min(...c.map(q => q[1])) + Math.max(...c.map(q => q[1]))) / 2;
          drift = Math.max(drift, Math.abs(cx(c1) - cx(c0)), Math.abs(cy(c1) - cy(c0)));
          s = t;
        }
        if (E.K(s) !== E.K(start)) back = false;
      }
    });
    check('Satz 9: Drehen', `${mode}, n = ${n}: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage`, back && boxOk);
    check('Satz 9: Drehen', `${mode}, n = ${n}: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle`, drift <= 0.5, `größte Verschiebung ${drift}`);
  }
}

/* ---------- 6c. Ein Regelwerk für alle Größen ---------- */
{
  // Kein Stein hat eine Sonderregel für seine Größe. Die Ausweichliste hängt nur von Boxgröße und Richtung ab.
  let uniform = true;
  for (const mode of ['einseitig', 'frei']) for (const n of [4, 5, 6, 7, 8]) { E.build(n, mode); if (E.P.some(pc => 'srs' in pc)) uniform = false; }
  check('Satz 10: Einheitliche Regeln', 'kein Stein und keine Größe hat Sonderregeln (Ausweichliste hängt nur von Boxgröße und Richtung ab)', uniform);
  // Spiegelsymmetrie: Feld und Stein spiegeln und andersherum drehen ergibt das Spiegelbild der ursprünglichen Drehung.
  const r = rng(77);
  for (const n of [4, 5, 6, 7, 8]) {
    E.build(n, 'frei');
    const W = E.defW(n), H = E.defH(n);
    let ok = true, cases = 0;
    for (let t = 0; t < 300; t++) {
      const F = E.field(W, H, n);
      for (let i = 0; i < W * H * 0.25; i++) F.B[H - 1 - Math.floor(r() * H / 2)][Math.floor(r() * W)] = 1;
      const M = E.field(W, H, n); M.B = F.B.map(row => row.slice().reverse());
      const p = Math.floor(r() * E.P.length), o = Math.floor(r() * 8), pc = E.P[p];
      const s = { p, o, x: Math.floor(r() * (W - pc.d[o][0] + 1)), y: Math.floor(r() * (H - pc.d[o][1])) };
      if (!E.fits(F, s)) continue;
      const fo = E.flipO(o), ms = { p, o: fo, x: W - s.x - pc.d[o][0], y: s.y };
      const mirrorCells = st => E.cellsOf(st).map(([x, y]) => [W - 1 - x, y].join()).sort().join(';');
      if (!E.fits(M, ms) || mirrorCells(ms) !== E.cellsOf(s).map(c => c.join()).sort().join(';')) { ok = false; break; }
      for (const dir of [1, -1]) {
        const a1 = E.turn(F, s, dir), b1 = E.turn(M, ms, -dir);
        if (!a1 !== !b1) { ok = false; break; }
        if (a1 && mirrorCells(b1) !== E.cellsOf(a1).map(c => c.join()).sort().join(';')) { ok = false; break; }
      }
      cases++;
    }
    check('Satz 10: Einheitliche Regeln', `n = ${n}: gespiegelte Lage dreht sich exakt gespiegelt (${cases} Zufallslagen)`, ok);
  }
}

for (const n of SIZES) {
  E.build(n, 'einseitig');
  check('Schmales Feld', `n = ${n}: Feld ${n + 1} × ${E.defH(n)} besteht alle Prüfungen`, E.analyze(n, n + 1, E.defH(n)).ok);
}

/* ---------- 7. Simulation (kein Beweis, sondern Messung) ---------- */
const sim = [];
for (const n of SIZES) {
  E.build(n, 'einseitig');
  const W = E.defW(n), H = E.defH(n), r = rng(2024 + n), budget = QUICK ? 150 : { 4: 3000, 5: 2000, 6: 1500, 7: 1000, 8: 700 }[n];
  let pieces = 0, lines = 0, games = 0, maxPieces = 0, swaps = 0, t0 = Date.now();
  while (pieces < budget) {
    games++; const F = E.field(W, H, n); let bag = [], gp = 0, alive = true;
    const pull = () => { if (!bag.length) { bag = [...E.P.keys()]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.shift(); };
    while (alive && pieces < budget) {
      let p = pull();
      const viable = q => { const s = E.spawnAt(F, q); return E.fits(F, s) && E.search(F, s).locks.some(l => E.cellsOf(l).every(c => c[1] >= 0)); };
      if (!viable(p)) { const i = bag.slice(0, 20).findIndex(viable); if (i < 0) { alive = false; break; } const alt = bag[i]; bag[i] = p; p = alt; swaps++; }
      const pl = E.plan(F, E.spawnAt(F, p));
      if (!pl) { alive = false; break; }
      const k = E.place(F, pl.t);
      pieces++; gp++;
      if (k < 0) { alive = false; break; }
      lines += k;
    }
    maxPieces = Math.max(maxPieces, gp);
  }
  sim.push({ n, W, H, pieces, lines, games, maxPieces, swaps, fill: (lines * W) / (pieces * n), ms: Date.now() - t0 });
  check('Simulation', `n = ${n}: Autopilot mit Beutel löscht Reihen`, lines > 0, `${pieces} Steine, ${lines} Reihen, ${games} Spiel(e)`);
}

/* ---------- Bericht ---------- */
const groups = [...new Set(results.map(r => r.group))];
let md = `# Testergebnis\n\nErzeugt von \`node tests/run.js\`${QUICK ? ' --quick' : ''} am ${new Date().toISOString().slice(0, 10)}. Die Sätze stehen in [BEWEIS.md](../BEWEIS.md).\n\n`;
md += `**${results.length - failed} von ${results.length} Prüfungen bestanden.**\n\n`;
for (const g of groups) {
  md += `## ${g}\n\n`;
  for (const r of results.filter(x => x.group === g)) md += `- ${r.ok ? '✅' : '❌'} ${r.name}${r.detail ? ` (${r.detail})` : ''}\n`;
  md += '\n';
}
md += `## Simulation im Detail\n\nAutopilot, einseitiger Steinsatz, Beutel mit jedem Stein einmal pro Runde, fairer Tausch, Standardfeld. Ein Spiel endet, wenn kein Stein mehr passt; dann beginnt ein neues, bis das Budget an Steinen verbraucht ist.\n\n`;
md += `| Größe | Feld | Steine | Reihen | Spiele | Längstes Spiel (Steine) | Fülleffizienz | Faire Tausche |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n`;
for (const s of sim) md += `| ${s.n} | ${s.W} × ${s.H} | ${s.pieces} | ${s.lines} | ${s.games} | ${s.maxPieces} | ${(s.fill * 100).toFixed(1)} % | ${s.swaps} |\n`;
md += `\nFülleffizienz = gelöschte Zellen (Reihen × Breite) geteilt durch gesetzte Zellen (Steine × n). 100 % hieße: keine Zelle bleibt liegen.\n`;
fs.writeFileSync(path.join(__dirname, 'ERGEBNIS.md'), md);
console.log(`\n${results.length - failed}/${results.length} bestanden. Bericht: tests/ERGEBNIS.md`);
process.exit(failed ? 1 : 0);
