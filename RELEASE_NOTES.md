Notenschluss — Release v1.1.0 (Release 2)

Highlights
---------
- SEO deutlich verbessert: strukturierte Daten, bessere Metadaten und neue SEO-Landingpage für Lehrkräfte.
- Vorschau in Suchmaschinen und Social Media optimiert (Open Graph/Twitter Bilder und Meta-Infos).
- Stabilere Frontend-Basis durch korrigierte React-Shim-Exporte.

Neue Funktionen
---------------
- Neue Landingpage für organische Suche: [notenmanager-fuer-lehrer.html](notenmanager-fuer-lehrer.html) mit Fokus auf Notenmanager, Datenschutz und Lehrkräfte-Use-Cases.
- Interne Verlinkung aus [index.html](index.html) zur Landingpage ergänzt.
- FAQ- und SoftwareApplication-Schema in HTML integriert für bessere Suchmaschinen-Auswertung.
- Noscript-Inhalt für Crawlbarkeit und Basis-Content erweitert.

Verbesserungen
--------------
- Open-Graph- und Twitter-Preview aktualisiert (inkl. konsistenter Bild-/Meta-Nutzung).
- Sitemap-Datumsangaben verfeinert.
- HTML-Inhalte sprachlich und strukturell für SEO/UX überarbeitet.

Fehlerbehebungen
----------------
- React-/ReactDOM-Hook-Exporte in den Shims korrigiert, um Laufzeit-/Build-Probleme zu vermeiden.
- Input-Handling robuster gemacht.

Commit-Übersicht (2026-03-21)
-----------------------------
- 03d78e4: Update HTML files for improved SEO and user experience
- 7800d29: Update Open Graph and Twitter images, refine sitemap dates, and enhance input handling
- 644be3e: fix: ensure proper export of React and ReactDOM hooks in shims
- 0186e4c: Add new skills for performance optimization, ambitious design

Test-Checklist vor Tagging
--------------------------
- [ ] Rich Results Test für Startseite und Landingpage erfolgreich.
- [ ] Open-Graph-Vorschau für beide Seiten geprüft (Titel, Beschreibung, Bild).
- [ ] Lighthouse SEO auf [index.html](index.html) und [notenmanager-fuer-lehrer.html](notenmanager-fuer-lehrer.html) ohne kritische Fehler.
- [ ] Interner Link von [index.html](index.html) zur Landingpage erreichbar.


---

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
