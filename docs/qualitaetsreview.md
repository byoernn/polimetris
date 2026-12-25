# Qualitätsreview Polimetris 1.22.1

Stand: 25.12.2026. Vergleich: „TrueGames Qualitätsreview“ vom 23.12.2026.

**Kurzurteil:** Polimetris ist jetzt ein vollständiges Spiel mit eigenem Material, guter Steuerung und sicherem Spielstand. Für die Note 4 fehlen Ziele für jeden Tag, mehr Leben außerhalb der Partie und faire Partien mit Größe 6 bis 8.

**Einschränkung:** Diese Session hat den Umbau selbst gebaut und vergibt hier die Noten. Nur das Code-Review ist unabhängig. Die Noten sind Einschätzungen. Im Zweifel gilt die niedrigere Note.

**Stand der Umsetzung (Version 1.23.0):** Die Befunde 1 bis 4 und 6 bis 12 sind umgesetzt. Bei Befund 4 schlägt das Spiel das schmale Feld vor, Punkte für gut gefüllte Reihen gibt es nicht. Befund 5 ist zurückgezogen: Der Inhaber hat den Schriftzug absichtlich dezent gestaltet, damit er das Spiel nicht überlagert. Auf dem 4-fach gedrosselten Rechner dauern Bilder beim Bruch jetzt höchstens 100 bis 167 ms statt 300 bis 367 ms. Die Noten unten gelten für 1.22.1 und sind nicht neu vergeben.

## Noten

5 = herausragend, 4 = neben guten Handyspielen vorzeigbar, 3 = solide, 2 = Prototyp.

| Achse | vorher | jetzt | Beleg |
| --- | --- | --- | --- |
| Erster Eindruck | 2,5 | **3,5** | Startseite 1,1 statt 10 Bildschirmhöhen, 75 statt 873 Wörter. Ein Tipp bis zur Partie. Die Startseite bewegt sich nicht und zeigt kein Spielfeld. |
| Kernschleife | 3 | **3,5** | Halten und 3 Vorschau-Steine sind sichtbar, Mischung 4+5 ist da. Der Hinweis ist ab Werk an und nimmt die wichtigste Entscheidung ab. |
| Rückmeldung | 3 | **3,5** | Bruch je Material, Fallspur, Stoß, Vibration bei Fall und Abräumen, gestaltetes Ende. Keine Musik. |
| Motivation | 2,5 | **2,5** | Die Partie bleibt erhalten. Es gibt weiter kein Ziel für heute oder für nächste Woche. |
| Touch | 2,5 | **3,5** | Spielknöpfe mindestens 75 × 58 px, eigener Timer je Finger, Wischen und Tippen. Offen ist Befund 2 und der Test am Gerät. |
| Grafikqualität | 3 | **3,5** | Scharf und gefüllt, Steine als ganze Form. Startseite und Ergebnis fallen ab. |
| Grafikstil | 2,5 | **3,5** | Holz ist klar eigen. Glas ist einheitlich, aber näher an anderen Blockspielen. |
| Balancing | 2,5 | **3** | Die Mischung 4+5 und das schmale Feld helfen. Größe 7 und 8 im normalen Feld bleiben meist ohne Reihe. |
| **Schnitt** | **2,7** | **3,3** | Das Ziel 4 bei der Grafik ist noch nicht erreicht. |

## Stärken

- Das Abräumen ist weiter der beste Moment, jetzt mit Bruch passend zum Material.
- Partien werden nach jedem Stein gesichert und beim Laden streng geprüft.
- Die Regeln sind für alle Größen und die Mischung bewiesen.
- Alle 5 Befunde mit Schwere „hoch“ vom 23.12. sind bearbeitet. Größe 6 bis 8 ist nur teilweise gelöst.

## Befunde

„Geprüft“ heißt: von dieser Session selbst nachgestellt oder gemessen. „Review“ heißt: vom unabhängigen Code-Review gemeldet.

