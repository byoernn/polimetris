# Polimetris – Spielbeschreibung

Stand: 25.12.2026 · Status: abgenommen · Schreibregeln: [schreibregeln.md](schreibregeln.md)

Diese Datei beschreibt das Spiel aus Sicht der Spielenden. Aufbau und Technik beschreibt [architektur.md](architektur.md). Die Beweise stehen in [BEWEIS.md](../BEWEIS.md).

## 1. Regeln

### Steine und Steinsatz

Ein Stein ist ein Polyomino aus n Zellen. Die Größe n ist 4, 5, 6, 7 oder 8.

| Steinsatz | Gleich sind zwei Formen, wenn … | Spiegeln im Spiel | Steine bei n = 4 / 5 / 6 / 7 / 8 |
| --- | --- | --- | --- |
| einseitig | eine Drehung die eine Form in die andere überführt | nein | 7 / 18 / 60 / 196 / 704 |
| frei | eine Drehung oder Spiegelung die eine Form in die andere überführt | ja, mit Taste | 5 / 12 / 35 / 108 / 369 |

Der Steinsatz „einseitig“ mit n = 4 entspricht den 7 Tetrominos von Tetris.

### Mischung 4+5

Die Auswahl „4+5“ mischt alle Steine der Größen 4 und 5: 25 Steine im Steinsatz „einseitig“, 17 im Steinsatz „frei“. Es gelten dieselben Regeln. Wo eine Regel die Größe n braucht, zählt die größte Größe, also n = 5. Der Bestwert ist eigenständig. Der Erfolg „Alle Größen“ zählt nur einzelne Größen.

Messung vor dem Einbau mit geraden Fallwegen, Steinsatz „einseitig“, Median von 21 Partien, höchstens 300 Steine je Partie. „Ungenau“ heißt: zufälliger Fehler von ±3 auf der Bewertung.

| Steine | Feld | genau: Steine / Reihen | ungenau: Steine / Reihen |
| --- | --- | --- | --- |
| nur 4 | 10 × 20 | 300 (Deckel) / 116 | 63 / 11 |
| 4+5 | 12 × 24 | 144 / 38 | 54 / 5 |
| nur 5 | 12 × 24 | 100 / 24 | 44 / 3 |

Die Mischung liegt damit zwischen Größe 4 und Größe 5.

### Partie

1. Ein Stein erscheint oben in der Mitte des Felds, flach liegend.
2. Der Stein fällt nach unten. Du kannst ihn verschieben, drehen, spiegeln (nur Steinsatz „frei“), schneller fallen lassen oder sofort fallen lassen.
3. Wenn der Stein aufliegt, landet er nach 500 ms. Jeder Zug mit Bodenkontakt setzt diese Wartezeit zurück, höchstens 15 Mal. Wenn der Stein eine neue tiefste Zeile erreicht, beginnen Wartezeit und Zähler neu.
4. Wenn eine Reihe voll ist, verschwindet sie. Die Reihen darüber rutschen nach unten.
5. Du kannst einen Stein einmal pro Stein zur Seite legen („Halten“) und später holen.
6. Die Partie endet, wenn ein Stein über dem Feld landet oder ein neuer Stein keinen Platz hat.

### Fallgeschwindigkeit und Level

- Das Level ist 1 + (gelöschte Reihen ÷ 10), abgerundet.
- Ein Stein fällt alle 800 ms · 0,85^(Level − 1) um eine Reihe, höchstens alle 60 ms.

### Beutel

Der Beutel enthält jeden Stein des Steinsatzes genau einmal in zufälliger Reihenfolge. Wenn er leer ist, füllt ihn das Spiel neu. Die Vorschau zeigt die nächsten 3 Steine.

Fairer Beutel (Option, Standard an): Der nächste Stein hat vielleicht keinen Ablageort mit allen Zellen im Feld. Dann tauscht das Spiel ihn gegen einen spielbaren Stein aus Vorschau oder Beutel. Das Spiel zählt diese Tausche und zeigt sie am Ende an.

### Feld

- Standardfeld: Breite = max(10, 2n + 2), Höhe = 2 · Breite. Für n = 4 bis 8 ergibt das 10 × 20, 12 × 24, 14 × 28, 16 × 32 und 18 × 36 Zellen.
- Du kannst Breite (1 bis 30) und Höhe (2 bis 60) selbst wählen.
- Vor jeder Partie prüft die Vorberechnung, ob das Feld spielbar ist. Wenn eine Prüfung fehlschlägt, startet keine Partie. Die Prüfungen beschreibt [architektur.md](architektur.md), Kapitel 6.

