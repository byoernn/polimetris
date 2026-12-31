# Changelog

Stand: 31.12.2026. Die Versionen folgen Semantic Versioning. Ältere Versionen stehen in der Git-Historie.

## 1.24.3 (31.12.2026)

- Behoben: Mit zwei offenen Fenstern konnte ein altes Fenster eine laufende Partie mit seinem älteren Stand überschreiben oder löschen. Jetzt übernimmt das Fenster die neuere Partie und sagt es.

## 1.24.2 (28.12.2026)

- Kopie des Kerns auf `truegames-core` 0.14.0 angehoben.

## 1.24.1 (26.12.2026)

- „Zurück“ in einer laufenden Partie pausiert zuerst. Erst das nächste „Zurück“ führt zur Startseite.

## 1.24.0 (26.12.2026)

- Spielstand als Datei sichern und laden, in den Einstellungen. So ziehen Fortschritt, Bestwerte und offene Partien auf ein neues Handy um.
- Die Zurück-Taste nutzt jetzt die gemeinsame Navigation aus `truegames-core` 0.13.1. Das Verhalten bleibt gleich.
- Eine GitHub-Action legt zu jeder Version Tag und Release an.

## 1.23.4 (26.12.2026)

- Die Zurück-Taste führt im Menü nicht mehr ins Labor oder zu den Erfolgen. Sie verlässt das Spiel, in der TrueGames-App nach einer Frage.

## 1.23.3 (25.12.2026)

- Ein Wisch nach unten lässt den Stein zuverlässiger fallen: Die Schwelle ist etwas niedriger, und das Tempo am Ende der Bewegung zählt mit.

## 1.23.2 (25.12.2026)

- Der Schutz beim Update nutzt jetzt die gemeinsame Vorlage aus `truegames-core` 0.11.0. Am Spiel ändert sich nichts.

## 1.23.1 (25.12.2026)

- Updates kommen immer vollständig an. Vorher konnte ein Gerät kurz nach einer Veröffentlichung alte und neue Dateien gemischt speichern.

## 1.23.0 (25.12.2026)

- Tagespartie: jeden Tag 50 Steine in fester Folge, für alle gleich, mit bestem Ergebnis des Tages und Serie.
- 3 Sterne je Größe für 1, 4 und 10 Reihen in einer Partie, 3 neue Erfolge.
- Startseite mit fallenden Steinen, Ergebnis mit Punkten aus Steinen im gewählten Design.
- Der Hinweis ist ohne eigene Wahl nur in den ersten 3 Partien an. Neuer Schalter in der Pause.
- Nach einer schwachen Partie mit Größe 6 bis 8 schlägt das Spiel das schmale Feld vor.
- Ein unspielbares eigenes Feld löscht die gesicherte Partie nicht mehr.
- Ein Wisch trifft nicht mehr den nächsten Stein. Spielknöpfe reagieren auf Enter und Hilfstechnik.
- Weitere Fehler behoben: „Level 5 ohne Hinweis“ in der ersten Partie, Fortschritt bei 2 Tabs, Start mit beschädigten Daten, Taste H beim Abräumen, Esc auf der Startseite.
- Abräumen und Landen zeichnen schneller. Eigene Felder rechnen nach dem Neuladen nicht neu.
- Die Diagnose sendet die Zahl der Steine nicht mehr.

## 1.22.1 (25.12.2026)

- Neues App-Icon, Cover und 5 neue Katalogbilder mit den Designs Glas, Holz und Klassisch.
- `tools/media.js` erzeugt Icons und Katalogbilder aus dem echten Spiel.
- Startbildschirm der installierten App in der Farbe des Designs Glas.

## 1.22.0 (25.12.2026)

- Neue Auswahl „4+5“: Tetrominos und Pentominos gemischt, 25 Steine im Feld 12 × 24, mit eigenem Bestwert.
- `BEWEIS.md`: Satz 4 bis 6 gelten jetzt für jede Größenmenge. Satz 5 nennt die Bedingung an die freie Höhe genau und beweist die Erreichbarkeit.
- Knöpfe reagieren jetzt auch direkt nach einem schnellen Wisch. Chromium hatte den ersten Tipp danach verschluckt.
- 41 neue Prüfungen, auch für die Mischung 5+6, die nicht im Spiel ist.

## 1.21.0 (25.12.2026)

- Das Design „Bleiglas“ heißt jetzt „Glas“ und zeigt massive Glasblöcke ohne Bleiruten.
- Beim Abräumen bekommt Glas Risse und zerspringt in Scherben. Holz zersplittert. Beide haben einen eigenen Bruchklang.

## 1.20.0 (25.12.2026)

- 3 Designs in den Einstellungen: Bleiglas, Holz und Klassisch. Bleiglas ist der Standard.
- In Bleiglas und Holz ist jeder Stein eine durchgehende Form. Der Hintergrund ändert sich mit dem Level.
- Schacht mit Rahmen, deutlicheres Raster, Hinweis und Schatten als geschlossene Umrisse.
- Fallspur, Stoß und Vibration beim Sofort-Fall, Feuerwerk bei neuem Bestwert, das Feld wird am Ende dunkel.

## 1.19.0 (24.12.2026)

- Das Spiel startet auch bei hängendem Netz sofort aus dem Cache.
- Eine neue Version meldet sich auf der Startseite und wechselt nie mitten in der Partie.
- Content-Security-Policy, dafür liegt das Skript jetzt in `game.js`.
- Ein Fehler beim Zeichnen hält das Spiel nicht mehr an.

## 1.18.0 (24.12.2026)

- Startseite mit Größe, Bestwert und „Spielen“; Erfolge und Labor als eigene Ansichten.
- Schmales Feld als Wahl für alle Größen.

## 1.17.0 (24.12.2026)

- Gehaltener Stein und 3 Vorschau-Steine im Vollbild sichtbar, Spiegeltaste auf Touch.
- Anlauf und Wiederholung der Tasten, ein Timer je Finger, Landeverzögerung ab Bodenkontakt.

## 1.16.0 (23.12.2026)

- Die laufende Partie wird gesichert und lässt sich fortsetzen.
- Datenschutztext zur Diagnose richtiggestellt.
