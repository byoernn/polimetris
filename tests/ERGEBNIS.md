# Testergebnis

Erzeugt von `node tests/run.js` am 2026-12-25. Die Sätze stehen in [BEWEIS.md](../BEWEIS.md).

**208 von 208 Prüfungen bestanden.**

## Satz 3: Anzahlen

- ✅ n = 1 (frei 1, einseitig 1, fest 1)
- ✅ n = 1: Spielsatz frei hat 1 Steine
- ✅ n = 2 (frei 1, einseitig 1, fest 2)
- ✅ n = 2: Spielsatz frei hat 1 Steine
- ✅ n = 3 (frei 2, einseitig 2, fest 6)
- ✅ n = 3: Spielsatz frei hat 2 Steine
- ✅ n = 4 (frei 5, einseitig 7, fest 19)
- ✅ n = 4: Spielsatz frei hat 5 Steine
- ✅ n = 5 (frei 12, einseitig 18, fest 63)
- ✅ n = 5: Spielsatz frei hat 12 Steine
- ✅ n = 6 (frei 35, einseitig 60, fest 216)
- ✅ n = 6: Spielsatz frei hat 35 Steine
- ✅ n = 7 (frei 108, einseitig 196, fest 760)
- ✅ n = 7: Spielsatz frei hat 108 Steine
- ✅ n = 8 (frei 369, einseitig 704, fest 2725)
- ✅ n = 8: Spielsatz frei hat 369 Steine
- ✅ n = 9 (frei 1285, einseitig 2500, fest 9910)
- ✅ n = 9: Spielsatz frei hat 1285 Steine
- ✅ n = 10 (frei 4655, einseitig 9189, fest 36446)
- ✅ n = 10: Spielsatz frei hat 4655 Steine

## Unabhängige Zählung

- ✅ Redelmeier n = 1: 1 feste Formen
- ✅ Redelmeier n = 2: 2 feste Formen
- ✅ Redelmeier n = 3: 6 feste Formen
- ✅ Redelmeier n = 4: 19 feste Formen
- ✅ Redelmeier n = 5: 63 feste Formen
- ✅ Redelmeier n = 6: 216 feste Formen
- ✅ Redelmeier n = 7: 760 feste Formen
- ✅ Redelmeier n = 8: 2725 feste Formen
- ✅ Redelmeier n = 9: 9910 feste Formen
- ✅ Redelmeier n = 10: 36446 feste Formen
- ✅ n = 8: gleiche 369 Klassen wie die Erzeugung (369 Klassen, 388 ms)

## Satz 1: Erzeugung

- ✅ n = 1: alle Formen zusammenhängend, normiert, 1 Zellen
- ✅ n = 1: keine zwei Formen äquivalent
- ✅ n = 2: alle Formen zusammenhängend, normiert, 2 Zellen
- ✅ n = 2: keine zwei Formen äquivalent
- ✅ n = 3: alle Formen zusammenhängend, normiert, 3 Zellen
- ✅ n = 3: keine zwei Formen äquivalent
- ✅ n = 4: alle Formen zusammenhängend, normiert, 4 Zellen
- ✅ n = 4: keine zwei Formen äquivalent
- ✅ n = 5: alle Formen zusammenhängend, normiert, 5 Zellen
- ✅ n = 5: keine zwei Formen äquivalent
- ✅ n = 6: alle Formen zusammenhängend, normiert, 6 Zellen
- ✅ n = 6: keine zwei Formen äquivalent
- ✅ n = 7: alle Formen zusammenhängend, normiert, 7 Zellen
- ✅ n = 7: keine zwei Formen äquivalent
- ✅ n = 8: alle Formen zusammenhängend, normiert, 8 Zellen
- ✅ n = 8: keine zwei Formen äquivalent

## Satz 2: Matrix-Hash

