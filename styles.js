/* Designs von Polimetris: Bleiglas, Holz, Klassisch. Jedes Design zeichnet Steine, Schacht und Hintergrund.
   Regeln und Formen kommen aus engine.js, Farben der Bedienelemente aus index.html (body[data-style]). */
(function (root) {
  'use strict';
  // Fester Zufall je Startwert, damit ein Stein immer gleich aussieht
  const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Umriss einer Zellmenge als geschlossene Form: s = Zellgröße, g = Einzug nach innen, r = Eckenradius.
  // Die Randkanten laufen im Uhrzeigersinn. Berühren sich 2 Ecken, biegt der Weg nach rechts ab und trennt sie.
  function shape(cells, s, g, r) {
    const has = new Set(cells.map(c => c + '')), E = new Map();
    const add = (x, y, dx, dy) => { const k = x + ',' + y; if (!E.has(k)) E.set(k, []); E.get(k).push([dx, dy]); };
    for (const [x, y] of cells) {
      if (!has.has([x, y - 1] + '')) add(x, y, 1, 0);
      if (!has.has([x + 1, y] + '')) add(x + 1, y, 0, 1);
      if (!has.has([x, y + 1] + '')) add(x + 1, y + 1, -1, 0);
      if (!has.has([x - 1, y] + '')) add(x, y + 1, 0, -1);
    }
    const p = new Path2D(), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    while (E.size) {
      let [x, y] = E.keys().next().value.split(',').map(Number), d = null;
      const x0 = x, y0 = y, v = [];
      do {
        const k = x + ',' + y, L = E.get(k), i = d && L.length > 1 ? Math.max(0, L.findIndex(e => e[0] === -d[1] && e[1] === d[0])) : 0;
        d = L.splice(i, 1)[0]; if (!L.length) E.delete(k);
        v.push([x, y, d]); x += d[0]; y += d[1];
      } while (x !== x0 || y !== y0);
      const pts = [];
      v.forEach(([X, Y, e], i) => { const b = v[(i + v.length - 1) % v.length][2]; if (b[0] !== e[0] || b[1] !== e[1]) pts.push([X * s + (-b[1] - e[1]) * g, Y * s + (b[0] + e[0]) * g]); });
      p.moveTo(...mid(pts[pts.length - 1], pts[0]));
      pts.forEach((a, i) => p.arcTo(...a, ...mid(a, pts[(i + 1) % pts.length]), r));
      p.closePath();
    }
    return p;
  }
  const box = c => { const X = c.map(p => p[0]), Y = c.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X) + 1, Math.max(...Y) + 1]; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // Farbe zwischen mehreren Stufen, t von 0 bis 1
  const mix = (list, t) => { const f = Math.min(.9999, Math.max(0, t)) * (list.length - 1), i = Math.floor(f), a = hex(list[i]), b = hex(list[i + 1]); return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * (f - i))).join()})`; };
  function down(g, x, y, w, h, cols) { const q = g.createLinearGradient(0, y, 0, y + h); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); g.fillStyle = q; g.fillRect(x, y, w, h); }
  function grain(g, x, y, w, h, c, d, seed) {
    const R = rnd(seed * 31); g.strokeStyle = c;
    for (let Y = y; Y < y + h + 8; Y += d * (.5 + R())) {
      g.lineWidth = .4 + R() * d * .3; g.beginPath(); const a = R() * 5, f = R() * 6;
      for (let X = x; X <= x + w + 12; X += 12) g.lineTo(X, Y + Math.sin(X / 46 + f) * a * .6);
      g.stroke();
    }
  }
  function lines(g, W, H, s, c) { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < W; i++) { g.moveTo(i * s, 0); g.lineTo(i * s, H * s); } for (let i = 1; i < H; i++) { g.moveTo(0, i * s); g.lineTo(W * s, i * s); } g.stroke(); }

  const pal = list => k => ({ b: list[k % list.length], l: list[k % list.length] });
  const STYLES = {
    // Farbiges Glas mit Bleiruten. Hinter dem Fenster wird es mit jedem Level heller.
    glas: {
      theme: '#1b2440', ghost: '#ffffff', hint: '#ffd76a',
      color: pal(['#e8483f', '#2f7fe0', '#f5b82e', '#27a77a', '#8b53d6', '#f07f2f', '#35b9d6', '#dc4f96']),
      world(g, w, h) {
        down(g, 0, 0, w, h, ['#3b4460', '#232a40']); const R = rnd(8);
        for (let y = 0, i = 0; y < h; y += 44, i++) for (let x = -(i % 2) * 48; x < w; x += 96) { g.fillStyle = `rgba(${R() < .5 ? '200,215,255' : '5,8,20'},${.03 + R() * .07})`; g.fillRect(x + 1.5, y + 1.5, 93, 41); }
      },
      well(g, W, H, s, t) {
        const w = W * s, h = H * s;
        down(g, 0, 0, w, h, [mix(['#0c1634', '#2a2a5e', '#17457e'], t), mix(['#1c3466', '#6a4574', '#2c679f'], t), mix(['#5c5f8f', '#c07a66', '#6699b8'], t)]);
        const m = g.createRadialGradient(w * .75, h * (.4 - .25 * t), 2, w * .75, h * (.4 - .25 * t), w * .6); m.addColorStop(0, t < .4 ? '#dfe9ff50' : '#fff0c060'); m.addColorStop(1, '#ffffff00');
        g.fillStyle = m; g.fillRect(0, 0, w, h); lines(g, W, H, s, '#cfe0ff1f');
      },
      piece(g, c, k, s) {
        const p = shape(c, s, s * .07, s * .12), b = box(c).map(v => v * s), w = b[2] - b[0], h = b[3] - b[1], R = rnd(k * 7 + 1);
        g.save(); g.clip(p); g.fillStyle = this.color(k).b; g.fillRect(b[0], b[1], w, h);
        const mx = b[0] + w * (.3 + R() * .4), my = b[1] + h * (.2 + R() * .4), q = g.createRadialGradient(mx, my, s * .1, mx, my, s * 2.4);
        q.addColorStop(0, '#ffffffa6'); q.addColorStop(.45, '#ffffff26'); q.addColorStop(1, '#0a103050'); g.fillStyle = q; g.fillRect(b[0], b[1], w, h);
        g.strokeStyle = '#ffffff2e'; g.lineWidth = s * .06;
        for (let i = 0; i < 4; i++) { const y = b[1] + R() * h; g.beginPath(); g.moveTo(b[0], y); g.bezierCurveTo(b[0] + s, y - s * R(), b[2] - s, y + s * R(), b[2], y + s * (R() - .5)); g.stroke(); }
        // Eine Bleirute quer durch die Form, der Winkel gehört zur Form
        const a = (k % 5) * .6 + .3, X = (b[0] + b[2]) / 2, Y = (b[1] + b[3]) / 2, L = s * 9;
        g.strokeStyle = '#151a2b'; g.lineWidth = Math.max(1, s * .09); g.beginPath(); g.moveTo(X - Math.cos(a) * L, Y - Math.sin(a) * L); g.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); g.stroke(); g.restore();
        g.lineJoin = 'round'; g.strokeStyle = '#12172a'; g.lineWidth = Math.max(1.4, s * .15); g.stroke(p);
        g.strokeStyle = '#8d97b566'; g.lineWidth = Math.max(.5, s * .04); g.stroke(p);
      }
    },
    // Furnier mit Maserung und Messingfuge. In der Werkstatt wird aus Morgenlicht Lampenlicht.
    holz: {
      theme: '#3a2417', ghost: '#ffe2a0', hint: '#ff8a5c',
      color: pal(['#dcb883', '#8a4f2a', '#cf8f4c', '#5d3420', '#b06a3c', '#ecd6aa', '#a33d27', '#74784c']),
      world(g, w, h, t) {
        g.fillStyle = mix(['#65513f', '#5a3a26', '#3b2114'], t); g.fillRect(0, 0, w, h); grain(g, 0, 0, w, h, '#1b0d0640', 4, 9);
        const q = g.createRadialGradient(w * (.1 + .4 * t), 0, 10, w * (.1 + .4 * t), 0, h * .8); q.addColorStop(0, t < .5 ? '#fff3d845' : '#ffb45a50'); q.addColorStop(1, '#00000050'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      },
      well(g, W, H, s) { down(g, 0, 0, W * s, H * s, ['#1d120b', '#2a1a10']); lines(g, W, H, s, '#d8ab5826'); },
      piece(g, c, k, s) {
        const p = shape(c, s, s * .04, s * .1), b = box(c).map(v => v * s), dark = [1, 3, 4, 6, 7].includes(k % 8);
        g.save(); g.clip(p); g.fillStyle = this.color(k).b; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
        const L = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 4; g.translate((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); g.rotate((k * 3 % 4) * Math.PI / 4);
        grain(g, -L, -L, 2 * L, 2 * L, dark ? '#ffd9a030' : '#5a2c1250', Math.max(2.2, s * .16), k + 1); g.restore();
        g.lineJoin = 'round'; g.strokeStyle = '#e9c06a'; g.lineWidth = Math.max(1, s * .07); g.stroke(p);
      }
    },
    // Der bisherige Look: einzelne Blöcke mit Fase
    klassisch: {
      theme: '#1a1411', ghost: null, hint: '#ff5d3a',
      color: (k, pc) => pc.c,
      world: null,
      well(g, W, H, s) { g.fillStyle = '#0e0b09'; g.fillRect(0, 0, W * s, H * s); g.fillStyle = '#ffffff26'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.fillRect(x * s + s / 2 - 1, y * s + s / 2 - 1, 2, 2); },
      piece(g, cells, k, z, pc) {
        const c = pc.c;
        for (const [cx, cy] of cells) {
          const p = Math.max(1, z * .06), x = cx * z + p, y = cy * z + p, s = z - 2 * p, e = Math.max(2, s * .17);
          g.fillStyle = c.b; g.fillRect(x, y, s, s);
          g.fillStyle = c.l; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x + s - e, y + e); g.lineTo(x + e, y + e); g.lineTo(x + e, y + s - e); g.lineTo(x, y + s); g.fill();
          g.fillStyle = c.d; g.beginPath(); g.moveTo(x + s, y + s); g.lineTo(x, y + s); g.lineTo(x + e, y + s - e); g.lineTo(x + s - e, y + s - e); g.lineTo(x + s - e, y + e); g.lineTo(x + s, y); g.fill();
        }
      }
    }
  };
  root.PolyStyles = { STYLES, shape };
})(window);
