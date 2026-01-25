Notenschluss — Release v1.0.0 (Release 1)

Highlights
---------
- Erstveröffentlichung: stabiles, datenschutzfreundliches Noten-Management-Tool für Lehrkräfte.
- Voll funktionsfähiger Dark Mode mit hoher Kontrastgüte und konsistentem Aussehen.
- Ein-Klick Fehler-Reporting (E‑Mail + GitHub Issues) und deutschsprachige Issue‑Templates.
- Einfaches Hinzufügen von Tests/Arbeiten direkt aus der Tabelle (Modal mit Kategorie‑Dropdown).
- Neues Hilfesystem + Anleitung im UI inklusive Cache‑/Fehlerbehebung.

Neue Funktionen
---------------
- UI: Schnell‑Button ➕ (Aktionen) — öffnet ein Modal zum Hinzufügen eines Tests/Arbeits mit Kategorie‑Dropdown und Namensfeld.
- Cache‑Management: **🧹 Cache löschen**‑Button entfernt lokale Einstellungen (mit Bestätigung).
- Noten‑Shortcuts: Datenmodell vereinfacht auf 2 Felder (Kürzel + Beschreibung); Eingabe & Export nutzen jetzt die Beschreibung.
- Supportseite & Footer‑Link: Lehrerfreundliche Fehler‑Meldung per Mail und Issue‑Link.
- Issue Templates: Deutsche Vorlagen für Bug Reports & Feature Requests.

Fehlerbehebungen
----------------
- Accessibility: Tabpanel- und Heading‑Struktur korrigiert; WCAG‑konforme Farben im Light/Dark Mode.
- Dark Mode: Alle Dialoge, Buttons, Tabellen und Inputs auf hohen Kontrast umgestellt; Inkonsistente Initialisierung behoben.
- Layout: .settings-card / .category-item fixes (min-width:0, flex-wrap) verhindern Überlaufen von Eingabefeldern.
- Usability: Doppelte Lösch‑Buttons entfernt; bessere Tab/Border‑Darstellung im Dark Mode.
- Build: Rebundling mit esbuild; aktualisiertes `dist/app.js` committed.

Dev / Ops & SEO
---------------
- Domain‑Migration vollständig: Alle Verweise auf https://notenschluss.de (Sitemap & robots.txt angepasst).
- `.gitignore` hinzugefügt (node_modules).

Anleitung & Hilfe (im UI)
-------------------------
- Neuer Abschnitt "🧹 Cache & Fehlerbehebung" in Anleitung: Backup → Cache löschen → Seite neu laden; Hinweise für Browser‑Site‑Data.

Bekannte Punkte / Hinweise
--------------------------
- HTTPS: Let's Encrypt Zertifikat wird von GitHub Pages automatisch bereitgestellt (kann kurze Verzögerung haben).
- Optional: Modal Styling kann noch in CSS‑Klassen ausgelagert (Refactor möglich).

Test‑Checklist vor Release
--------------------------
- [ ] Dark Mode initial und nach Toggle geprüft (Dialoge, Buttons, Tabellen).
- [ ] Shortcut‑Kürzel funktionieren in Noteneingabe, Export & Hilfeanzeigen.
- [ ] Modal zum Hinzufügen von Tests: Kategorie auswählbar, Name angelegt, Tabelle aktualisiert.
- [ ] Cache löschen und JSON‑Backup/Restore getestet.
- [ ] Sitemap, robots.txt und Footer‑Links verweisen auf notenschluss.de


---

Erstellt automatisch durch Release-Prozess via VS Code helper
