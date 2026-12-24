# Hinweise für Claude

- Antworte auf Deutsch.
- Doku nach arc42 auf Deutsch. Schreibregeln: `docs/schreibregeln.md` (Verweis auf `byoernn/truegames-core`). Neue Fachbegriffe zuerst ins Glossar (`docs/architektur.md`, Kapitel 12).
- Architektur: `docs/architektur.md`. Spiel: `docs/spiel.md`. Beweise: `BEWEIS.md`. Offene Punkte: `docs/README.md`.
- Alle Größen folgen demselben Regelwerk. Sonderregeln für einzelne Größen darf es nicht geben, sonst gelten die Beweise nicht mehr.
- Wenn du `engine.js` änderst, führe `node tools/precompute.js` und danach `node tests/run.js` aus.
- Texte für Spielende gehören nach `i18n/de.json` und `i18n/en.json`, nie in den Code. Kommentare auf Deutsch, Bezeichner auf Englisch.
- Wenn sich eine ausgelieferte Datei ändert, zähle die Version in `version.txt`, `game.js` (`APP_VERSION`), `sw.js` (`VERSION`), `index.html` (`?v=`) und `CHANGELOG.md` hoch. Führe `node tests/betrieb.js` und `node tests/browser.js` aus.
- `vendor/truegames-core/` ist eine unveränderte Kopie aus `truegames-core`. Ändere sie hier nicht.
- Diagnose: Nie Namen, Eingaben, Punkte oder Spielstände an `dlog` oder `diag.log` übergeben.
- Installation auf Cloudflare nur über Workers Builds, wie bei allen TrueGames-Spielen: Jeder Push auf `main` startet den Build (Deploy-Befehl `npx wrangler deploy`). Führe `wrangler deploy` nie aus einer Session aus. Der Session-Proxy bricht den Upload der Assets mit 401 ab.
- Committen und pushen nur auf ausdrückliche Anweisung des Inhabers.
