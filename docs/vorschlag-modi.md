# Vorschlag: Mischmodus

Stand: 25.12.2026 · Status: Vorschlag, nicht umgesetzt · Schreibregeln: [schreibregeln.md](schreibregeln.md)

## 1. Mischmodus 4 + 5

Ein Beutel enthält die 7 Steine der Größe 4 und die 18 Steine der Größe 5, zusammen 25. Alle anderen Regeln bleiben gleich.

Messung mit geraden Fallwegen, Median, höchstens 300 Steine pro Partie. „Ungenau“ heißt: zufälliger Fehler von ±3 auf der Bewertung.

| Steine | Feld | genau: Steine / Reihen | ungenau: Steine / Reihen |
| --- | --- | --- | --- |
| nur 4 | 10 × 20 | 300 (Deckel) / 116 | 63 / 11 |
| 4 + 5 | 10 × 20 | 91 / 27 | 32 / 4 |
| 4 + 5 | 12 × 24 | 144 / 38 | 54 / 5 |
| nur 5 | 12 × 24 | 100 / 24 | 44 / 3 |

Vorschlag: Feld 12 × 24. Der Modus liegt dann zwischen Größe 4 und 5, aber näher an Größe 5.

Mathematisch geht das. Die Sätze verhalten sich so:

| Satz | Gilt gemischt? |
| --- | --- |
| 1 bis 3 (Erzeugung, Schlüssel, Anzahlen) | ja, sie gelten je Größe |
| 8 und 9 (Pfadsuche, Drehen) | ja, sie gelten je Stein |
| 4 (Reihen-Garantie) | ja: W gerade Steine derselben Größe füllen 4 oder 5 Reihen, und beide geraden Steine liegen im Beutel |
| 5 (Säulen-Lemma) | in neuer Fassung, siehe unten |
| 6 (Flächenbilanz) | neu zu rechnen: Fläche 4a + 5b statt n · Anzahl |
| 7 (keine Garantie für jede Folge) | ja, die Grenze bleibt |
| 10 (ein Regelwerk) | ja, wenn der Modus für jede Mischung gleich gebildet ist |

**Säulen-Lemma, gemischt (Entwurf):** Bei einer Größe müssen alle Säulenhöhen denselben Rest mod n haben. Mit geraden Steinen der Längen 4 und 5 entfällt diese Bedingung, wenn genug Platz ist. Denn jede Zahl ab 12 ist eine Summe 4a + 5b. Die größte Zahl ohne solche Darstellung ist 4 · 5 − 4 − 5 = 11. Ein lückenloses Profil mit größter Höhe h lässt sich darum abräumen, wenn über der Höhe h + 12 noch 12 Reihen zum Drehen frei sind.

Im Feld 12 × 24 reicht dieser Platz nur für niedrige Lücken, die selbst als 4a + 5b darstellbar sind. Vor der Umsetzung gehören der Beweis nach `BEWEIS.md` und eine Prüfung mit der echten Pfadsuche nach `tests/run.js`.

- **Aufwand:** `build()` für 2 Größen, Einträge in `data.js`, Tests, Auswahl „4 + 5“ auf der Startseite, eigener Bestwert.

## 2. Tagesaufgabe

Der Inhaber hat am 25.12.2026 entschieden: Rätsel, bei denen Polyominos eine Form füllen, werden ein eigenes Spiel „Polimetris Puzzles“. Die Tagesaufgabe gehört dorthin und entfällt hier.

## 3. Frage an den Inhaber

- Mischmodus 4 + 5 mit dieser Grundlage umsetzen?
