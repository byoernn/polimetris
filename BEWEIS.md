# Mathematische Grundlagen von Polimetris

Stand: 22.12.2026 · Status: abgenommen · Schreibregeln: [docs/schreibregeln.md](docs/schreibregeln.md)

Dieses Dokument beweist die Aussagen, auf denen das Spiel beruht, und nennt die Grenzen dessen, was sich beweisen lässt. Jede Aussage wird von `tests/run.js` gegen den echten Spielcode (`engine.js`) geprüft. Das letzte Ergebnis steht in [tests/ERGEBNIS.md](tests/ERGEBNIS.md).

**Kurzfassung**

1. Die Erzeugung liefert jedes Polyomino einer Größe genau einmal (Satz 1, 2, 3; geprüft bis Größe 10 gegen OEIS und eine unabhängige Zählung).
2. Zwei Polyominos sind genau dann gleich, gedreht oder gespiegelt, wenn ihre kanonischen Matrix-Hashes übereinstimmen (Satz 2).
3. Auf einem Feld, das die Vorberechnung besteht, kann man **immer** volle Reihen bilden: Ein leeres Feld und jedes Profil aus lückenlosen Säulen mit passenden Höhen räumt der gerade Stein allein restlos ab (Satz 4, 5).
4. Alle Größen folgen demselben Regelwerk; nichts ist für eine Größe gesondert geregelt (Satz 10). Gedreht wird nach dem Prinzip von Tetris (SRS): in einer festen Box, ohne zu wandern (Satz 9).
5. Eine Garantie, dass man **jede** Steinfolge überlebt, gibt es nicht. Für Tetrominos ist das bewiesen (Satz 7). Für den Beutel im Spiel messen wir deshalb, statt zu beweisen.

---

## 1. Begriffe

Ein **n-Polyomino** ist eine Menge von n Zellen des Gitters ℤ², die über gemeinsame Kanten zusammenhängt.

Drei Gleichheitsbegriffe, jeweils durch eine Gruppe von Abbildungen gegeben:

| Begriff | erlaubt | Gruppe G | im Spiel |
| --- | --- | --- | --- |
| fest | Verschiebung | {id} | jede Lage zählt einzeln |
| einseitig, *orientierungsgleich* | Verschiebung, Drehung um 90° | C₄ (4 Elemente) | Steinsatz „einseitig“, wie Tetris |
| frei, *kongruent* | zusätzlich Spiegelung | D₄ (8 Elemente) | Steinsatz „frei“, mit Spiegeltaste |

Zwei Polyominos P, Q heißen G-äquivalent (P ~ Q), wenn Q = g(P) + v für ein g ∈ G und einen Verschiebungsvektor v gilt. Weil G eine Gruppe ist, ist ~ eine Äquivalenzrelation: Sie ist reflexiv (id ∈ G), symmetrisch (g⁻¹ ∈ G) und transitiv (g·h ∈ G).

**Normierung.** N(P) verschiebt P so, dass die kleinste x- und die kleinste y-Koordinate 0 sind. Es gilt N(P + v) = N(P).

**Matrix-Hash.** Für normiertes P mit Breite w und Höhe h ist h(P) der Text `w×h:` gefolgt von der Bitmatrix, zeilenweise gelesen und als Hexadezimalzahl geschrieben. Beispiel T-Tetromino: Matrix `111/010`, Bits `111010` = 3A, also `3×2:3A`.

**Kanonischer Schlüssel.** k_G(P) = min { h(N(g(P))) : g ∈ G }, das kleinste Element bezüglich der Textordnung.

---

## 2. Erzeugung

### Satz 1 (Vollständigkeit)
Jedes (n+1)-Polyomino Q entsteht aus einem n-Polyomino durch Anfügen einer Nachbarzelle.

**Beweis.** Der Nachbarschaftsgraph von Q (Knoten: Zellen, Kanten: gemeinsame Seiten) ist zusammenhängend und hat daher einen Spannbaum T. Ein Baum mit mindestens zwei Knoten hat mindestens zwei Blätter. Sei c ein Blatt. T − c ist wieder ein Baum, also ist Q − c zusammenhängend, d. h. ein n-Polyomino. c ist Nachbar seines Elternknotens, also Q = (Q − c) ∪ {c} mit c benachbart zu Q − c. ∎