### Drehen

Jeder Stein dreht in einer festen Box mit k × k Zellen, k = größte Ausdehnung des Steins. Nach 4 Drehungen steht der Stein wieder genau am Ausgangsort. Der Mittelpunkt wandert dabei höchstens um eine halbe Zelle. Wenn die Drehung an einer Wand oder an Steinen scheitert, probiert das Spiel feste Ausweichschritte. Die Regel hängt nur von k und der Drehrichtung ab ([BEWEIS.md](../BEWEIS.md), Satz 9 und 10).

## 2. Punkte

Ein Stein bringt selbst keine Punkte. Punkte gibt es für das Fallenlassen und für gelöschte Reihen. Das entspricht den Tetris-Regeln.

| Aktion | Punkte |
| --- | --- |
| Schneller Fall, pro Zelle | 1 |
| Sofort-Fall, pro Zelle | 2 |
| k Reihen mit einem Stein | 100 · k² · Level |
| Kombo | 50 · Kombo · Level |

- Kombo: Der erste Stein, der Reihen löscht, startet die Kombo mit 0. Jeder direkt folgende Stein, der wieder Reihen löscht, erhöht sie um 1. Ein Stein ohne gelöschte Reihe setzt sie zurück.
- Tetris zahlt 100, 300, 500 und 800 Punkte für 1 bis 4 Reihen. Polimetris rechnet mit k², weil bis zu 8 Reihen auf einmal möglich sind. Die Formel ist für alle Größen gleich.
- Das Spiel speichert den Bestwert je Größe, Steinsatz und Feld. Partien mit Autopilot zählen nicht.

## 3. Bildschirme

Das Spiel hat 4 Ansichten:

1. **Startseite:** Titel, Größe 4 bis 8 oder Mischung 4+5 mit Sternen, normales oder schmales Feld, Bestwert, nächster Stern, „Spielen“ oder „Weiterspielen“. Im Kopf fallen Steine der gewählten Größe und räumen Reihen ab. Das ist nur Schmuck. Darunter liegen die Tagespartie, Einstellungen (Design, Hinweis, Autopilot, Fairer Beutel, Ton, Diagnose, Steinsatz, eigene Feldgröße, Sprache) und die Links zu Erfolgen und Labor.
2. **Partie:** Leiste (Pause, Ton, Punkte, Reihen, Level), Feld, gehaltener Stein und Vorschau.
3. **Erfolge** (`#erfolge`): Stufe, Statistiken, Erfolge.
4. **Labor** (`#labor`): die Mathematik der gewählten Größe.
   - Vorberechnung: Ergebnis jeder Prüfung und Ablageorte je Stein.
   - Katalog: alle Steine des Steinsatzes. Ein Klick zeigt Drehlagen und Matrix-Hash.
   - Vergleich: 2 Raster. Das Spiel zeigt, ob die Formen gleich, orientierungsgleich, kongruent oder verschieden sind.
   - „So rechnet Polimetris“: 5 Karten, mit Verweis auf [BEWEIS.md](../BEWEIS.md).

5. **Ergebnis:** Punkte aus Steinen im gewählten Design, Reihen, Steine, Bestwert und nächster Stern. Nach einer Partie mit Größe 6 bis 8 im normalen Feld und weniger als 4 Reihen schlägt das Spiel das schmale Feld vor. Es erscheint in der Ansicht „Partie“.

Die Zurück-Geste führt aus jeder Ansicht zur Startseite. Eine laufende Partie pausiert zuerst, erst die nächste Zurück-Geste führt zur Startseite. Auf der Startseite verlässt sie das Spiel. In der TrueGames-App erscheint dort die Frage „Weiterspielen oder beenden“. Ganz unten steht der Datenschutztext zur Diagnose zum Aufklappen.

In der Partie zeigt eine Überlagerung „Pause“ und „Spiel vorbei“. Die Zustände „Rechne …“, „Bereit“, „Partie gesichert“ und „Nicht spielbar“ zeigt die Startseite als Text.

### Design

In den Einstellungen wählst du das Design. Es ändert nur das Aussehen, nie die Regeln. Eine laufende Partie übernimmt es sofort.

