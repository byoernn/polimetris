// Läuft nur, wenn keine Datei passt: Pfade auf "/" liefern index.html aus dem Ordner.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/')) {
      url.pathname += 'index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return new Response('Nicht gefunden', { status: 404 });
  },
};