**Folgerung (der Algorithmus verliert keine Klasse).** Das Programm speichert pro Klasse nur einen Vertreter R und erweitert R um jede freie Nachbarzelle. Sei Q ein (n+1)-Polyomino und Q − c wie oben. Q − c ist äquivalent zu seinem gespeicherten Vertreter: R = g(Q − c) + v. Dann ist g(c) + v eine freie Nachbarzelle von R, und R ∪ {g(c) + v} = g(Q) + v ~ Q. Also wird die Klasse von Q erzeugt. Induktion über n ab dem Monomino liefert alle Klassen. ∎

Doppelte entfernt der kanonische Schlüssel (Satz 2): Eine neue Form wird nur aufgenommen, wenn ihr Schlüssel noch fehlt.

### Satz 2 (Kanonischer Schlüssel)
(a) h ist auf normierten Formen injektiv.
(b) P ~ Q ⟺ k_G(P) = k_G(Q).

**Beweis.** (a) Aus `w×h:` und der Bitfolge der Länge w·h lässt sich jede Zelle zurücklesen (Bit i ↔ Zelle (i mod w, ⌊i/w⌋)). Verschiedene normierte Formen haben also verschiedene Hashes.

(b) „⟹“: Sei Q = g₀(P) + v. Die Menge der Kandidaten für Q ist {h(N(g(Q)))} = {h(N(g·g₀(P)))}. Die Abbildung g ↦ g·g₀ ist eine Bijektion von G auf sich. Darum ist das dieselbe Menge wie für P, und die Minima sind gleich.