| Design | Steine | Hintergrund |
| --- | --- | --- |
| Glas (Standard) | massive, farbige Glasblöcke | Fenster in einer Steinwand, hinter dem es bis Level 10 heller wird |
| Holz | Furnier mit Maserung und Messingfuge | Werkstatt, Morgenlicht wird zu Lampenlicht |
| Klassisch | einzelne Blöcke mit Fase | schwarzes Feld |

In Glas und Holz ist jeder Stein eine durchgehende Form. Wenn eine Reihe einen Stein zerteilt, schließen sich die Reste neu.

### Schmales Feld

Das normale Feld ist max(10, 2n + 2) breit. Das schmale Feld ist n + 1 breit und gleich hoch. Beide Formeln gelten für jede Größe, alle Regeln bleiben gleich. Jedes Feld hat seinen eigenen Bestwert.

Bei Größe 6 bis 8 fallen im schmalen Feld öfter volle Reihen, die Partien sind aber kürzer. Eine Simulation mit einem ungenauen Spieler und je 21 Partien ergab:

| Größe | Partien ohne Reihe, normal | Partien ohne Reihe, schmal | Steine normal / schmal (Median) |
| --- | --- | --- | --- |
| 6 | 7 von 21 | 2 von 21 | 42 / 21 |
| 7 | 14 von 21 | 4 von 21 | 43 / 20 |
| 8 | 15 von 21 | 7 von 21 | 44 / 22 |

### Tagespartie

Jeden Tag gibt es eine Partie mit fester Steinfolge. Sie ist für alle gleich und braucht kein Netz. Es gelten dieselben Regeln wie sonst, mit 3 Festlegungen:

- Die Partie endet nach 50 Steinen oder wie jede andere Partie. Die Leiste zeigt statt des Levels die übrigen Steine.
- Der Steinsatz ist „einseitig“, der Faire Beutel ist an. Ein fairer Tausch kann die Folge ändern.
- Der Wochentag legt Größe und Feld fest.

| Mo | Di | Mi | Do | Fr | Sa | So |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | 5 | 6 schmal | 4+5 | 7 schmal | 4 schmal | 8 schmal |

Du kannst sie beliebig oft spielen. Das beste Ergebnis des Tages zählt, der Bestwert des Felds ändert sich nicht. Jede beendete Tagespartie zählt für die Serie, auch wenn das Feld vor dem 50. Stein voll ist. Die Serie zählt Tage in Folge und endet, wenn du einen Tag auslässt. Mit Autopilot zählt die Tagespartie nicht. Eine offene Tagespartie lässt sich nur am selben Tag nach dem Schließen fortsetzen.

### Spielstand sichern und laden

In den Einstellungen sicherst du den Spielstand als Datei und lädst ihn wieder, zum Beispiel auf einem neuen Handy.

- Die Datei enthält Fortschritt, Bestwerte, Einstellungen, Sprache und offene Partien. Einträge der Diagnose enthält sie nicht.
- Laden ersetzt den Stand auf dem Gerät. Das Spiel fragt vorher nach und nennt das Datum der Sicherung.
- Eine fremde Datei oder eine Sicherung aus einer neueren Version des Formats lehnt das Spiel ab. Der Stand bleibt dann unverändert.
- Das Spiel sendet die Datei nirgendwohin.

### Partie fortsetzen

Das Spiel sichert die laufende Partie nach jedem Stein, bei Pause und beim Verlassen der Seite. Wenn du das Spiel wieder öffnest, zeigt es „Partie gesichert“ mit Punkten, Reihen und Level.

- „Weiterspielen“ setzt die Partie an derselben Stelle fort.
- „Neues Spiel“ verwirft die gesicherte Partie.

Es gibt genau eine gesicherte eigene Partie. Die Tagespartie hat einen zweiten Platz. Die eigene Partie gehört zu ihrer Größe, ihrem Steinsatz und ihrem Feld. Wenn du eine andere Größe wählst, bleibt sie erhalten, bis du dort eine neue Partie startest. Nach „Spiel vorbei“ löscht das Spiel sie.

### Vollbild auf dem Handy

Auf Geräten mit Touch-Bedienung öffnet „Spielen“ einen Vollbildmodus. Nur Leiste, Feld, gehaltener Stein, 3 Vorschau-Steine und Knöpfe sind sichtbar. Gehaltener Stein und Vorschau liegen neben oder über dem Feld, je nachdem, was die größeren Zellen ergibt. Wenn du die Zurück-Geste machst oder das Vollbild verlässt, pausiert die Partie.

