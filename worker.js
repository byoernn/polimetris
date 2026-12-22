// Führt die Vorberechnung für Feldgrößen aus, die nicht in data.js stehen. So bleibt die Seite bedienbar.
importScripts('data.js', 'engine.js');
const E = self.PolyEngine;
onmessage = ({ data: { id, n, mode, W, H } }) => {
  E.build(n, mode);
  const r = E.analyze(n, W, H, mode, (i, of) => postMessage({ id, progress: i / of }));
  postMessage({ id, result: r });
};
