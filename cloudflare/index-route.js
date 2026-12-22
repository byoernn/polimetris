// Läuft nur, wenn keine Datei passt.
// - POST /api/v1/diag: Diagnose an truegames-diag weiterleiten (Diagnose-Standard von truegames-core, Kapitel 6.1).
// - Pfade auf "/": index.html aus dem Ordner liefern.
const SERVICE = 'polimetris';
const LIMIT = 64 * 1024;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// Hash der IP-Adresse für die Ratenbegrenzung im Collector. Die IP-Adresse selbst verlässt den Worker nie.
async function ipKey(request, salt) {
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${day}:${ip}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

// Wie handleDiag() in truegames-core (src/server/worker.js): service.name erzwingt der Worker selbst.
async function diag(request, env) {
  if (!env.DIAG) return json({ error: 'diag_disabled' }, 404);
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return json({ error: 'unsupported' }, 415);
  if (Number(request.headers.get('content-length') || 0) > LIMIT) return json({ error: 'too_large' }, 413);
  const text = await request.text();
  if (text.length > LIMIT) return json({ error: 'too_large' }, 413);
  let payload;
  try { payload = JSON.parse(text); } catch { return json({ error: 'invalid' }, 400); }
  const r = await env.DIAG.ingest(payload, { service: SERVICE, ipKey: await ipKey(request, env.TG_SALT || 'truegames') });
  return json(r.body, r.status);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/v1/diag') {
      try { return await diag(request, env); } catch { return json({ error: 'unavailable' }, 503); }
    }
    if (url.pathname.endsWith('/')) {
      url.pathname += 'index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return new Response('Nicht gefunden', { status: 404 });
  },
};
