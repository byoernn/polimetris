/* Polimetris-Engine: Erzeugung der Polyominos, Matrix-Hash, Züge, Pfadsuche und Vorberechnung.
   Das Spiel (index.html), der Prüf-Worker und die Tests (tests/run.js) nutzen sie. Kein Zugriff auf das DOM. */
(function (root, factory) {
  const E = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = E;
  else root.PolyEngine = E;
})(this, function (root) {
  'use strict';
  // Vorberechnete Daten (data.js, erzeugt von tools/precompute.js). Browser und Worker laden sie vor dieser Datei.
  // In Node schalten die Tests sie mit useData() an. tests/run.js vergleicht sie mit einer vollständigen Neuberechnung.
  let DATA = (root && root.PolyData) || null;
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /* ---------- Geometrie und Hashing ---------- */
  // Verschiebt eine Zellliste in die linke obere Ecke und sortiert sie Zeile für Zeile.
  const norm = c => {
    const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1]));
    return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  };
  const dims = c => [Math.max(...c.map(p => p[0])) + 1, Math.max(...c.map(p => p[1])) + 1];
  const rot = c => norm(c.map(([x, y]) => [-y, x]));   // 90° im Uhrzeigersinn (y zeigt nach unten)
  const refl = c => norm(c.map(([x, y]) => [-x, y]));  // Spiegelung an der senkrechten Achse
  const rots = c => { const r = [c]; for (let i = 1; i < 4; i++) r.push(rot(r[i - 1])); return r; };
  const all8 = c => [...rots(c), ...rots(refl(c))];
  // Matrix-Hash einer normierten Form: "Breite×Höhe:" und die Bitmatrix, zeilenweise gelesen, hexadezimal.
  function hash(c) {
    const [w, h] = dims(c), s = new Set(c.map(([x, y]) => y * w + x));
    let b = 0n;
    for (let i = 0; i < w * h; i++) b = b * 2n + (s.has(i) ? 1n : 0n);
    return w + '×' + h + ':' + b.toString(16).toUpperCase();
  }
  // Kanonischer Schlüssel: kleinster Hash über die Gruppe (C4 = Drehungen, D4 = Drehungen und Spiegelungen).
  function canon(c, mirror) {
    let best = null, bh = '';
    for (const o of mirror ? all8(c) : rots(c)) { const h = hash(o); if (!best || h < bh) { bh = h; best = o; } }
    return [bh, best];
  }
  const mtx = c => {
    const [w, h] = dims(c), m = Array.from({ length: h }, () => Array(w).fill('0'));
    c.forEach(([x, y]) => (m[y][x] = '1'));
    return m.map(r => r.join(' ')).join('\n');
  };
  // Umkehrung von hash(): die Zellen einer normierten Form.
  function fromHash(h) {
    const m = /^(\d+)×(\d+):([0-9A-F]+)$/.exec(h);
    if (!m) throw new Error('bad hash ' + h);
    const w = +m[1], hh = +m[2], bits = BigInt('0x' + m[3]).toString(2).padStart(w * hh, '0'), c = [];
    for (let i = 0; i < bits.length; i++) if (bits[i] === '1') c.push([i % w, Math.floor(i / w)]);
    return norm(c);
  }
  const connected = c => {
    if (!c.length) return false;
    const s = new Set(c.map(p => p + '')), seen = new Set([c[0] + '']), st = [c[0]];
    while (st.length) {
      const [x, y] = st.pop();
      for (const [dx, dy] of D4) { const q = [x + dx, y + dy], k = q + ''; if (s.has(k) && !seen.has(k)) { seen.add(k); st.push(q); } }
    }
    return seen.size === c.length;
  };

  /* ---------- Erzeugung ---------- */
  // Freie n-Ominos: Jedes (n-1)-Omino wächst um eine Nachbarzelle. Je D4-Klasse bleibt ein Vertreter.
  const GEN = {};
  function gen(n) {
    if (GEN[n]) return GEN[n];
    if (DATA && DATA.free && DATA.free[n]) return (GEN[n] = DATA.free[n].map(fromHash));
    let cur = new Map([['1×1:1', [[0, 0]]]]);
    for (let k = 2; k <= n; k++) {
      const nx = new Map();
      for (const c of cur.values()) {
        const s = new Set(c.map(p => p + ''));
        for (const [x, y] of c) for (const [dx, dy] of D4) {
          const q = [x + dx, y + dy];
          if (s.has(q + '')) continue;
          const [h, r] = canon(norm([...c, q]), true);
          if (!nx.has(h)) nx.set(h, r);
        }
      }
      cur = nx;
    }
    return (GEN[n] = [...cur.values()]);
  }

  let P = [];
  // Drehbox nach dem Prinzip des Super Rotation System (SRS) von Tetris: Jeder Stein liegt in einer festen
  // k×k-Box, k = seine Ausdehnung, und dreht um die Boxmitte. box[i] enthält die Zellen der Lage i in
  // Boxkoordinaten, off[i] den Versatz ihres umschließenden Rechtecks in der Box.
  function mk(c, flip) {
    const o = flip ? all8(c) : rots(c), d = o.map(dims);
    // Startlage: flachste Lage, flache Seite unten (die meisten Zellen in der untersten Zeile)
    const bottom = i => o[i].filter(p => p[1] === d[i][1] - 1).length;
    let sp = 0;
    for (let i = 1; i < 4; i++) if (d[i][1] < d[sp][1] || (d[i][1] === d[sp][1] && bottom(i) > bottom(sp))) sp = i;
    const k = Math.max(...d[0]);
    const boxRot = b => b.map(([x, y]) => [k - 1 - y, x]), boxMir = b => b.map(([x, y]) => [k - 1 - x, y]);
    const box = [];
    box[sp] = o[sp].map(([x, y]) => [x + Math.floor((k - d[sp][0]) / 2), y + Math.floor((k - d[sp][1]) / 2)]);
    for (let j = 1; j < 4; j++) box[(sp + j) & 3] = boxRot(box[(sp + j - 1) & 3]);
    if (flip) for (let i = 0; i < 4; i++) box[flipO(i)] = boxMir(box[i]);
    const off = box.map(b => [Math.min(...b.map(p => p[0])), Math.min(...b.map(p => p[1]))]);
    return { o, d, sp, flip, k, box, off, key: canon(c, flip)[0], line: Math.max(...d[0]) === c.length, size: c.length };
  }
  // Steinsatz für das Spiel: 'einseitig' (C4) oder 'frei' (D4, mit Spiegelzug).
  // Er enthält alle Größen von lo bis n. Ohne lo ist es nur die Größe n. Feld, Vorberechnung und Punkte richten sich nach n.
  function build(n, mode, lo = n) {
    const free = []; for (let k = lo; k <= n; k++) free.push(...gen(k));
    let fixed = 0, one = 0; const L = [];
    for (const f of free) {
      const r = new Set(rots(f).map(hash)).size, a = new Set(all8(f).map(hash)).size;
      fixed += a; const ch = a > r; one += ch ? 2 : 1;
      if (mode === 'frei') L.push(mk(f, true));
      else { L.push(mk(f, false)); if (ch) L.push(mk(canon(refl(f), false)[1], false)); }
    }
    L.sort((a, b) => a.d[a.sp][1] - b.d[b.sp][1] || (a.key < b.key ? -1 : 1));
    const N = L.length;
    L.forEach((p, i) => {
      const h = Math.round(N <= 12 ? (i * 360 / N + 8) % 360 : (i * 137.508 + 8) % 360);
      p.c = { b: `hsl(${h} 68% 56%)`, l: `hsl(${h} 85% 75%)`, d: `hsl(${h} 58% 34%)` };
    });
    P = L;
    return { P: L, stat: { free: free.length, one, fixed } };
  }

  /* ---------- Feld, Züge, Pfadsuche ---------- */
  // Ein Feld E ist {W, H, top, B}: B[y][x] ist 0 (leer) oder eine Steinnummer. Zellen über Zeile 0 bis E.top sind erlaubt.
  const blank = (W, H) => Array.from({ length: H }, () => Array(W).fill(0));
  const field = (W, H, n) => ({ W, H, top: -(n + 2), B: blank(W, H) });
  const fits = (E, s) => {
    for (const [cx, cy] of P[s.p].o[s.o]) {
      const X = s.x + cx, Y = s.y + cy;
      if (X < 0 || X >= E.W || Y >= E.H || Y < E.top || (Y >= 0 && E.B[Y][X])) return false;
    }
    return true;
  };
  // Ausweichschritte: eine Regel für jede Größe, abhängig nur von der Boxgröße k. Kandidaten sind alle Verschiebungen
  // (dx, dy) mit |dx| + |dy| <= ceil(k/2) und höchstens einer Zeile nach unten. Reihenfolge: kürzere Verschiebung zuerst.
  // Bei gleicher Länge zuerst ohne Schritt nach unten, dann die waagrechtere, dann die bevorzugte Seite:
  // Im Uhrzeigersinn zuerst links, gegen den Uhrzeigersinn zuerst rechts. So verhält sich eine gespiegelte Lage genau gespiegelt.
  const KC = {};
  function kickList(k, dir) {
    const key = k + ',' + dir;
    if (KC[key]) return KC[key];
    const D = Math.ceil(k / 2), L = [], pref = dir > 0 ? -1 : 1;
    for (let dx = -D; dx <= D; dx++) for (let dy = -D; dy <= 1; dy++) if (Math.abs(dx) + Math.abs(dy) <= D) L.push([dx, dy]);
    const len = v => Math.abs(v[0]) + Math.abs(v[1]);
    L.sort((a, b) => len(a) - len(b) || (a[1] > 0) - (b[1] > 0) || Math.abs(a[1]) - Math.abs(b[1]) ||
      (Math.sign(b[0]) === pref) - (Math.sign(a[0]) === pref));
    return (KC[key] = L);
  }
  const flipO = o => (o < 4 ? 4 + ((4 - o) & 3) : (8 - o) & 3);
  // Drehen (dir 1 / -1) oder Spiegeln (dir 0) in der festen Drehbox. Die Box bleibt stehen.
  // Darum steht der Stein nach 4 Drehungen genau am Ausgangsort. Danach folgen die Ausweichschritte.
  function turn(E, s, dir) {
    const pc = P[s.p];
    if (!dir && !pc.flip) return null;
    const no = dir ? (s.o & 4) | ((s.o + dir + 4) & 3) : flipO(s.o);
    const bx = s.x - pc.off[s.o][0] + pc.off[no][0], by = s.y - pc.off[s.o][1] + pc.off[no][1];
    for (const [kx, ky] of kickList(pc.k, dir)) { const t = { p: s.p, o: no, x: bx + kx, y: by + ky }; if (fits(E, t)) return t; }
    return null;
  }
  function next(E, s) {
    const out = [], add = t => { if (t && fits(E, t)) out.push(t); };
    add({ ...s, x: s.x - 1 }); add({ ...s, x: s.x + 1 }); add({ ...s, y: s.y + 1 });
    add(turn(E, s, 1)); add(turn(E, s, -1)); if (P[s.p].flip) add(turn(E, s, 0));
    return out;
  }
  const K = s => s.o + ',' + s.x + ',' + s.y;
  const grounded = (E, s) => !fits(E, { ...s, y: s.y + 1 });
  const cellsOf = s => P[s.p].o[s.o].map(([x, y]) => [s.x + x, s.y + y]);
  const spawnAt = (E, p) => { const o = P[p].sp; return { p, o, x: Math.floor((E.W - P[p].d[o][0]) / 2), y: 0 }; };
  // Breitensuche über (Lage, x, y). Jeder Zustand, der nicht weiter fallen kann, ist ein Ablageort.
  function search(E, s) {
    const prev = new Map([[K(s), null]]), q = [s], locks = [];
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      if (grounded(E, c)) locks.push(c);
      for (const n of next(E, c)) { const k = K(n); if (!prev.has(k)) { prev.set(k, c); q.push(n); } }
    }
    return { prev, locks, size: q.length };
  }
  function route(R, t) { const p = [t]; let c = R.prev.get(K(t)); while (c) { p.unshift(c); c = R.prev.get(K(c)); } return p; }
  // Schreibt einen Stein ins Feld und löscht volle Reihen. Ergebnis: Anzahl gelöschter Reihen, -1 wenn er oben herausragt.
  function place(E, s, id) {
    let out = false;
    for (const [x, y] of cellsOf(s)) { if (y < 0) out = true; else E.B[y][x] = id ?? s.p + 1; }
    const keep = E.B.filter(r => !r.every(v => v)), k = E.H - keep.length;
    while (keep.length < E.H) keep.unshift(Array(E.W).fill(0));
    E.B = keep;
    return out ? -1 : k;
  }
  // Bewertung des Autopiloten: Gesamthöhe, gelöschte Reihen, Löcher und Unebenheit.
  function rate(E, s) {
    const B = E.B.map(r => r.slice());
    for (const [x, y] of cellsOf(s)) { if (y < 0) return -1e9; B[y][x] = 1; }
    const rows = B.filter(r => !r.every(v => v)), lines = E.H - rows.length;
    let agg = 0, holes = 0, bump = 0, ph = -1;
    for (let x = 0; x < E.W; x++) {
      let h = 0;
      for (let y = 0; y < rows.length; y++) { if (rows[y][x]) { if (!h) h = rows.length - y; } else if (h) holes++; }
      agg += h; if (ph >= 0) bump += Math.abs(h - ph); ph = h;
    }
    return -0.51 * agg + 0.76 * lines - 0.36 * holes - 0.18 * bump;
  }
  function plan(E, s) {
    const R = search(E, s); let b = null, v = -Infinity;
    for (const l of R.locks) { const r = rate(E, l); if (r > v) { v = r; b = l; } }
    return b && { R, t: b, path: route(R, b) };
  }

  /* ---------- Vorberechnung der Spielbarkeit ---------- */
  const setId = (n, lo = n) => (lo < n ? lo + '+' + n : '' + n);
  const dataKey = (n, mode, W, H, lo) => `${setId(n, lo)}-${mode}-${W}x${H}`;
  // Gespeichertes Ergebnis von analyze() für dieses Feld oder null. Erst nach build(n, mode, lo) aufrufen.
  function cachedAnalysis(n, mode, W, H, lo) {
    const d = DATA && DATA.analysis && DATA.analysis[dataKey(n, mode, W, H, lo)];
    if (!d || d.pieces !== P.length) return null;
    return { ok: d.ok, W, H, n, C: d.C, states: d.states, ms: 0, cached: true, per: d.per.map(([i, pl]) => ({ i, pl })) };
  }
  function analyze(n, W, H, mode, onProgress, lo) {
    if (mode) { const c = cachedAnalysis(n, mode, W, H, lo); if (c) return c; }
    const t0 = Date.now(), E = field(W, H, n);
    const ext = Math.max(...P.flatMap(p => p.d.flat()));
    let states = 0, spawnOk = true, lineCols = W, minCols = W, minOr = 1; const per = [];
    P.forEach((pc, i) => {
      if (onProgress && i % 8 === 0) onProgress(i, P.length);
      const s = spawnAt(E, i);
      if (!fits(E, s)) { spawnOk = false; if (pc.line) lineCols = 0; per.push({ i, pl: 0 }); minCols = 0; return; }
      const R = search(E, s); states += R.size;
      const set = new Set(), cols = new Set(), ors = new Set();
      for (const l of R.locks) {
        const cl = cellsOf(l); if (cl.some(c => c[1] < 0)) continue;
        set.add(cl.map(c => c + '').sort().join(';')); cl.forEach(c => cols.add(c[0])); ors.add(hash(pc.o[l.o]));
      }
      const need = new Set(pc.o.map(hash)).size; minOr = Math.min(minOr, ors.size / need);
      // Jeder gerade Stein des Satzes muss senkrecht jede Spalte erreichen. Es zählt der schlechteste.
      if (pc.line) lineCols = Math.min(lineCols, new Set(R.locks.filter(l => pc.d[l.o][0] === 1 && l.y === H - pc.size).map(l => l.x)).size);
      minCols = Math.min(minCols, cols.size); per.push({ i, pl: set.size });
    });
    per.sort((a, b) => a.pl - b.pl);
    const C = [[spawnOk, 'c1', { n: P.length }], [W >= ext, 'c2', { w: W, e: ext }], [H >= 2 * ext + 2, 'c3', { h: H, m: 2 * ext + 2 }],
      [minCols === W, 'c4', { w: W, m: minCols }], [minOr === 1, 'c5', {}], [lineCols === W, 'c6', { n, w: W, c: lineCols }]];
    return { ok: C.every(c => c[0]), W, H, n, C, states, ms: Date.now() - t0, per };
  }

  const defW = n => Math.max(10, 2 * n + 2), defH = n => Math.max(20, 2 * defW(n));

  return {
    D4, norm, dims, rot, refl, rots, all8, hash, canon, mtx, connected, gen, build, mk,
    blank, field, fits, kickList, flipO, turn, next, K, grounded, cellsOf, spawnAt, search, route, place, rate, plan, analyze,
    defW, defH, fromHash, cachedAnalysis, dataKey, setId, get P() { return P; },
    useData(d) { DATA = d || null; for (const k in GEN) delete GEN[k]; }
  };
});