### Abräumen

Wenn Reihen voll sind, läuft eine Animation von 460 ms. Während der Animation erscheint kein neuer Stein.

1. Die vollen Reihen bleiben 120 ms sichtbar, leicht aufgehellt, mit goldener Linie.
2. Die Reihen blitzen auf und brechen je nach Design: Glas bekommt Risse und zerspringt in Scherben, Holz zersplittert, klassische Blöcke schrumpfen und zerfallen in Funken.
3. Die Reihen darüber rutschen nach unten.

Gleichzeitig erscheint klein der Schriftzug, zum Beispiel „Doppel! +400“, bei Kombo oder Levelaufstieg mit Zusatz. Aus jeder gelöschten Zelle fliegt ein Staubkorn („XP-Staub“) zur Punkteanzeige. Die Anzeige zählt hoch, wenn der Staub ankommt. Das Handy vibriert kurz. Der Schriftzug ist absichtlich klein und halb durchsichtig, damit er das Spiel nicht überlagert. Erfolgsmeldungen erscheinen erst nach der Animation.

Wenn das System „Bewegung reduzieren“ meldet, dauert die Animation 240 ms und zeigt keine Bruchstücke, keine Funken und keinen Staub.

### Sofort-Fall und Spielende

Beim Sofort-Fall zeigt das Spiel eine helle Spur und einen kurzen Stoß, das Handy vibriert 10 ms. Am Ende der Partie wird das Feld in 700 ms von unten dunkel, dann erscheint das Ergebnis. Bei neuem Bestwert fliegen bunte Funken. Mit „Bewegung reduzieren“ entfallen Spur, Stoß, Verdunkelung und Funken.

## 4. Bedienung

### Tastatur

| Taste | Aktion |
| --- | --- |
| ← / → | verschieben |
| ↓ | schneller Fall |
| ↑ oder X | im Uhrzeigersinn drehen |
| Z oder Y | gegen den Uhrzeigersinn drehen |
| F | spiegeln (nur Steinsatz „frei“) |
| Leertaste | Sofort-Fall, in der Überlagerung: Partie starten |
| C | halten |
| P oder Esc | Pause |
| H | Hinweis an oder aus |
| A | Autopilot an oder aus |

Wenn du ← oder → hältst, folgt nach 170 ms alle 40 ms ein weiterer Schritt. Bei ↓ sind es 110 ms und 45 ms. Alle anderen Tasten wirken nur einmal pro Druck. Für die Knöpfe auf dem Handy gelten dieselben Zeiten.

### Touch

| Geste auf dem Feld | Aktion |
| --- | --- |
| waagrecht wischen | verschieben, etwa 150 px Daumenweg für die ganze Feldbreite |
| tippen | im Uhrzeigersinn drehen |
| langsam nach unten wischen | schneller Fall |
| schnell nach unten wischen | Sofort-Fall, auch wenn der Finger vorher ruht oder langsam zieht |
| nach oben wischen | halten |

Unter dem Feld liegen Knöpfe für beide Daumen: links Verschieben und schneller Fall, rechts Drehen, Sofort-Fall und Halten. Im Steinsatz „frei“ kommt der Knopf „Spiegeln“ dazu. Jeder Finger hat seinen eigenen Timer: Du kannst ▼ halten und gleichzeitig drehen.

## 5. Hinweis und Autopilot

- **Hinweis** (Option): Ohne eigene Wahl ist er in den ersten 3 beendeten Partien an und danach aus. Das Spiel meldet das einmal. Du schaltest ihn in der Pause oder in den Einstellungen um, dann gilt deine Wahl. Er zeigt den besten Ablageort gestrichelt und den Weg dorthin als Linie. Punkte auf der Linie markieren Drehungen.
- **Autopilot** (Option): Das Spiel steuert jeden Stein selbst auf den besten Ablageort.
- Beide nutzen die Pfadsuche. Sie findet alle erreichbaren Ablageorte. Eine Bewertung wählt den besten: −0,51 · Gesamthöhe + 0,76 · gelöschte Reihen − 0,36 · Löcher − 0,18 · Unebenheit.
- Wenn der Hinweis an ist, zählt der Erfolg „Level 5 ohne Hinweis“ nicht. Wenn der Autopilot lief, zählen Bestwert, Statistiken und Erfolge der Partie nicht.

