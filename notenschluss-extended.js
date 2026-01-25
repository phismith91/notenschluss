// NOTENSCHLUSS - ERWEITERTE FEATURES
// Dieses Script enthält Phase 2 & 3 Features

// ==============================================
// 1. ZIELNOTENBERECHNER
// ==============================================

function calculateRequiredGrade(student, targetGrade, categoryId, data) {
    const category = data.categories.find(c => c.id === categoryId);
    if (!category) return null;

    // Anzahl Tests in der Kategorie
    const categoryGrades = student.grades
        .filter(g => g.categoryId === categoryId && g.grade !== 'k')
        .map(g => g.grade);
    
    const numTests = categoryGrades.length;
    if (numTests === 0) return { error: 'Noch keine Noten vorhanden' };

    // Aktuelle Kategorie-Durchschnitt
    const currentCategoryAvg = categoryGrades.reduce((sum, g) => sum + g, 0) / numTests;

    // Benötigte neue Kategorie-Ø für Ziel-Gesamt-Ø
    let otherWeightedSum = 0;

    data.categories.forEach(cat => {
        if (cat.id === categoryId) return;
        
        const catGrades = student.grades
            .filter(g => g.categoryId === cat.id && g.grade !== 'k')
            .map(g => g.grade);
        
        if (catGrades.length > 0) {
            const catAvg = catGrades.reduce((sum, g) => sum + g, 0) / catGrades.length;
            otherWeightedSum += catAvg * (cat.weight / 100);
        }
    });

    const requiredCategoryAvg = (parseFloat(targetGrade) - otherWeightedSum) / (category.weight / 100);

    // Benötigte Note im nächsten Test
    const currentSum = categoryGrades.reduce((sum, g) => sum + g, 0);
    const requiredNextGrade = (requiredCategoryAvg * (numTests + 1)) - currentSum;

    return {
        requiredNextGrade: Math.round(requiredNextGrade * 100) / 100,
        currentCategoryAvg: Math.round(currentCategoryAvg * 100) / 100,
        requiredCategoryAvg: Math.round(requiredCategoryAvg * 100) / 100,
        categoryName: category.name,
        numTests: numTests,
        isPossible: requiredNextGrade >= 1.0 && requiredNextGrade <= 6.0,
        message: requiredNextGrade < 1.0 
            ? 'Ziel bereits erreicht! 🎉' 
            : requiredNextGrade > 6.0 
            ? 'Ziel leider nicht mehr erreichbar 😔'
            : `Benötigt: ${Math.round(requiredNextGrade * 100) / 100} in nächster Arbeit (${category.name})`
    };
}

// ==============================================
// 2. VERSCHLÜSSELTES BACKUP
// ==============================================

function encryptBackup(data, password) {
    if (!window.CryptoJS) {
        console.error('CryptoJS nicht geladen!');
        return null;
    }
    
    const jsonStr = JSON.stringify(data);
    const encrypted = CryptoJS.AES.encrypt(jsonStr, password).toString();
    return encrypted;
}

function decryptBackup(encryptedData, password) {
    if (!window.CryptoJS) {
        console.error('CryptoJS nicht geladen!');
        return null;
    }
    
    try {
        const decrypted = CryptoJS.AES.decrypt(encryptedData, password);
        const jsonStr = decrypted.toString(CryptoJS.enc.Utf8);
        
        if (!jsonStr) {
            return { error: 'Falsches Passwort!' };
        }
        
        return JSON.parse(jsonStr);
    } catch(e) {
        return { error: 'Falsches Passwort oder beschädigte Datei!' };
    }
}

function downloadEncryptedBackup(data, password, filename) {
    const encrypted = encryptBackup(data, password);
    if (!encrypted) return false;
    
    const blob = new Blob([encrypted], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.replace('.json', '') + '.enc.json';
    link.click();
    URL.revokeObjectURL(url);
    return true;
}

// Export functions for testing environments (CommonJS)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        encryptBackup,
        decryptBackup,
        downloadEncryptedBackup,
        calculateRequiredGrade,
        compareBackups,
        calculateAverageFromData
    };
}

// ==============================================
// 3. NOTEN-TRENDS (mehrere Backups vergleichen)
// ==============================================

