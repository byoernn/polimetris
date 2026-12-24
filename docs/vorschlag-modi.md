# Vorschlag: Mischmodus und Tagesaufgabe

Stand: 24.12.2026 · Status: Vorschlag, nicht umgesetzt · Schreibregeln: [schreibregeln.md](schreibregeln.md)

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

- **Beweise:** Drehen, Pfadsuche und Vorberechnung gelten je Stein und bleiben gültig. Die Vorberechnung meldet beide Felder als spielbar. Satz 4 und 5 gelten nur für Steine einer Größe. Für den Mischmodus brauchen sie eine eigene Fassung.
- **Aufwand:** `build()` für 2 Größen, Einträge in `data.js`, Tests, Auswahl „4 + 5“ auf der Startseite, eigener Bestwert.

## 2. Tagesaufgabe

Alle bekommen am selben Tag dieselbe Steinfolge. Es gibt keinen Server und keine Rangliste.

- **Startwert:** Datum in UTC und Größe. Der Generator mulberry32 aus den Tests ersetzt `Math.random()` nur im Beutel.
- **Größe:** wechselt nach Wochentag, zum Beispiel Montag 4, Dienstag 5.
- **Ziel:** „So viele Punkte wie möglich mit 40 Steinen“. Eine Partie dauert so wenige Minuten, und das Ziel klappt auch bei Größe 8.
- **Fairer Beutel:** immer an. Er tauscht je nach Feld, darum kann die Folge zwischen 2 Personen abweichen.
- **Speicher:** `polimetris.daily` mit Datum, bestem Ergebnis und Serie in Tagen.
- **Aufwand:** Zufall im Beutel austauschbar machen, Partie-Ende nach 40 Steinen, Kachel auf der Startseite, 2 Erfolge, Tests.

## 3. Fragen an den Inhaber

1. Umsetzen: Mischmodus, Tagesaufgabe, beides oder nichts?
2. Tagesaufgabe: wechselnde Größe oder immer Größe 5?