| Nr. | Schwere | Achse | Befund | Beleg | Vorschlag | Aufwand |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | hoch | Motivation | Ein unspielbares eigenes Feld (zum Beispiel Breite 1) löscht die gesicherte Partie und zählt eine Partie mehr. | `game.js:446`, geprüft | Ohne spielbares Feld keine Partie anlegen | S |
| 2 | mittel | Touch | Landet der Stein während eines schnellen Wischs, kann der Sofort-Fall den nächsten Stein treffen. | `game.js:505`, Review. Eigene Probe: 0 von 6 Versuchen | Wisch an den Stein binden, bei dem er begann | S |
| 3 | mittel | Motivation | Kein Ziel für heute oder nächste Woche. | `docs/spiel.md`, Kapitel 8 | Tagespartie mit festem Startwert, Serie und Ziele je Größe | M |
| 4 | mittel | Balancing | Größe 7 und 8 im normalen Feld: 26 und 30 von 40 Partien ohne Reihe (einfacher Bot). | Simulation unten | Schmales Feld bei Größe 6 bis 8 empfehlen, Punkte für gut gefüllte Reihen | S bis M |
| 5 | keiner | Rückmeldung | Zurückgezogen: „Dreifach! +900“ ist absichtlich zu 50 bis 85 % deckend. | Entscheidung des Inhabers | keine Änderung | – |
| 6 | mittel | Kernschleife | Der Hinweis ist ab Werk an. In der Pause gibt es keinen Schalter dafür. | Bilder, `game.js:49` | Nur in den ersten Partien zeigen, Schalter in der Pause | S |
| 7 | mittel | Motivation | Wer den Hinweis vor der ersten Partie ausschaltet, bekommt „Level 5 ohne Hinweis“ für diese Partie trotzdem nicht. | `game.js:84`, geprüft | Beim Start der Partie neu setzen | S |
| 8 | mittel | Grafik | Auf einem 4-fach gedrosselten Rechner dauern einzelne Bilder beim Bruch 300 bis 370 ms, beim Landen mit Größe 8 bis 280 ms. | Messung und Review | Nur Geändertes neu zeichnen, weniger Bruchstücke bei langsamen Geräten | M |
| 9 | mittel | Touch | Spielknöpfe reagieren nicht auf Enter oder Hilfstechnik. | `game.js:492`, Review | `click` ergänzen | S |
| 10 | niedrig | Rückmeldung | Text „1 faire Tausche“ ist falsch. | `i18n/de.json:72`, geprüft | „Faire Tausche: 1“ | S |
| 11 | niedrig | Erster Eindruck | Die Erklärung zum Autopiloten steht offen auf der Startseite. | Bild | Ins Labor verschieben | S |
| 12 | niedrig | Betrieb | Zwei Tabs überschreiben den Fortschritt; beschädigte Bestwerte blockieren den Start; große eigene Felder rechnen jedes Mal neu (16 s bei 30 × 60, Größe 8); Pause und Ende ohne Ansage; H oder A beim Abräumen wirft einen Fehler; Esc startet auf der Startseite. | `game.js:341`, `:285`, `:378`, `:461`, `:485`, `index.html:219`, Review | Einzeln beheben | je S, Rechnen M |

## Messungen

- Start bis „spielbar“: 0,3 bis 0,4 s ohne Netzverzögerung. Live-Antwort des Servers: 0,14 bis 0,38 s (3 Abrufe).
- Bilder pro Sekunde in einer ganzen Partie: 60, längstes Bild 50 ms. Alle Werte stammen aus einem Browser ohne Grafikkarte und sind nur Richtwerte.
- Gespielt mit Touch-Ereignissen: Größe 4 (51 Steine, 13 Reihen) und Mischung 4+5 (39 Steine, 7 Reihen) bis zum Ende, dazu gesetzte Spielstände mit 95 Reihen für Größe 4 und 8. Ein Skript hat gespielt, kein Mensch.

### Simulation

Feste Startwerte, 40 Partien je Zeile, einfacher Bot mit Zufallsfehler, ohne Halten und ohne Fairen Beutel. In Klammern steht der Bereich, in dem 80 % der Partien liegen.