- ✅ n = 1: Hash lässt sich eindeutig zurückrechnen (8 Lagen)
- ✅ n = 2: Hash lässt sich eindeutig zurückrechnen (8 Lagen)
- ✅ n = 3: Hash lässt sich eindeutig zurückrechnen (16 Lagen)
- ✅ n = 4: Hash lässt sich eindeutig zurückrechnen (40 Lagen)
- ✅ n = 5: Hash lässt sich eindeutig zurückrechnen (96 Lagen)
- ✅ n = 6: Hash lässt sich eindeutig zurückrechnen (280 Lagen)
- ✅ n = 7: Hash lässt sich eindeutig zurückrechnen (864 Lagen)
- ✅ n = 8: Hash lässt sich eindeutig zurückrechnen (2952 Lagen)
- ✅ Zufallstest: gleicher Schlüssel unter Verschiebung, Drehung, Spiegelung (3000 Fälle)
- ✅ Spiegelbild hat genau dann denselben einseitigen Schlüssel, wenn die Form achsensymmetrisch ist

## Satz 4: Reihen-Garantie

- ✅ einseitig, n = 4, Feld 10 × 20: 10 senkrechte Striche löschen 4 Reihen, Feld danach leer
- ✅ einseitig, n = 5, Feld 12 × 24: 12 senkrechte Striche löschen 5 Reihen, Feld danach leer
- ✅ einseitig, n = 6, Feld 14 × 28: 14 senkrechte Striche löschen 6 Reihen, Feld danach leer
- ✅ einseitig, n = 7, Feld 16 × 32: 16 senkrechte Striche löschen 7 Reihen, Feld danach leer
- ✅ einseitig, n = 8, Feld 18 × 36: 18 senkrechte Striche löschen 8 Reihen, Feld danach leer
- ✅ frei, n = 4, Feld 10 × 20: 10 senkrechte Striche löschen 4 Reihen, Feld danach leer
- ✅ frei, n = 5, Feld 12 × 24: 12 senkrechte Striche löschen 5 Reihen, Feld danach leer
- ✅ frei, n = 6, Feld 14 × 28: 14 senkrechte Striche löschen 6 Reihen, Feld danach leer
- ✅ frei, n = 7, Feld 16 × 32: 16 senkrechte Striche löschen 7 Reihen, Feld danach leer
- ✅ frei, n = 8, Feld 18 × 36: 18 senkrechte Striche löschen 8 Reihen, Feld danach leer
- ✅ einseitig, 4+5, Feld 12 × 24: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ einseitig, 4+5, Feld 6 × 24: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ frei, 4+5, Feld 12 × 24: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ frei, 4+5, Feld 6 × 24: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ einseitig, 5+6, Feld 14 × 28: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ einseitig, 5+6, Feld 7 × 28: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ frei, 5+6, Feld 14 × 28: jeder gerade Stein füllt allein seine Reihen, Feld danach leer
- ✅ frei, 5+6, Feld 7 × 28: jeder gerade Stein füllt allein seine Reihen, Feld danach leer

## Satz 5: Säulen-Lemma