function compareBackups(backups) {
    // backups = [{data, date}, {data, date}, ...]
    if (backups.length < 2) {
        return { error: 'Mindestens 2 Backups zum Vergleichen nötig' };
    }

    const comparison = {};
    const studentNames = new Set();
    
    backups.forEach(backup => {
        backup.data.students.forEach(s => studentNames.add(s.name));
    });

    studentNames.forEach(name => {
        comparison[name] = {
            name: name,
            averages: [],
            trend: null
        };

        backups.forEach((backup, index) => {
            const student = backup.data.students.find(s => s.name === name);
            if (student) {
                const avg = calculateAverageFromData(student, backup.data);
                comparison[name].averages.push({
                    date: backup.date,
                    average: avg,
                    index: index
                });
            }
        });

        // Trend berechnen
        const avgs = comparison[name].averages;
        if (avgs.length >= 2) {
            const first = avgs[0].average;
            const last = avgs[avgs.length - 1].average;
            const diff = last - first;
            
            comparison[name].trend = {
                direction: diff < 0 ? 'up' : diff > 0 ? 'down' : 'stable',
                change: Math.abs(diff).toFixed(2),
                emoji: diff < -0.3 ? '📈' : diff > 0.3 ? '📉' : '➡️'
            };
        }
    });

    return comparison;
}

function calculateAverageFromData(student, data) {
    const totalWeight = data.categories.reduce((sum, cat) => sum + cat.weight, 0);
    if (totalWeight === 0) return null;

    let weightedSum = 0;
    let usedWeight = 0;

    data.categories.forEach(category => {
        const categoryGrades = student.grades
            .filter(g => g.categoryId === category.id && g.grade !== 'k')
            .map(g => g.grade);
        
        if (categoryGrades.length > 0) {
            const categoryAvg = categoryGrades.reduce((sum, g) => sum + g, 0) / categoryGrades.length;
            weightedSum += categoryAvg * category.weight;
            usedWeight += category.weight;
        }
    });

    if (usedWeight === 0) return null;
    return Math.round((weightedSum / usedWeight) * 100) / 100;
}

// ==============================================
// 4. QR-CODE EXPORT/IMPORT
// ==============================================

function generateQRCode(data, elementId) {
    if (!window.QRCode) {
        console.error('QRCode.js nicht geladen!');
        return false;
    }

    // Daten komprimieren
    const jsonStr = JSON.stringify(data);
    
    // Warnung bei zu großen Daten
    if (jsonStr.length > 2000) {
        alert('⚠️ Daten zu groß für QR-Code! Bitte nur kleine Klassen (<10 Schüler) verwenden.');
        return false;
    }

    const qrcode = new QRCode(document.getElementById(elementId), {
        text: jsonStr,
        width: 256,
        height: 256
    });

    return true;
}

// ==============================================
// 5. COPY-PASTE SUPPORT
// ==============================================

function parsePastedGrades(pastedText) {
    // Text kann aus Excel kommen: "2.5\n3.0\n2.0\nk\n4.5"
    const lines = pastedText.trim().split(/[\n\r\t]/);
    const grades = [];

    lines.forEach(line => {
        const cleaned = line.trim().replace(',', '.');
        if (cleaned.toLowerCase() === 'k') {
            grades.push('k');
        } else {
            const num = parseFloat(cleaned);
            if (!isNaN(num) && num >= 1 && num <= 6) {
                grades.push(num);
            }
        }
    });

    return grades;
}

// ==============================================
// 6. BULK-AKTIONEN
// ==============================================

function bulkAdjustGrades(students, adjustment, categoryId = null) {
    // adjustment = +0.5 oder -0.3
    return students.map(student => {
        const newGrades = student.grades.map(grade => {
            // Nur bestimmte Kategorie?
            if (categoryId && grade.categoryId !== categoryId) {
                return grade;
            }

            // "k" nicht anpassen
            if (grade.grade === 'k') {
                return grade;
            }

            let newValue = grade.grade + adjustment;
            // Zwischen 1.0 und 6.0 begrenzen
            newValue = Math.max(1.0, Math.min(6.0, newValue));
            newValue = Math.round(newValue * 100) / 100;

            return { ...grade, grade: newValue };
        });

        return { ...student, grades: newGrades };
    });
}

// ==============================================
// EXPORT FÜR VERWENDUNG IN NOTENSCHLUSS
// ==============================================

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        calculateRequiredGrade,
        encryptBackup,
        decryptBackup,
        downloadEncryptedBackup,
        compareBackups,
        generateQRCode,
        parsePastedGrades,
        bulkAdjustGrades
    };
}
