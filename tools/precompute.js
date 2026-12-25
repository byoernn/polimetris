#!/usr/bin/env node
// Schreibt data.js: die freien Polyominos n = 4..8 als Matrix-Hashes und das Ergebnis der Vorberechnung
// für das Standardfeld jeder Größe, jeder Mischung und jedes Steinsatzes. Aufruf: node tools/precompute.js
// tests/run.js rechnet alles ohne diese Datei neu und vergleicht. So gilt der Beweis auch für die gespeicherten Daten.
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
E.useData(null);
const MIN = 4, MAX = 8, MODES = ['frei', 'einseitig'];
const MIXES = [[4, 5]]; // Mischungen im Spiel: [kleinste, größte Größe]
const out = { version: 1, free: {}, analysis: {} };
for (let n = MIN; n <= MAX; n++) out.free[n] = E.gen(n).map(E.hash);
const sets = []; for (let n = MIN; n <= MAX; n++) sets.push([n, n]);
for (const [lo, n] of [...sets, ...MIXES]) {
  const W = E.defW(n), H = E.defH(n);
  for (const mode of MODES) {
    const t = Date.now(); E.build(n, mode, lo);
    const a = E.analyze(n, W, H);
    out.analysis[E.dataKey(n, mode, W, H, lo)] = { ok: a.ok, pieces: E.P.length, states: a.states, C: a.C, per: a.per.map(p => [p.i, p.pl]) };
    console.log(`n=${E.setId(n, lo)} ${mode.padEnd(9)} ${W}×${H}  ${E.P.length} Steine  ${Date.now() - t} ms`);
  }
}
const js = '/* Erzeugt von tools/precompute.js – nicht von Hand ändern. tests/run.js vergleicht mit einer vollständigen Neuberechnung. */\n' +
  '(function (r) { r.PolyData = ' + JSON.stringify(out) + '; })(typeof self !== "undefined" ? self : this);\n' +
  'if (typeof module === "object" && module.exports) module.exports = (typeof self !== "undefined" ? self : this).PolyData;\n';
fs.writeFileSync(path.join(__dirname, '..', 'data.js'), js);
console.log('data.js', (js.length / 1024).toFixed(1), 'KB');
