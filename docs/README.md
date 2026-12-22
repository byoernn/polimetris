# Dokumentation

Stand: 22.12.2026

| Datei | Inhalt |
| --- | --- |
| [spiel.md](spiel.md) | Regeln, Punkte, Bildschirme, Bedienung, Autopilot, Ton, Diagnose, Erfolge |
| [architektur.md](architektur.md) | Architektur nach arc42, 12 Kapitel |
| [../BEWEIS.md](../BEWEIS.md) | Mathematische Beweise (Sätze 1 bis 10) und ihre Grenzen |
| [../tests/ERGEBNIS.md](../tests/ERGEBNIS.md) | Letztes Testergebnis, von `tests/run.js` erzeugt |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [ ] Die Größen 6 bis 8 sind sehr schwer. In der Simulation erreicht der Autopilot bei Größe 8 eine Fülleffizienz von 4,5 %, bei Größe 4 von 99,8 %. Vorschlag: beobachten, wie Spielende damit umgehen. Eine Gewichtung im Beutel darf es nicht geben, weil alle Größen demselben Regelwerk folgen müssen.
- [ ] Der Worker `polimetris` ist noch nicht auf Cloudflare installiert. `wrangler deploy` scheitert aus Cloud-Sessions beim Datei-Upload (401), weil der Proxy den Authorization-Header ersetzt.
- [ ] Der Collector `truegames-diag` muss `polimetris` in `SERVICES` führen (`truegames-core/diag/wrangler.toml`) und neu installiert werden.
- [ ] Die Klänge sind nur technisch geprüft (keine Fehler, richtige Auslösung). Ein Hörtest auf echten Geräten fehlt.
- [ ] In `index.html` stehen deutsche Ersatztexte in den Elementen mit `data-i`. Sie sind nur bis zum Laden der Kataloge sichtbar, dazu `<title>` und die Beschreibung für Suchmaschinen. Vorschlag: so lassen, weil die Seite sonst beim Laden leer ist.
