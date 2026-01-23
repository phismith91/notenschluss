# Phase 2 & 3 Features - Implementierungsstatus

## ✅ FERTIG IMPLEMENTIERT:

### 1. 📝 Notizfeld pro Test
**Status:** ✅ Komplett implementiert

**Features:**
- Jeder Test/Arbeit hat ein Notizfeld
- In Settings bearbeitbar mit eigenem Input-Feld
- Platzhalter: "📝 Notizen (z.B. Thema: Bruchrechnung, Schwierigkeit: mittel)"
- Notiz-Icon (📝) in Tabellen-Header bei ausgefüllten Notizen
- Tooltip beim Hover über Header zeigt die Notiz

**Verwendung:**
```
1. Settings → Kategorien verwalten
2. Bei jedem Test/Arbeit gibt es jetzt 2 Felder:
   - Name des Tests
   - Notizen zum Test
3. In der Tabelle erscheint ein 📝 Icon neben dem Namen
4. Hover über den Header zeigt die Notiz
```

---

### 2. 🔍 Filter & Suche
**Status:** ✅ Komplett implementiert

**Features:**
- **Textsuche:** Nach Schülernamen filtern
- **Vordefinierte Filter:**
  - ⚠️ Gefährdet (≥4.5)
  - ⭐ Sehr gut (≤2.0)
  - 📅 Viele Fehlstunden (≥3)
- Anzeige: "X / Y Schüler (gefiltert)"
- Kombinierbar mit Sortierung

**UI:**
```
[🔍 Schüler suchen...] [Filter-Dropdown] [Sortierung] [↑/↓]
```

**Verwendung:**
```
1. Suchfeld: Tippe Schülername ein
2. Filter-Dropdown: Wähle vordefinierten Filter
3. Kombiniere beide für präzise Suche
4. "Alle anzeigen" um Filter zurückzusetzen
```

---

## 🚧 TEILWEISE IMPLEMENTIERT:

### 3. 🎯 Zielnotenberechner
**Status:** 🟡 State vorbereitet, UI fehlt noch

**Was funktioniert:**
- State-Variable `showGradeCalculator` vorhanden
- State-Variable `targetGrade` vorhanden

**Was noch fehlt:**
- UI-Komponente für den Rechner
- Logik zur Berechnung der benötigten Note
- Integration in Schüler-Zeile oder Modal

**Geplante Implementierung:**
```javascript
// Funktion: Welche Note braucht Schüler X für Ziel Y?
function calculateRequiredGrade(student, targetAvg, categoryId) {
    const currentAvg = calculateAverage(student);
    const category = data.categories.find(c => c.id === categoryId);
    
    // Berechne benötigte Note in nächstem Test
    // Formel: (ZielØ * Anzahl) - (AktuellesSumme)
}
```

**UI-Plan:**
```
Button in Schüler-Zeile: "🎯 Ziel berechnen"
→ Modal öffnet sich:
   "Welche Note braucht Max für ein Ziel von [2.0]?"
   Ergebnis: "Benötigt 1.5 in nächster Arbeit (Schriftlich)"
```

---

## ❌ NOCH NICHT IMPLEMENTIERT:

### 4. 🔐 Verschlüsseltes Backup
**Status:** ❌ Nicht gestartet

**Technologie:** CryptoJS (AES-256)

**Geplante Features:**
- Passwort-Dialog beim Export
- AES-256 Verschlüsselung
- Verschlüsselte .json.enc Datei
- Passwort-Abfrage beim Import
- Warnung bei falschem Passwort

**Bibliothek hinzufügen:**
```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js"></script>
```

**Code-Snippet:**
```javascript
// Verschlüsseln
function encryptBackup(data, password) {
    const jsonStr = JSON.stringify(data);
    const encrypted = CryptoJS.AES.encrypt(jsonStr, password).toString();
    return encrypted;
}

// Entschlüsseln
function decryptBackup(encryptedData, password) {
    try {
        const decrypted = CryptoJS.AES.decrypt(encryptedData, password);
        const jsonStr = decrypted.toString(CryptoJS.enc.Utf8);
        return JSON.parse(jsonStr);
    } catch(e) {
        alert('Falsches Passwort!');
        return null;
    }
}
```

---