- ✅ einseitig, n = 4: 40 zufällige Profile (Höhen ≡ c mod 4) restlos abgeräumt, 204 Reihen
- ✅ einseitig, n = 5: 40 zufällige Profile (Höhen ≡ c mod 5) restlos abgeräumt, 265 Reihen
- ✅ einseitig, n = 6: 40 zufällige Profile (Höhen ≡ c mod 6) restlos abgeräumt, 300 Reihen
- ✅ einseitig, n = 7: 40 zufällige Profile (Höhen ≡ c mod 7) restlos abgeräumt, 343 Reihen
- ✅ einseitig, n = 8: 40 zufällige Profile (Höhen ≡ c mod 8) restlos abgeräumt, 392 Reihen
- ✅ frei, n = 4: 40 zufällige Profile (Höhen ≡ c mod 4) restlos abgeräumt, 204 Reihen
- ✅ frei, n = 5: 40 zufällige Profile (Höhen ≡ c mod 5) restlos abgeräumt, 265 Reihen
- ✅ frei, n = 6: 40 zufällige Profile (Höhen ≡ c mod 6) restlos abgeräumt, 300 Reihen
- ✅ frei, n = 7: 40 zufällige Profile (Höhen ≡ c mod 7) restlos abgeräumt, 343 Reihen
- ✅ frei, n = 8: 40 zufällige Profile (Höhen ≡ c mod 8) restlos abgeräumt, 392 Reihen
- ✅ Hilfssatz: Summen aus 4 und 5 erreichen jede Zahl ab 12, 11 nicht (1,2,3,6,7,11)
- ✅ einseitig, Größen 4: V5′ gilt in Höhe 10 für Breite 10 und 5
- ✅ frei, Größen 4: V5′ gilt in Höhe 10 für Breite 10 und 5
- ✅ einseitig, Größen 5: V5′ gilt in Höhe 12 für Breite 12 und 6
- ✅ frei, Größen 5: V5′ gilt in Höhe 12 für Breite 12 und 6
- ✅ einseitig, Größen 6: V5′ gilt in Höhe 14 für Breite 14 und 7
- ✅ frei, Größen 6: V5′ gilt in Höhe 14 für Breite 14 und 7
- ✅ einseitig, Größen 7: V5′ gilt in Höhe 16 für Breite 16 und 8
- ✅ frei, Größen 7: V5′ gilt in Höhe 16 für Breite 16 und 8
- ✅ einseitig, Größen 8: V5′ gilt in Höhe 18 für Breite 18 und 9
- ✅ frei, Größen 8: V5′ gilt in Höhe 18 für Breite 18 und 9
- ✅ einseitig, Größen 4+5: V5′ gilt in Höhe 12 für Breite 12 und 6
- ✅ frei, Größen 4+5: V5′ gilt in Höhe 12 für Breite 12 und 6
- ✅ einseitig, 4+5, Feld 12 × 24: 40 beliebige lückenlose Profile bis Höhe 12 restlos abgeräumt, 1665 Steine, nie höher als max(M, 5)
- ✅ einseitig, 4+5, Feld 6 × 24: 40 beliebige lückenlose Profile bis Höhe 12 restlos abgeräumt, 660 Steine, nie höher als max(M, 5)
- ✅ frei, 4+5, Feld 12 × 24: 40 beliebige lückenlose Profile bis Höhe 12 restlos abgeräumt, 1665 Steine, nie höher als max(M, 5)
- ✅ frei, 4+5, Feld 6 × 24: 40 beliebige lückenlose Profile bis Höhe 12 restlos abgeräumt, 660 Steine, nie höher als max(M, 5)
- ✅ einseitig, 5+6, Feld 14 × 28: 40 beliebige lückenlose Profile bis Höhe 14 restlos abgeräumt, 2296 Steine, nie höher als max(M, 6)
- ✅ einseitig, 5+6, Feld 7 × 28: 40 beliebige lückenlose Profile bis Höhe 14 restlos abgeräumt, 941 Steine, nie höher als max(M, 6)
- ✅ frei, 5+6, Feld 14 × 28: 40 beliebige lückenlose Profile bis Höhe 14 restlos abgeräumt, 2296 Steine, nie höher als max(M, 6)
- ✅ frei, 5+6, Feld 7 × 28: 40 beliebige lückenlose Profile bis Höhe 14 restlos abgeräumt, 941 Steine, nie höher als max(M, 6)

## Mischung

- ✅ einseitig, 4+5: 25 Steine sind genau die Vereinigung der einzelnen Größen
- ✅ frei, 4+5: 17 Steine sind genau die Vereinigung der einzelnen Größen
- ✅ einseitig, 5+6: 78 Steine sind genau die Vereinigung der einzelnen Größen
- ✅ frei, 5+6: 47 Steine sind genau die Vereinigung der einzelnen Größen

## Statische Daten

- ✅ n = 4: 5 gespeicherte freie Formen gleich der Erzeugung
- ✅ n = 5: 12 gespeicherte freie Formen gleich der Erzeugung
- ✅ n = 6: 35 gespeicherte freie Formen gleich der Erzeugung
- ✅ n = 7: 108 gespeicherte freie Formen gleich der Erzeugung
- ✅ n = 8: 369 gespeicherte freie Formen gleich der Erzeugung
- ✅ einseitig, n = 4: data.js gleich der Neuberechnung im Standardfeld
- ✅ einseitig, n = 5: data.js gleich der Neuberechnung im Standardfeld
- ✅ einseitig, n = 6: data.js gleich der Neuberechnung im Standardfeld
- ✅ einseitig, n = 7: data.js gleich der Neuberechnung im Standardfeld
- ✅ einseitig, n = 8: data.js gleich der Neuberechnung im Standardfeld
- ✅ einseitig, n = 4+5: data.js gleich der Neuberechnung im Standardfeld
- ✅ frei, n = 4: data.js gleich der Neuberechnung im Standardfeld
- ✅ frei, n = 5: data.js gleich der Neuberechnung im Standardfeld
- ✅ frei, n = 6: data.js gleich der Neuberechnung im Standardfeld
- ✅ frei, n = 7: data.js gleich der Neuberechnung im Standardfeld
- ✅ frei, n = 8: data.js gleich der Neuberechnung im Standardfeld
- ✅ frei, n = 4+5: data.js gleich der Neuberechnung im Standardfeld
- ✅ Spielstart aus data.js für n = 4..8 und 4+5, beide Modi: gleiche Steine, Prüfung ohne Suche (497 ms für alle zusammen)

