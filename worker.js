// Führt die Vorberechnung für Feldgrößen aus, die nicht in data.js stehen. So bleibt die Seite bedienbar.
importScripts('data.js', 'engine.js');
const E = self.PolyEngine;
onmessage = ({ data: { id, n, lo, mode, W, H } }) => {
  E.build(n, mode, lo);
  const r = E.analyze(n, W, H, mode, (i, of) => postMessage({ id, progress: i / of }), lo);
  postMessage({ id, result: r });
};
