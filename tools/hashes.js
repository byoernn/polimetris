#!/usr/bin/env node
// Schreibt die Fingerabdrücke aller Dateien im Cache nach sw.js. Aufruf: node tools/hashes.js
// Immer der letzte Schritt nach einer Änderung an ausgelieferten Dateien. tests/betrieb.js prüft das Ergebnis.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), SW = path.join(ROOT, 'sw.js');
const LINE = /^  '([^']+)': '([0-9a-f]*)'/gm;
// './' ist die Startadresse. Der Server liefert dort index.html aus.
const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f === './' ? 'index.html' : f))).digest('hex').slice(0, 16);
// Alle Einträge aus sw.js als [Datei, Fingerabdruck]
const entries = () => [...fs.readFileSync(SW, 'utf8').matchAll(LINE)].map((m) => [m[1], m[2]]);
module.exports = { hash, entries };

if (require.main === module) {
  const old = fs.readFileSync(SW, 'utf8'), next = old.replace(LINE, (_, f) => `  '${f}': '${hash(f)}'`);
  fs.writeFileSync(SW, next);
  console.log(`${entries().length} Dateien, ${old === next ? 'nichts geändert' : 'Fingerabdrücke aktualisiert'}`);
}