## Vorberechnung

- ✅ einseitig, n = 4: Standardfeld 10 × 20 spielbar (4417 Zustände, 7 ms)
- ✅ einseitig, n = 4: Breite 3 < Ausdehnung wird abgelehnt
- ✅ einseitig, n = 4: Höhe 9 wird abgelehnt
- ✅ einseitig, n = 5: Standardfeld 12 × 24 spielbar (16142 Zustände, 30 ms)
- ✅ einseitig, n = 5: Breite 4 < Ausdehnung wird abgelehnt
- ✅ einseitig, n = 5: Höhe 11 wird abgelehnt
- ✅ einseitig, n = 6: Standardfeld 14 × 28 spielbar (72063 Zustände, 146 ms)
- ✅ einseitig, n = 6: Breite 5 < Ausdehnung wird abgelehnt
- ✅ einseitig, n = 6: Höhe 13 wird abgelehnt
- ✅ einseitig, n = 7: Standardfeld 16 × 32 spielbar (306765 Zustände, 722 ms)
- ✅ einseitig, n = 7: Breite 6 < Ausdehnung wird abgelehnt
- ✅ einseitig, n = 7: Höhe 15 wird abgelehnt
- ✅ einseitig, n = 8: Standardfeld 18 × 36 spielbar (1392846 Zustände, 3555 ms)
- ✅ einseitig, n = 8: Breite 7 < Ausdehnung wird abgelehnt
- ✅ einseitig, n = 8: Höhe 17 wird abgelehnt
- ✅ einseitig, n = 4+5: Standardfeld 12 × 24 spielbar (22775 Zustände, 43 ms)
- ✅ einseitig, n = 4+5: Breite 4 < Ausdehnung wird abgelehnt
- ✅ einseitig, n = 4+5: Höhe 11 wird abgelehnt
- ✅ frei, n = 4: Standardfeld 10 × 20 spielbar (6354 Zustände, 15 ms)
- ✅ frei, n = 4: Breite 3 < Ausdehnung wird abgelehnt
- ✅ frei, n = 4: Höhe 9 wird abgelehnt
- ✅ frei, n = 5: Standardfeld 12 × 24 spielbar (21508 Zustände, 54 ms)
- ✅ frei, n = 5: Breite 4 < Ausdehnung wird abgelehnt
- ✅ frei, n = 5: Höhe 11 wird abgelehnt
- ✅ frei, n = 6: Standardfeld 14 × 28 spielbar (84356 Zustände, 228 ms)
- ✅ frei, n = 6: Breite 5 < Ausdehnung wird abgelehnt
- ✅ frei, n = 6: Höhe 13 wird abgelehnt
- ✅ frei, n = 7: Standardfeld 16 × 32 spielbar (338294 Zustände, 1014 ms)
- ✅ frei, n = 7: Breite 6 < Ausdehnung wird abgelehnt
- ✅ frei, n = 7: Höhe 15 wird abgelehnt
- ✅ frei, n = 8: Standardfeld 18 × 36 spielbar (1461578 Zustände, 5009 ms)
- ✅ frei, n = 8: Breite 7 < Ausdehnung wird abgelehnt
- ✅ frei, n = 8: Höhe 17 wird abgelehnt
- ✅ frei, n = 4+5: Standardfeld 12 × 24 spielbar (31038 Zustände, 74 ms)
- ✅ frei, n = 4+5: Breite 4 < Ausdehnung wird abgelehnt
- ✅ frei, n = 4+5: Höhe 11 wird abgelehnt

