// Runs the playability check for field sizes that are not in data.js, so the page stays responsive.
importScripts('data.js', 'engine.js');
const E = self.PolyEngine;
onmessage = ({ data: { id, n, mode, W, H } }) => {
  E.build(n, mode);
  const r = E.analyze(n, W, H, mode, (i, of) => postMessage({ id, progress: i / of }));
  postMessage({ id, result: r });
};
