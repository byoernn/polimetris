# Changelog

Stand: 25.12.2026. Die Versionen folgen Semantic Versioning. Ältere Versionen stehen in der Git-Historie.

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