## Pfadsuche

- ✅ Pentominos frei auf unebenem Feld: 996 Wege bestehen nur aus gültigen Einzelzügen

## Satz 9: Drehen

- ✅ Tetromino I: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ Tetromino J: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ Tetromino L: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ Tetromino S: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ Tetromino T: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ Tetromino Z: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ Tetromino O: Startlage und alle 4 Drehlagen wie im Tetris-SRS
- ✅ einseitig, n = 4: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ einseitig, n = 4: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ einseitig, n = 5: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ einseitig, n = 5: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ einseitig, n = 6: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ einseitig, n = 6: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ einseitig, n = 7: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ einseitig, n = 7: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ einseitig, n = 8: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ einseitig, n = 8: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ frei, n = 4: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ frei, n = 4: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ frei, n = 5: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ frei, n = 5: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ frei, n = 6: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ frei, n = 6: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ frei, n = 7: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ frei, n = 7: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)
- ✅ frei, n = 8: viermal drehen (rechts wie links) ergibt exakt die Ausgangslage
- ✅ frei, n = 8: Mittelpunkt wandert pro Drehung höchstens eine halbe Zelle (größte Verschiebung 0.5)

## Satz 10: Einheitliche Regeln

- ✅ kein Stein und keine Größe hat Sonderregeln (Ausweichliste hängt nur von Boxgröße und Richtung ab)
- ✅ n = 4: gespiegelte Lage dreht sich exakt gespiegelt (170 Zufallslagen)
- ✅ n = 5: gespiegelte Lage dreht sich exakt gespiegelt (154 Zufallslagen)
- ✅ n = 6: gespiegelte Lage dreht sich exakt gespiegelt (152 Zufallslagen)
- ✅ n = 7: gespiegelte Lage dreht sich exakt gespiegelt (153 Zufallslagen)
- ✅ n = 8: gespiegelte Lage dreht sich exakt gespiegelt (152 Zufallslagen)

## Schmales Feld

- ✅ n = 4: Feld 5 × 20 besteht alle Prüfungen
- ✅ n = 5: Feld 6 × 24 besteht alle Prüfungen
- ✅ n = 6: Feld 7 × 28 besteht alle Prüfungen
- ✅ n = 7: Feld 8 × 32 besteht alle Prüfungen
- ✅ n = 8: Feld 9 × 36 besteht alle Prüfungen

## Simulation

- ✅ n = 4: Autopilot mit Beutel löscht Reihen (3000 Steine, 1198 Reihen, 1 Spiel(e))
- ✅ n = 5: Autopilot mit Beutel löscht Reihen (2000 Steine, 507 Reihen, 19 Spiel(e))
- ✅ n = 6: Autopilot mit Beutel löscht Reihen (1500 Steine, 183 Reihen, 23 Spiel(e))
- ✅ n = 7: Autopilot mit Beutel löscht Reihen (1000 Steine, 45 Reihen, 19 Spiel(e))
- ✅ n = 8: Autopilot mit Beutel löscht Reihen (700 Steine, 14 Reihen, 13 Spiel(e))

## Simulation im Detail

Autopilot, einseitiger Steinsatz, Beutel mit jedem Stein einmal pro Runde, fairer Tausch, Standardfeld. Ein Spiel endet, wenn kein Stein mehr passt; dann beginnt ein neues, bis das Budget an Steinen verbraucht ist.

| Größe | Feld | Steine | Reihen | Spiele | Längstes Spiel (Steine) | Fülleffizienz | Faire Tausche |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | 10 × 20 | 3000 | 1198 | 1 | 3000 | 99.8 % | 0 |
| 5 | 12 × 24 | 2000 | 507 | 19 | 184 | 60.8 % | 25 |
| 6 | 14 × 28 | 1500 | 183 | 23 | 92 | 28.5 % | 30 |
| 7 | 16 × 32 | 1000 | 45 | 19 | 65 | 10.3 % | 51 |
| 8 | 18 × 36 | 700 | 14 | 13 | 66 | 4.5 % | 28 |

Fülleffizienz = gelöschte Zellen (Reihen × Breite) geteilt durch gesetzte Zellen (Steine × n). 100 % hieße: keine Zelle bleibt liegen.
