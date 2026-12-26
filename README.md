# Polimetris

Stand: 24.12.2026 · Status: veröffentlicht

**Spielen:** https://polimetris.byoernn.workers.dev/

Polimetris ist ein Fallblock-Puzzle mit Polyominos der Größe 4 bis 8, auch gemischt aus 4 und 5. Größe 4 ergibt die 7 Tetrominos. Das Spiel läuft im Browser und als installierbare Web-App (PWA), auch offline. Es hat keine Werbung, keine Käufe, kein Tracking und lädt nichts von fremden Servern. Nur wenn du die Diagnose einschaltest, sendet das Spiel technische Einträge.

## Schnellstart

1. Starte im Repo-Ordner einen lokalen Server: `python3 -m http.server 8000`.
2. Öffne `http://localhost:8000` im Browser.
3. Führe die Tests aus: `node tests/run.js --quick` (etwa 20 s) oder `node tests/run.js` (einige Minuten).
4. Versionen und Betrieb: `node tests/betrieb.js` (etwa 1 s).
5. Browsertests: `node tests/browser.js` (etwa 1 min, braucht `playwright` mit Chromium).

Achtung: Wenn du `index.html` direkt als Datei öffnest, startet das Spiel nicht. Der Browser lädt dann die Sprachkataloge nicht.

## Dokumentation

| Datei | Inhalt |
| --- | --- |
| [docs/README.md](docs/README.md) | Übersicht der Dokumente, offene Punkte |
| [docs/spiel.md](docs/spiel.md) | Regeln, Punkte, Bildschirme, Bedienung, Autopilot, Ton, Diagnose, Erfolge |
| [docs/architektur.md](docs/architektur.md) | Architektur nach arc42 |
| [CHANGELOG.md](CHANGELOG.md) | Änderungen je Version |
| [BEWEIS.md](BEWEIS.md) | Mathematische Beweise und ihre Grenzen |
| [tests/ERGEBNIS.md](tests/ERGEBNIS.md) | Letztes Testergebnis |
| [docs/schreibregeln.md](docs/schreibregeln.md) | Verweis auf die Schreibregeln aller TrueGames-Repos |
| [vendor/truegames-core/README.md](vendor/truegames-core/README.md) | Kopie der genutzten Module aus `truegames-core` |

## Lizenzen

© 2026 byoernn. Der Code und die eigenen Inhalte stehen unter der [GNU General Public License 3.0](LICENSE). Ausgenommen sind die Schriften:

Die Schriften Inter und Chakra Petch stehen unter der SIL Open Font License. Die Lizenztexte liegen in `fonts/OFL-*.txt`.