## 6. Ton

Das Spiel erzeugt alle Klänge selbst (Web Audio API). Es gibt keine Audiodateien. Der Ton funktioniert offline.

| Ereignis | Klang |
| --- | --- |
| Verschieben | leises Ticken |
| Drehen | kurzer Ton aufwärts |
| Halten | kurzer Ton abwärts |
| Landen | dumpfer Aufprall |
| Sofort-Fall | Zischen und kräftiger Aufprall |
| Reihen gelöscht | aufsteigende Tonfolge, eine Note pro Reihe; bei Kombo jeweils einen Ton höher; ab 4 Reihen ein Akkord; dazu ein Bruchklang: Glas klirrt, Holz knackt, Klassisch rauscht leise |
| Staub kommt an | leises Funkeln |
| Levelaufstieg | kurze Fanfare |
| Spielende | absteigende Tonfolge |

Schalter: 🔊 in der Leiste oder „Ton“ bei den Optionen. Standard ist an. Wenn der Autopilot läuft, bleiben Verschieben, Drehen und Landen stumm.

## 7. Diagnose

Die Diagnose hilft bei der Fehlersuche. Sie ist standardmäßig aus.

1. Schalte bei den Optionen „Diagnose“ ein. Alternativ öffne das Spiel mit `?diag=1` und bestätige die Rückfrage.
2. Oben erscheint das Band „Diagnose aktiv · Lauf-ID“.
3. Wenn ein Fehler auftritt, tippe „Datei speichern“. In der TrueGames-App gehen die Einträge an die App.
4. Gib die Datei oder die Lauf-ID an die Person weiter, die den Fehler sucht.
5. Tippe „Beenden“. Das löscht die Einträge in diesem Browser, aber nicht die schon gesendeten.

Unter `polimetris.byoernn.workers.dev` sendet das Spiel neue Einträge alle 10 s an den Diagnosedienst von TrueGames bei Cloudflare. Unter anderen Adressen sendet es nichts selbst.

Nach 24 Stunden schaltet sich die Diagnose selbst aus. Den Datenschutztext zeigt die Seite ganz unten. Was die Diagnose erfasst, beschreibt [architektur.md](architektur.md), Kapitel 8.

## 8. Erfolge, Stufen, Statistiken

### Erfolge

| Schlüssel | Bedingung |
| --- | --- |
| `first_line` | erste Reihe gelöscht |
| `quad` | 4 Reihen auf einmal |
| `penta` | 5 Reihen auf einmal |
| `lines_100` | 100 Reihen insgesamt |
| `lines_1000` | 1.000 Reihen insgesamt |
| `score_10k` | 10.000 Punkte in einer Partie |
| `level_5_solo` | Level 5 ohne Hinweis |
| `free_line` | Reihe im Steinsatz „frei“ gelöscht |
| `octo_line` | Reihe mit Größe 8 gelöscht |
| `all_sizes` | alle Größen von 4 bis 8 gespielt |
| `mirror_pair` | Spiegelpaar im Vergleich gefunden |
| `daily` | eine Tagespartie beendet |
| `streak_7` | Tagespartie an 7 Tagen in Folge beendet |
| `stars_18` | alle 18 Sterne |

### Sterne

Jeder Steinsatz (4, 5, 6, 7, 8 und 4+5) hat 3 Sterne: 1, 4 und 10 Reihen in einer Partie. Die Ziele sind für alle Größen gleich. Normales Feld, schmales Feld und Tagespartie zählen. Reihen aus Partien vor Version 1.23.0 zählen nicht.

### Stufen

Die Stufe hängt von den gelöschten Reihen insgesamt ab.

| ab Reihen | Stufe |
| --- | --- |
| 0 | Neuling |
| 20 | Stapler |
| 100 | Reihenräumer |
| 300 | Formenkenner |
| 1.000 | Meister der Formen |

### Statistiken

Partien, Reihen gesamt, Steine gesetzt, Bestwert, meiste Reihen auf einmal, Größen gespielt, längste Serie.

## 9. Sprachen

Das Spiel ist auf Deutsch und Englisch. Beim ersten Start folgt es der Sprache des Browsers. Wenn der Browser keine der beiden Sprachen meldet, nimmt es Deutsch. Du kannst die Sprache in den Einstellungen wählen.
