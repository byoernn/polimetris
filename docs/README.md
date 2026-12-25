# Dokumentation

Stand: 25.12.2026

| Datei | Inhalt |
| --- | --- |
| [spiel.md](spiel.md) | Regeln, Punkte, Bildschirme, Bedienung, Autopilot, Ton, Diagnose, Erfolge |
| [architektur.md](architektur.md) | Architektur nach arc42, 12 Kapitel |
| [../BEWEIS.md](../BEWEIS.md) | Mathematische Beweise (Sätze 1 bis 10) und ihre Grenzen |
| [../tests/ERGEBNIS.md](../tests/ERGEBNIS.md) | Letztes Testergebnis, von `tests/run.js` erzeugt |
| [vorschlag-modi.md](vorschlag-modi.md) | Vorschlag: Mischmodus aus Größe 4 und 5 |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [ ] Die Größen 6 bis 8 sind sehr schwer. In der Simulation erreicht der Autopilot bei Größe 8 eine Fülleffizienz von 4,5 %, bei Größe 4 von 99,8 %. Das schmale Feld hilft, siehe [spiel.md](spiel.md). Vorschlag: beobachten, wie Spielende damit umgehen. Eine Gewichtung im Beutel darf es nicht geben, weil alle Größen demselben Regelwerk folgen müssen.
- [ ] GitHub Pages abschalten (Entscheidung vom 25.12.2026). Das geht nur in den Einstellungen des Repos. Danach die Zeilen zu GitHub Pages in [architektur.md](architektur.md) entfernen.
- [ ] App-Icon und Katalogbilder zeigen noch den klassischen Look.
- [ ] Der Mischmodus ist nur ausgearbeitet. Der Inhaber entscheidet, siehe [vorschlag-modi.md](vorschlag-modi.md).
- [ ] Die Klänge sind nur technisch geprüft (keine Fehler, richtige Auslösung). Ein Hörtest auf echten Geräten fehlt.
- [ ] In `index.html` stehen deutsche Ersatztexte in den Elementen mit `data-i`. Sie sind nur bis zum Laden der Kataloge sichtbar, dazu `<title>` und die Beschreibung für Suchmaschinen. Vorschlag: so lassen, weil die Seite sonst beim Laden leer ist.
