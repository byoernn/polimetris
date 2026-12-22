# Dokumentation

Stand: 22.12.2026

| Datei | Inhalt |
| --- | --- |
| [spiel.md](spiel.md) | Regeln, Punkte, Bildschirme, Bedienung, Autopilot, Ton, Erfolge |
| [architektur.md](architektur.md) | Architektur nach arc42, 12 Kapitel |
| [../BEWEIS.md](../BEWEIS.md) | Mathematische Beweise (Sätze 1 bis 10) und ihre Grenzen |
| [../tests/ERGEBNIS.md](../tests/ERGEBNIS.md) | Letztes Testergebnis, von `tests/run.js` erzeugt |
| [schreibregeln.md](schreibregeln.md) | Verweis auf die Schreibregeln aller TrueGames-Repos |

## Offene Punkte

- [ ] Kommentare im Code sind Englisch. Die Schreibregeln verlangen Deutsch. Vorschlag: beim nächsten größeren Umbau übersetzen.
- [ ] Die Texte für Spielende stehen in der Tabelle `I18N` in `index.html`. Die Schreibregeln verlangen Sprachkataloge `de.json` und `en.json`. Vorschlag: Tabelle in zwei Dateien auslagern und beim Start laden.
- [ ] Die Größen 6 bis 8 sind sehr schwer. In der Simulation erreicht der Autopilot bei Größe 8 eine Fülleffizienz von 4,5 %, bei Größe 4 von 99,8 %. Vorschlag: beobachten, wie Spielende damit umgehen. Eine Gewichtung im Beutel darf es nicht geben, weil alle Größen demselben Regelwerk folgen müssen.
- [ ] Die Klänge sind nur technisch geprüft (keine Fehler, richtige Auslösung). Ein Hörtest auf echten Geräten fehlt.
