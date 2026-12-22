# Hinweise für Claude

- Antworte auf Deutsch.
- Doku nach arc42 auf Deutsch. Schreibregeln: `docs/schreibregeln.md` (Verweis auf `byoernn/truegames-core`). Neue Fachbegriffe zuerst ins Glossar (`docs/architektur.md`, Kapitel 12).
- Architektur: `docs/architektur.md`. Spiel: `docs/spiel.md`. Beweise: `BEWEIS.md`. Offene Punkte: `docs/README.md`.
- Alle Größen folgen demselben Regelwerk. Sonderregeln für einzelne Größen darf es nicht geben, sonst gelten die Beweise nicht mehr.
- Wenn du `engine.js` änderst, führe `node tools/precompute.js` und danach `node tests/run.js` aus.
- Wenn sich eine ausgelieferte Datei ändert, zähle `VERSION` in `sw.js` hoch.
- Committen und pushen nur auf ausdrückliche Anweisung des Inhabers.