| Größe | Feld | Steine | Reihen | Partien ohne Reihe |
| --- | --- | --- | --- | --- |
| 4 | normal | 44 (37 bis 64) | 5 (2 bis 12) | 1 |
| 4+5 | normal | 47 (39 bis 57) | 3 (1 bis 6) | 3 |
| 5 | normal | 44 (30 bis 52) | 3 (0 bis 5) | 9 |
| 6 | normal | 40 (33 bis 53) | 1 (0 bis 3) | 15 |
| 6 | schmal | 22 (15 bis 28) | 4 (1 bis 8) | 3 |
| 7 | normal | 39 (34 bis 45) | 0 (0 bis 1) | 26 |
| 7 | schmal | 20 (15 bis 28) | 2 (0 bis 6) | 14 |
| 8 | normal | 43 (34 bis 49) | 0 (0 bis 1) | 30 |
| 8 | schmal | 19 (15 bis 24) | 1 (0 bis 2) | 19 |

- Zufälliger Bot, 40 Partien je Größe: im Median 0 Reihen bei jeder Größe.
- Starker Bot, 12 Partien: Größe 4 erreicht immer die Grenze von 400 Steinen, die Mischung 141 Steine und 37 Reihen, Größe 5 101 Steine und 24 Reihen.
- Starker Bot, Größe 6 (8 Partien): 5 Reihen. Größe 8 (5 Partien): 1 Reihe.
- Die Mischung liegt beim starken Bot zwischen 4 und 5. Beim einfachen Bot überschneiden sich die Bereiche mit Größe 5 deutlich.
- Die Zahlen vom 23.12. stammen von einem anderen Bot und sind nicht direkt vergleichbar.

## Vergleich mit anderen Spielen

Grundlage sind Store-Texte. Die Spiele wurden nicht selbst gespielt.

- **Tetris:** tägliche Aufgaben mit Belohnung, kurzer Modus „Quick Play“, eigene Themen und Hintergründe ([App Store](https://apps.apple.com/app/tetris/id1491074310)). Polimetris hat Designs, aber keine Tagesaufgabe und keinen kurzen Modus.
- **Block Blast!:** Abenteuermodus mit Leveln, tägliche Aufgaben, Kombos, offline spielbar ([App Store](https://apps.apple.com/us/app/block-blast/id1617391485)). Polimetris hat Kombos und Offline-Betrieb, aber keine Level.
- **Pentix Nova:** Steine aus 5 Zellen, Endlosspiel und Kampagne ([App Store](https://apps.apple.com/us/app/pentix-nova/id1511997699)). Polimetris hat mehr Größen, aber keine Kampagne.

## Die 3 wirksamsten Maßnahmen

1. **Tagespartie und Ziele** (Befund 3, M): größter Hebel, einzige Achse ohne Fortschritt.
2. **Fehler und Bedienung** (Befunde 1, 2, 6, 7, 10, 11, je S): schnell und sofort spürbar.
3. **Lebende Startseite und gestaltetes Ergebnis** (M): Spielfeld im Hintergrund, Bestwert-Feier im Material des Designs. Das ist der Weg zur Grafiknote 4.

| Achse | Was für die 4 fehlt |
| --- | --- |
| Erster Eindruck | bewegtes Spielfeld auf der Startseite, geführte erste Partie |
| Kernschleife | Hinweis nur am Anfang |
| Rückmeldung | Hörtest am Gerät |
| Motivation | Tagespartie, Serie, Ziele je Größe (für die 3 reicht die Tagespartie) |
| Touch | Befund 2, Test am Gerät |
| Grafik | Startseite und Ergebnis auf dem Niveau der Steine |
| Balancing | Größe 7 und 8 mit Reihen in den meisten Partien |

## Nicht geprüft

- Klang, Vibration, Gefühl und Bildrate auf einem echten Handy
- TrueGames-App, Safari, Firefox, Screenreader
- Partien von echten Menschen; Bots zeigen nicht, ob es Spaß macht

## Entscheidungen des Inhabers (25.12.2026)

1. Der Hinweis ist nur in den ersten 3 Partien ab Werk an.
2. Der Schriftzug bleibt dezent.
3. Größe 7 und 8 bleiben schwer, das Spiel schlägt das schmale Feld vor.
4. Die Diagnose sendet die Zahl der gesetzten Steine nicht mehr.