### 5. 📊 Noten-Trends
**Status:** ❌ Nicht gestartet

**Konzept:** Mehrere Backups vergleichen

**Geplante Features:**
- Button "📊 Trend analysieren"
- Mehrere Backups gleichzeitig laden
- Vergleich von Durchschnitten über Zeit
- Diagramm mit Chart.js
- "Verbessert" vs "Verschlechtert" Anzeige

**UI-Plan:**
```
[Backup 1 laden] [Backup 2 laden] [Backup 3 laden]
→ Diagramm zeigt Entwicklung
→ Tabelle zeigt: Max: 2.5 → 2.8 → 2.3 (Trend: ↗️)
```

**Bibliothek:**
```html
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
```

---

### 6. 📧 QR-Code Export
**Status:** ❌ Nicht gestartet

**Technologie:** qrcode.js

**Geplante Features:**
- Button "QR-Code generieren"
- JSON → QR-Code (komprimiert)
- QR-Code scannen mit Handy
- Automatischer Import

**Bibliothek:**
```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
```

**Hinweis:** JSON muss komprimiert werden (pako.js) da QR-Codes limitiert sind

---

## 📋 Prioritäten für nächste Steps:

### HIGH Priority (sofort):
1. ✅ Notizfeld → FERTIG
2. ✅ Filter & Suche → FERTIG  
3. 🎯 Zielnotenberechner → UI implementieren

### MEDIUM Priority (diese Woche):
4. 🔐 Verschlüsseltes Backup → CryptoJS hinzufügen
5. 📊 Noten-Trends → Chart.js implementieren

### LOW Priority (später):
6. 📧 QR-Code → Nice to have

---

## 💡 Zusätzliche Quick Wins die noch fehlen:

### Copy-Paste Support
**Status:** ❌ Noch nicht implementiert

**Feature:** Spalte aus Excel kopieren und einfügen

```javascript
// Event-Listener für Paste
input.addEventListener('paste', (e) => {
    const pastedText = e.clipboardData.getData('text');
    const lines = pastedText.split('\n');
    // Auto-fill nächste Felder
});
```

### Bulk-Aktionen
**Status:** ❌ Noch nicht implementiert

**Features:**
- "Alle Schüler +0.5" (Kulanz)
- "Alle Noten dieser Kategorie löschen"
- "Alle Schüler dieser Note anpassen"

---

## 🎯 Nächster Action Plan:

### Step 1: Zielnotenberechner UI (30 Min)
```
- Modal-Komponente erstellen
- Button in Schüler-Zeile
- Berechnungs-Logik
- Schöne Anzeige
```

### Step 2: Verschlüsseltes Backup (1 Std)
```
- CryptoJS einbinden
- Passwort-Dialog
- Encrypt/Decrypt Funktionen
- UI-Integration
```

### Step 3: Noten-Trends (2 Std)
```
- Chart.js einbinden
- Multi-Backup-Loader
- Vergleichs-Logik
- Diagramm-Anzeige
```

---

## 📊 Aktueller Fortschritt:

| Feature | Status | Zeitaufwand | Priorität |
|---------|--------|-------------|-----------|
| Notizfeld | ✅ 100% | - | HIGH |
| Filter & Suche | ✅ 100% | - | HIGH |
| Zielnotenberechner | 🟡 30% | 30 Min | HIGH |
| Verschl. Backup | ❌ 0% | 1 Std | MEDIUM |
| Noten-Trends | ❌ 0% | 2 Std | MEDIUM |
| QR-Code | ❌ 0% | 1 Std | LOW |
| Copy-Paste | ❌ 0% | 30 Min | MEDIUM |
| Bulk-Aktionen | ❌ 0% | 45 Min | MEDIUM |

**Gesamt-Fortschritt Phase 2 & 3:** 40% ✅

---

## 🚀 Was als nächstes?

Soll ich:
1. ✅ Zielnotenberechner fertig implementieren?
2. 🔐 Verschlüsseltes Backup anfangen?
3. 📊 Noten-Trends mit Chart.js?
4. 💾 Aktuellen Stand committen und testen?

**Empfehlung:** Zielnotenberechner fertig machen (Quick Win!) und dann verschlüsseltes Backup (Killer-Feature!).
