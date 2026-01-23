# 📊 Notenschluss

**Notenschluss** ist ein kostenloser, datenschutzfreundlicher Notenmanager für Lehrer. Alle Daten bleiben 100% lokal auf deinem Gerät – keine Cloud, kein Server, kein Tracking.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-1.0.0-green.svg)

---

## ✨ Features

### 📝 Notenverwaltung
- **Unbegrenzte Schüler** pro Klasse
- **Flexible Kategorien** (z.B. Schriftlich, Mündlich, Praktisch)
- **Individuelle Gewichtung** pro Kategorie
- **Beliebig viele Tests** pro Kategorie
- **Automatische Durchschnittsberechnung** (gewichtet)
- **"k" für kranke Schüler** (wird aus Berechnung ausgeschlossen)
- **Fehlstunden-Tracking** (automatische Zählung)
- **Komma UND Punkt** als Dezimaltrennzeichen

### 📊 Statistiken & Analyse
- **Klassendurchschnitt** auf einen Blick
- **Beste/Schlechteste Note** Anzeige
- **Visueller Notenspiegel** mit Balkendiagramm
- **Notenverteilung** (1er, 2er, 3er, etc.)
- **Sortierung** nach Name oder Durchschnitt

### 🎨 Darstellung
- **Farbcodierung** der Durchschnitte (optional)
- **Dark Mode** für abendliche Korrekturen
- **Responsive Design** - funktioniert auf allen Geräten
- **Druckansicht** optimiert (Querformat)

### 💾 Import/Export
- **Excel-Export** mit Formatierung
- **JSON-Backup** mit Versionierung (Datum + Uhrzeit)
- **Mehrere Klassen** verwalten (Backup-System)

### ⚙️ Weitere Features
- **Undo/Redo** (Ctrl+Z / Ctrl+Y)
- **Vorlagen** (Grundschule, Gymnasium, Sport)
- **Rundungsmodi** (Standard, Auf, Ab, Keine)
- **Barrierefreiheit** (WCAG 2.1)

---

## 🚀 Demo & Installation

### Online Demo
➡️ **[notenschluss.github.io](https://notenschluss.github.io)** (Beispiel-URL)

### Lokale Installation
1. **Datei herunterladen:**
   ```bash
   git clone https://github.com/[username]/notenschluss.git
   ```

2. **Im Browser öffnen:**
   - Öffne `notenmanager.html` in deinem Browser
   - Fertig! Keine Installation nötig

3. **USB-Stick verwenden:**
   - Kopiere `notenmanager.html` auf USB-Stick
   - Funktioniert auf jedem PC ohne Installation

---

## 💡 Verwendung

### Schnellstart
1. **Klasseninfo eingeben** (Name, Fach, Schuljahr, Lehrer)
2. **Schüler hinzufügen**
3. **Noten eintragen** (Zahlen oder "k" für krank)
4. **Fertig!** Durchschnitte werden automatisch berechnet

### Mehrere Klassen verwalten
1. Klasse A eingeben → **"Backup speichern"** → `10a_Mathe_2025-01-23_14-30-45.json`
2. **"Neue Klasse"** Button klicken
3. Klasse B eingeben → **"Backup speichern"** → `10b_Deutsch_2025-01-23_15-00-12.json`
4. Zum Wechseln: **"Backup laden"** → Datei auswählen

### Workflow für Zeugnisse
1. Noten eintragen
2. **Statistik-Tab** öffnen → Notenverteilung prüfen
3. **"Statistiken drucken"** → PDF für Zeugniskonferenz
4. **Excel-Export** → Für Archivierung

---

## 🔒 Datenschutz

### 100% Lokal
- **Keine Server** - Alle Daten bleiben auf deinem Gerät
- **Keine Cloud** - Keine Synchronisation, keine Übertragung
- **Kein Tracking** - Keine Cookies, keine Analytics
- **DSGVO-konform** - Ohne zusätzliche Maßnahmen

### Was wird gespeichert?
- Alle Daten werden im **LocalStorage deines Browsers** gespeichert
- Daten bleiben dauerhaft auf deinem Gerät
- Nur du hast Zugriff darauf

### Externe Dienste
- **CDN-Bibliotheken:** React, Babel, SheetJS (nur beim ersten Laden)
- **Keine Datenübertragung:** Es werden keine Noten an externe Dienste gesendet

---

## 🛠️ Technische Details

### Tech-Stack
- **Frontend:** React 18 (via CDN)
- **Datenspeicherung:** LocalStorage API
- **Excel-Export:** SheetJS (XLSX.js)
- **Styling:** Pure CSS

### Browser-Kompatibilität
- ✅ Chrome/Edge (empfohlen)
- ✅ Firefox
- ✅ Safari
- ✅ Opera

### Dateistruktur
```
notenschluss/
├── notenmanager.html     # Hauptanwendung (single file)
├── datenschutz.html      # Datenschutzerklärung
├── impressum.html        # Impressum (Template)
├── README.md             # Diese Datei
└── tests/                # Unit Tests (optional)
```

---

## 🧪 Testing

Unit Tests können mit einfachen HTML/JavaScript Tools durchgeführt werden:

```html
<!-- Beispiel: test.html -->
<script>
function testCalculateAverage() {
    const student = {
        grades: [
            { grade: 2.0 },
            { grade: 3.0 },
            { grade: 'k' } // sollte ignoriert werden
        ]
    };
    const result = calculateAverage(student);
    console.assert(result === 2.5, "Durchschnitt sollte 2.5 sein");
}
</script>
```

---

## 📋 Roadmap

### Geplante Features
- [ ] PDF-Export (nativ, ohne Druckdialog)
- [ ] Notentendenzen (2+, 3-)
- [ ] Diagramme (Chart.js Integration)
- [ ] Offline-App (PWA)
- [ ] Multi-Tab-Support für Klassen
- [ ] Export-Templates

---

## 🤝 Beitragen

Contributions sind willkommen! 

### So kannst du helfen:
1. **Fork** das Repository
2. **Branch** erstellen: `git checkout -b feature/AmazingFeature`
3. **Commit** deine Änderungen: `git commit -m 'Add AmazingFeature'`
4. **Push** zum Branch: `git push origin feature/AmazingFeature`
5. **Pull Request** öffnen

### Bug Reports
- Nutze [GitHub Issues](https://github.com/[username]/notenschluss/issues)
- Beschreibe das Problem genau
- Screenshots sind hilfreich!

---

## 📄 Lizenz

MIT License - siehe [LICENSE](LICENSE) Datei

---

## 💖 Support

Wenn dir Notenschluss hilft, freue ich mich über Unterstützung:

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/philsmith91)

---

## 📞 Kontakt

- **Website:** [notenschluss.github.io](https://notenschluss.github.io)
- **Issues:** [GitHub Issues](https://github.com/[username]/notenschluss/issues)
- **E-Mail:** [deine-email@example.com]

---

## 🙏 Credits

- Entwickelt mit ❤️ für Lehrer
- React von Facebook
- SheetJS von SheetJS LLC
- Icons: Unicode Emojis

---

**Made with ❤️ for teachers | [GitHub](https://github.com/[username]/notenschluss)**
