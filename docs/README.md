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
- [ ] Polimetris hat jetzt einen Cloudflare Worker (`polimetris.byoernn.workers.dev`). Er liefert nur Dateien aus. Vorschlag: Der Inhaber entscheidet, ob er die Route `/api/v1/diag` mit Service Binding `DIAG` bekommt. Dann sendet das Spiel die Diagnose alle 10 s selbst.
- [ ] Die Klänge sind nur technisch geprüft (keine Fehler, richtige Auslösung). Ein Hörtest auf echten Geräten fehlt.
- [ ] In `index.html` stehen deutsche Ersatztexte in den Elementen mit `data-i`. Sie sind nur bis zum Laden der Kataloge sichtbar, dazu `<title>` und die Beschreibung für Suchmaschinen. Vorschlag: so lassen, weil die Seite sonst beim Laden leer ist.