„⟸“: Aus k_G(P) = k_G(Q) folgt h(N(g(P))) = h(N(g'(Q))) für passende g, g'. Wegen (a) ist N(g(P)) = N(g'(Q)), also g(P) = g'(Q) + v und damit Q = g'⁻¹g(P) − g'⁻¹(v) ~ P. ∎

Damit ist der **Vergleich zweier Polyominos** im Spiel (Abschnitt „Gleich, gedreht oder gespiegelt?“) korrekt: gleich verschoben ⟺ gleicher Hash; orientierungsgleich ⟺ gleicher C₄-Schlüssel; kongruent ⟺ gleicher D₄-Schlüssel. Kosten: |G| · O(n) Schritte statt einer Suche.

### Satz 3 (Zusammenhang der Anzahlen)
Sei F die Menge der freien Klassen. Dann gilt
- fest = Σ_{P∈F} |D₄ · P| (Größe der Bahn von P),
- einseitig = |F| + #{P ∈ F : P chiral}, wobei *chiral* heißt, dass das Spiegelbild nicht durch Drehung erreichbar ist.

**Beweis.** Jede feste Form gehört zu genau einer freien Klasse, und die festen Formen einer Klasse sind genau die verschiedenen Lagen, also die Bahn. Eine freie Klasse zerfällt in eine oder zwei einseitige Klassen: in zwei genau dann, wenn Spiegelung die C₄-Bahn verlässt. Nach dem Bahnensatz ist |D₄ · P| = 8 / |Stab(P)| ∈ {1, 2, 4, 8}. ∎

Das Programm zählt genau so (Funktion `build`). Die Werte stimmen bis n = 10 mit den OEIS-Folgen A000105 (frei), A000988 (einseitig) und A001168 (fest) überein:

| n | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frei | 1 | 1 | 2 | 5 | 12 | 35 | 108 | 369 | 1285 | 4655 |
| einseitig | 1 | 1 | 2 | 7 | 18 | 60 | 196 | 704 | 2500 | 9189 |
| fest | 1 | 2 | 6 | 19 | 63 | 216 | 760 | 2725 | 9910 | 36446 |

Als unabhängige Gegenprobe zählt der Test die festen Polyominos zusätzlich mit dem Algorithmus von Redelmeier (1981). Er kommt ohne Hashing aus, liefert dieselben Zahlen und für n = 8 dieselben 369 Klassen.

---

## 3. Reihen lassen sich immer füllen

Im Feld der Breite W und Höhe H fällt jeder Stein, bis er aufliegt. Eine Reihe ist **voll**, wenn alle W Zellen belegt sind; sie wird gelöscht, und alles darüber rutscht eine Reihe nach unten.

Ein Spiel hat eine **Größenmenge** S. Bei einer einzelnen Größe ist S = {n}, bei der Mischung 4 + 5 ist S = {4, 5}. Im Folgenden ist n = max S die größte Größe. I_s ist der gerade Stein (1 × s). Für jedes s ∈ S ist er in jedem Steinsatz enthalten, denn die gerade Linie ist zusammenhängend.

**Voraussetzungen, die die Vorberechnung vor jedem Spiel prüft** (siehe `analyze` in `engine.js`):

- (V1) Jeder Stein kann oben mittig erscheinen.
- (V2) W ≥ größte Ausdehnung aller Lagen (beim längsten geraden Stein: n).
- (V3) H ≥ 2·Ausdehnung + 2.
- (V4) Mit jedem Stein ist jede Spalte erreichbar, und jede Lage hat einen Ablageort.
- (V5) Die Pfadsuche findet für jeden senkrechten geraden Stein I_s, s ∈ S, in jeder Spalte x einen Weg bis auf den Boden.

Satz 5 braucht zusätzlich eine Eigenschaft, die der Test für jede Größenmenge des Spiels nachrechnet:

- (V5′) (V5) gilt auch im Feld gleicher Breite mit der kleinsten Höhe 2n + 2.

### Satz 4 (Reihen-Garantie)
Gilt (V5), dann löschen für jedes s ∈ S genau W senkrechte Steine I_s, einer pro Spalte, auf dem leeren Feld genau s Reihen, und das Feld ist danach wieder leer.

**Beweis.** Der senkrechte Stein I_s in Spalte x landet auf dem Boden und belegt dort die Zellen (x, H−s), …, (x, H−1). Bis zum W-ten Stein ist keine der untersten s Reihen voll, weil mindestens eine Spalte noch leer ist; es wird also nichts gelöscht und nichts verschoben. Nach dem W-ten Stein sind alle W·s Zellen der untersten s Reihen belegt, alle s Reihen sind voll und werden gelöscht. Außerhalb dieser Reihen lag nie eine Zelle, also ist das Feld leer. ∎

Folgerung: Mit einem geraden Stein allein lässt sich unbegrenzt weiterspielen.

### Hilfssatz (darstellbare Höhen)
⟨S⟩ sei die Menge aller Summen von Zahlen aus S, jede beliebig oft, auch die leere Summe 0. Es sei d = ggT(S). Dann enthält ⟨S⟩ nur Vielfache von d und ab einer Zahl f(S) alle Vielfachen von d. Es gilt f({n}) = 0 und f({4, 5}) = 12.

**Beweis.** Jede Summe von Zahlen aus S ist durch d teilbar. Dass ab einer Grenze alle Vielfachen von d vorkommen, ist der bekannte Satz über numerische Halbgruppen (Frobenius-Problem). Für S = {n} ist ⟨S⟩ die Menge aller Vielfachen von n, also f = 0. Für S = {4, 5}: 12 = 4+4+4, 13 = 4+4+5, 14 = 4+5+5, 15 = 5+5+5. Jede größere Zahl entsteht daraus durch weitere Vieren. 11 ist nicht darstellbar, denn 11, 11−5 = 6 und 11−10 = 1 sind keine Vielfachen von 4. ∎

### Satz 5 (Säulen-Lemma)
Das Feld bestehe aus lückenlosen Säulen der Höhen h₀, …, h_{W−1} (keine Löcher), keine Reihe sei voll, und alle Höhen seien kongruent modulo d = ggT(S). Es sei M = max hₓ, und es gelte max(M, n) ≤ H − (2n + 2) sowie (V5′). Dann gibt es eine endliche Folge senkrechter gerader Steine aus S, die das Feld vollständig abräumt. Dabei wird das Feld nie höher als max(M, n).

**Beweis.** *Ziel.* Wähle T ≥ M mit T − hₓ ∈ ⟨S⟩ für alle x. Nach dem Hilfssatz genügt T = M + f(S), denn T − hₓ ist dann ein Vielfaches von d und mindestens f(S). Zerlege jedes T − hₓ in eine Summe von Zahlen aus S. Das ist der Plan für Spalte x.

*Strategie.* Lege in eine niedrigste Spalte den nächsten Stein ihres Plans, solange nicht alle Spalten die Höhe T haben.

*Buchhaltung.* Hₓ sei die Höhe von Spalte x ohne Löschen, also mit allen schon gelöschten Reihen mitgezählt. Weil die Säulen lückenlos sind, sind genau die untersten m = min Hₓ Reihen voll und damit gelöscht. Im Feld steht Spalte x also mit der Höhe Hₓ − m, wieder lückenlos.

*Höhe.* Der Stein I_s kommt in eine Spalte mit Feldhöhe 0 und reicht dort bis s ≤ n. Jede andere Spalte hat entweder noch ihre Anfangshöhe, dann ist ihre Feldhöhe höchstens hₓ ≤ M. Oder ihr letzter Stein lag auf der damals niedrigsten Höhe m′ ≤ m, dann ist ihre Feldhöhe höchstens m′ + n − m ≤ n. Das Feld ist also nie höher als max(M, n).

*Erreichbarkeit.* Darum sind vor jedem Stein die obersten 2n + 2 Reihen frei. Sie verhalten sich wie ein leeres Feld der Höhe 2n + 2. Nach (V5′) gibt es dort einen Weg, der den Stein senkrecht in Spalte x bringt. Derselbe Weg gilt im ganzen Feld, denn alle seine Zellen sind frei. Von dort fällt der Stein gerade in die Spalte.

*Ende.* Jeder Stein verkleinert Σₓ (T − Hₓ) um mindestens min S. Solange die Summe größer als 0 ist, liegt eine niedrigste Spalte unter T und hat noch einen Stein im Plan. Nach höchstens Σₓ (T − hₓ) / min S Steinen haben alle Spalten die Höhe T. Dann ist m = T, und das Feld ist leer. ∎

**Eine Größe:** Für S = {n} ist d = n und T = M. Alle Höhen müssen also denselben Rest modulo n haben, und es genügen Σₓ (M − hₓ)/n Steine.

**Mischung 4 + 5:** Hier ist d = 1. Die Bedingung an die Reste entfällt, und jedes lückenlose Profil bis zur Höhe H − 12 lässt sich abräumen. Im Feld 12 × 24 sind das alle Profile bis zur halben Höhe.

**Die Restbedingung ist nötig:** Senkrechte gerade Steine aus S ändern jede Höhe um ein Vielfaches von d, Löschen senkt alle Höhen gleich. Sind zwei Höhen verschieden modulo d, werden sie so nie gleich.

Der Satz zeigt, dass Abräumen *möglich* ist. Er sagt nicht, dass der Beutel die geraden Steine in dieser Reihenfolge liefert (siehe Satz 7).

### Satz 6 (Flächenbilanz)
Es seien k_s Steine der Größe s gefallen und r Reihen gelöscht. Dann liegen genau Σ_s k_s·s − r·W Zellen im Feld. Das Feld kann also nur dann wieder ganz leer sein, wenn Σ_s k_s·s = r·W gilt. Bei einer einzelnen Größe n heißt das: Die Zahl der Steine ist ein Vielfaches von W / ggT(n, W).

**Beweis.** Ein Stein der Größe s bringt s Zellen, jede gelöschte Reihe entfernt W. ∎

Beispiel: n = 4, W = 10 → ggT = 2 → leer frühestens nach 5, 10, 15, … Steinen. n = 8, W = 18 → leer frühestens nach 9, 18, … Steinen. Mischung 4 + 5, W = 12 → leer frühestens nach 3 Steinen der Fläche 4.

---

## 4. Grenzen: Was sich nicht garantieren lässt

### Satz 7 (keine Garantie für jede Folge; Burgiel 1997)
Es gibt Steinfolgen, gegen die jede Strategie verliert. Heidi Burgiel hat gezeigt, dass eine lange genug abwechselnde Folge von S- und Z-Tetrominos im Standardfeld der Breite 10 jedes Spiel beendet, gleich wie man spielt (*How to lose at Tetris*, The Mathematical Gazette 81, 1997). Werden die Steine unabhängig und gleichverteilt gezogen, tritt eine solche Folge irgendwann mit Wahrscheinlichkeit 1 auf: Ein rein zufälliges Spiel endet also fast sicher.

Für die Größen 5 bis 8 gibt es ähnliche schwierige Steine; einen Beweis für jede Größe führen wir hier nicht.

**Was das Spiel dagegen tut.**
- **Beutel:** Jede Runde enthält jeden Stein genau einmal. Lange S-Z-Folgen wie bei Burgiel sind damit ausgeschlossen, und der gerade Stein kommt mindestens einmal pro Runde. Ob man mit Beutel beliebig lange überleben kann, ist für allgemeines n nach unserem Kenntnisstand nicht bewiesen.
- **Fairer Tausch:** Hat ein gezogener Stein keinen Ablageort, wird er gegen einen spielbaren aus der Warteschlange getauscht. Das verhindert ein Ende durch einen einzelnen unpassenden Stein, garantiert aber keine vollen Reihen.

### Messung statt Beweis
Weil sich das Überleben mit Beutel nicht allgemein beweisen lässt, spielt der Test mit dem Autopiloten viele Steine pro Größe und zählt die gelöschten Reihen (Tabelle in [tests/ERGEBNIS.md](tests/ERGEBNIS.md)). Ergebnis in Worten: Bei Tetrominos und Pentominos füllt der Autopilot regelmäßig Reihen. Ab Größe 6 entstehen schnell Löcher, und die Spiele werden kurz.

Breitere Felder helfen kaum. Bei Hexominos in 14, 18 und 24 Spalten blieb die Fülleffizienz bei 24 bis 32 %, bei Oktominos in 18, 24 und 32 Spalten unter 3 %. Die Spiele werden nur länger, weil mehr Platz zum Stapeln da ist.

Das passt zu Satz 4 und 5: Volle Reihen sind immer *möglich*, aber im Beutel ist der gerade Stein bei großen n selten (1 von 60, 196 bzw. 704 Steinen), und die übrigen Formen lassen sich kaum lückenlos stapeln.

---

## 5. Pfadsuche

### Satz 8 (Korrektheit der Breitensuche)
Ein Zustand ist (Lage, x, y). Züge sind links, rechts, runter, drehen (mit festen Wandsprüngen) und im freien Modus spiegeln. Die Breitensuche ab dem Startzustand findet genau die erreichbaren Zustände; zu jedem liefert sie einen Weg mit minimaler Zugzahl. Ablageorte sind die erreichbaren Zustände, von denen „runter“ nicht möglich ist.

**Beweis.** Der Zustandsraum ist endlich (höchstens 8 · (W + n) · (H + n + 2) Zustände), die Züge sind die Kanten eines gerichteten Graphen. Breitensuche besucht in einem endlichen Graphen genau die vom Start erreichbaren Knoten, und der Vorgängerbaum enthält zu jedem einen kürzesten Weg (Standardergebnis). Ein Stein liegt auf, genau wenn der Zug „runter“ nicht erlaubt ist. ∎

Der Test prüft zusätzlich, dass jeder gelieferte Weg nur aus erlaubten Einzelzügen besteht und jeder Ablageort tatsächlich aufliegt.

---

## 6. Drehen

### Wie Tetris dreht
Das heutige Tetris nutzt das *Super Rotation System* (SRS, Tetris-Richtlinie). Jeder Stein sitzt in einer festen quadratischen Box, 3 × 3 für J, L, S, T, Z und 4 × 4 für I, und dreht sich um den Mittelpunkt dieser Box. Die Box bewegt sich beim Drehen nicht. Nur wenn die gedrehte Lage mit Wand oder Stapel kollidiert, probiert eine feste Tabelle bis zu vier Ausweichpositionen (*Wall Kicks*).

### Wie Polimetris dreht
Jeder Stein bekommt eine Box der Kantenlänge k = größte Ausdehnung. Die Startlage (flachste Lage, flache Seite unten) wird mittig in die Box gelegt, abgerundet. Die übrigen Lagen entstehen durch Drehen der Box: (x, y) ↦ (k − 1 − y, x); Spiegeln im freien Modus ist (x, y) ↦ (k − 1 − x, y). Beim Drehen bleibt die Box stehen.

**Ausweichen (Wall Kicks), eine Regel für alle Größen.** Passt die gedrehte Lage nicht, probiert das Spiel Verschiebungen (dx, dy) mit |dx| + |dy| ≤ ⌈k/2⌉ und höchstens einer Reihe nach unten. Reihenfolge: kürzere Verschiebung zuerst; bei gleicher Länge erst die ohne Schritt nach unten, dann die waagerechtere, dann die bevorzugte Seite (Rechtsdrehung probiert zuerst links, Linksdrehung zuerst rechts). Die SRS-Tabellen von Tetris übernimmt Polimetris bewusst nicht: Sie gelten nur für Tetrominos und würden eine Größe anders behandeln als die übrigen.

Vorher drehte das Spiel um die Mitte der Bounding-Box und rundete bei Rechtsdrehung immer ab. Ein 3 × 2-Stein wanderte dadurch bei jeder zweiten Rechtsdrehung eine Spalte nach links.

### Satz 9 (Drehen ohne Wandern)
(a) Viermal in dieselbe Richtung drehen bringt jeden Stein exakt an seinen Ausgangsort zurück.
(b) Bei einer einzelnen Drehung ohne Ausweichen verschiebt sich die Mitte der Bounding-Box um höchstens eine halbe Zelle in jeder Richtung.
(c) Für die sieben Tetrominos sind Startlage und alle vier Drehlagen in der Box identisch mit dem SRS. (Die Ausweichpositionen folgen der einheitlichen Regel oben, nicht den SRS-Tabellen.)

**Beweis.** (a) Die Drehung der Box ist eine Bijektion der Boxzellen mit Ordnung 4, und die Box bewegt sich nicht.
(b) Sei p = ((k−1)/2, (k−1)/2) der Boxmittelpunkt und e die Abweichung der Bounding-Box-Mitte von p. In der Startlage ist eine Seite gleich k, also ist eine Komponente von e gleich 0 und die andere 0 oder −½ (Abrundung). Drehen um p dreht e um 90°: (eₓ, e_y) ↦ (−e_y, eₓ). Die Verschiebung ist die Differenz zweier solcher Vektoren mit je einer Nullkomponente, also in jeder Komponente höchstens ½.
(c) Abrunden legt T, J, L, S, Z in die oberen zwei Reihen der 3 × 3-Box und I in die zweite Reihe der 4 × 4-Box, genau wie im SRS. Die Drehung um den Boxmittelpunkt ist die SRS-Drehung. ∎

Eine halbe Zelle Verschiebung ist bei Steinen mit gerader und ungerader Seitenlänge unvermeidbar, weil Zellen nur auf ganzen Positionen liegen können. Das gerade I wechselt deshalb auch in Tetris zwischen zwei Spalten. Der Test prüft (a) und (b) für jeden Stein der Größen 4 bis 8 in beiden Sätzen und (c) gegen die SRS-Tabellen.

### Satz 10 (ein Regelwerk für alle Größen)
Alle Regeln sind für jede Größenmenge S gleich gebildet, mit n = max S: Erzeugung, Steinsatz, Startlage (flachste Lage, flache Seite unten, oben mittig), Drehbox der Kantenlänge k, Ausweichliste aus k und Drehrichtung, Beutel mit jedem Stein genau einmal pro Runde, fairer Tausch, Feldgröße W = max(10, 2n + 2), H = max(20, 2W), Vorberechnung und Punktewertung. Das wählbare schmale Feld hat für jede Größe W = n + 1 und dieselbe Höhe; auch dort gelten die Sätze, denn sie setzen nur W ≥ Ausdehnung voraus. Daraus folgt eine Spiegelsymmetrie: Spiegelt man im freien Steinsatz Feld und Stein an der senkrechten Mittelachse und dreht in die Gegenrichtung, entsteht genau das Spiegelbild der ursprünglichen Drehung.

**Beweis der Spiegelsymmetrie.** Spiegeln vertauscht Rechts- und Linksdrehung in der Box: Für die Boxspiegelung S und die Boxdrehung D gilt D ∘ S = S ∘ D⁻¹. Der Boxursprung bleibt beim Drehen fest, im Spiegelbild liegt er bei W − x₀ − k. Die Ausweichliste für die Gegenrichtung ist das Spiegelbild der ursprünglichen Liste (dx ↦ −dx, Reihenfolge gleich, weil die Regel nur die bevorzugte Seite tauscht). Also wird im Spiegelbild genau die gespiegelte erste passende Verschiebung gewählt. ∎

Der Steinsatz einer Mischung ist die Vereinigung der Steinsätze ihrer Größen. Drehbox und Ausweichliste hängen nur vom einzelnen Stein ab. Satz 1 bis 3, 8 und 9 gelten darum Stein für Stein unverändert.

Weil kein Satz dieses Dokuments eine bestimmte Größe voraussetzt, gelten alle Beweise für jede Größe gleichermaßen. Der Test prüft, dass kein Stein eine Sonderregel trägt, und die Spiegelsymmetrie an zufälligen Lagen für n = 4 bis 8.

---

## 7. Vorberechnete Daten

Die Formen (Satz 1–3) und das Ergebnis der Vorberechnung (Satz 4 und 8) für die Standardfelder hängen nur von der Größenmenge, dem Modus und der Feldgröße ab, nicht vom Spielverlauf. Sie stehen deshalb fest in `data.js`. Das ändert nichts an den Sätzen: Die Tests (Gruppe *Statische Daten*) erzeugen alle Formen und alle Prüfungen ohne `data.js` neu und verlangen Gleichheit, Form für Form und Zahl für Zahl. Die Beweise gelten also für genau die Daten, mit denen gespielt wird.

## Tests ausführen

```sh
node tests/run.js          # vollständig, schreibt tests/ERGEBNIS.md
node tests/run.js --quick  # schneller, kleinere Simulation
```

Keine Abhängigkeiten außer Node.js ab Version 18.
