# Kopie aus truegames-core

Stand: 23.12.2026 · Status: abgenommen

Diese Dateien stammen unverändert aus dem Repo `byoernn/truegames-core`, Version 0.8.0, Commit `639d309`. Polimetris lädt nichts von fremden Servern. Darum liegt das Diagnose-Modul als Kopie hier.

| Datei | Inhalt |
| --- | --- |
| `src/client/diag.js` | `createDiag()`: Diagnose im Browser |
| `src/client/files.js` | `saveFile()`: Datei speichern, ab App-Version 2 über die TrueGames-App |
| `src/shared/diag.js` | Datenmodell, Schwärzung mit `redact()` |
| `src/shared/engine.js`, `rng.js`, `names.js` | nur für `CORE_VERSION`, von `diag.js` importiert |

So aktualisierst du die Kopie:

1. Kopiere die 6 Dateien aus `truegames-core/src/` an dieselben Pfade hier.
2. Trage Version und Commit oben ein.
3. Zähle `VERSION` in `sw.js` hoch.

Diese Dateien darfst du hier nicht ändern. Änderungen gehören nach `truegames-core`.
