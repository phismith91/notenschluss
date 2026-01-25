        // Check if libraries loaded
        if (typeof React === 'undefined' || typeof ReactDOM === 'undefined') {
            document.getElementById('root').innerHTML = `
                <div style="max-width: 600px; margin: 50px auto; padding: 30px; background: #ffebee; border-radius: 8px; font-family: Arial, sans-serif;">
                    <h2 style="color: #c62828; margin-bottom: 15px;">⚠️ Fehler beim Laden</h2>
                    <p style="margin-bottom: 15px;">Die benötigten Bibliotheken konnten nicht geladen werden.</p>
                    <p style="margin-bottom: 15px;"><strong>Mögliche Ursachen:</strong></p>
                    <ul style="margin-bottom: 15px;">
                        <li>Keine Internetverbindung</li>
                        <li>Firewall oder Adblocker blockiert CDN-Links</li>
                        <li>Browser zu alt (benötigt Chrome, Firefox, Edge oder Safari)</li>
                    </ul>
                    <p><strong>Lösung:</strong> Stelle sicher, dass du mit dem Internet verbunden bist und versuche es erneut.</p>
                </div>
            `;
        } else {
            // App code starts here
        const { useState, useEffect } = React;

        // LocalStorage Helper
        const STORAGE_KEY = 'notenmanager_data';

        const loadData = () => {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                return JSON.parse(stored);
            }
            return {
                classInfo: { name: '', subject: '', year: '', teacher: '' },
                categories: [
                    {
                        id: 1,
                        name: 'Schriftlich',
                        weight: 60,
                        assignments: [
                            { id: 1, name: 'Schriftlich 1', notes: '' }
                        ]
                    },
                    { 
                        id: 2, 
                        name: 'Mündlich', 
                        weight: 40,
                        assignments: [
                            { id: 1, name: 'Note 1', notes: '' }
                        ]
                    }
                ],
                students: [],
                roundingMode: 'standard', // standard, up, down, none
                colorGrading: {
                    enabled: false,
                    ranges: [
                        { max: 1.5, color: '#4caf50', label: 'Sehr gut' },
                        { max: 2.5, color: '#8bc34a', label: 'Gut' },
                        { max: 3.5, color: '#ffc107', label: 'Befriedigend' },
                        { max: 4.5, color: '#ff9800', label: 'Ausreichend' },
                        { max: 6.0, color: '#f44336', label: 'Mangelhaft' }
                    ]
                }
            };
        };

        const saveData = (data) => {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        };

        // Hauptkomponente
        function NotenManager() {
            const [data, setData] = useState(loadData());
            const [activeTab, setActiveTab] = useState('students');
            const [newStudentName, setNewStudentName] = useState('');
            const [showHelp, setShowHelp] = useState(false);
            const [sortMode, setSortMode] = useState('name'); // 'name' or 'average'
            const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'
            const [filterText, setFilterText] = useState('');
            const [filterMode, setFilterMode] = useState('none'); // 'none', 'failing', 'excellent', 'absences'
            const [showGradeCalculator, setShowGradeCalculator] = useState(false);
            const [targetGrade, setTargetGrade] = useState('2.0');
            const [darkMode, setDarkMode] = useState(() => {
                const saved = localStorage.getItem('notenmanager_darkmode');
                return saved ? JSON.parse(saved) : false;
            });
            const [quickEntryMode, setQuickEntryMode] = useState(false);
            const [quickEntryFocus, setQuickEntryFocus] = useState({ studentIndex: 0, categoryId: null, assignmentId: null });
            const [history, setHistory] = useState([]);
            const [historyIndex, setHistoryIndex] = useState(-1);
            const [passwordModal, setPasswordModal] = useState({
                show: false,
                mode: 'export', // 'export' or 'import'
                password: '',
                confirmPassword: '',
                showPassword: false,
                file: null
            });

            // Modal: Add Assignment (Test/Arbeit)
            const [showAddAssignmentModal, setShowAddAssignmentModal] = useState(false);
            const [modalAssignmentCategoryId, setModalAssignmentCategoryId] = useState(null);
            const [modalAssignmentName, setModalAssignmentName] = useState('');
            
            const openAddAssignmentModal = (defaultCategoryId) => {
                setModalAssignmentCategoryId(defaultCategoryId || (data.categories[0] && data.categories[0].id) || null);
                setModalAssignmentName('');
                setShowAddAssignmentModal(true);
            };

            const closeAddAssignmentModal = () => {
                setShowAddAssignmentModal(false);
                setModalAssignmentName('');
                setModalAssignmentCategoryId(null);
            };

            const confirmAddAssignmentModal = () => {
                if (!modalAssignmentName || !modalAssignmentCategoryId) {
                    alert('Bitte Kategorie und Namen angeben.');
                    return;
                }
                addAssignment(modalAssignmentCategoryId, modalAssignmentName);
                closeAddAssignmentModal();
            };
            const [customShortcuts, setCustomShortcuts] = useState(() => {
                const saved = localStorage.getItem('notenmanager_shortcuts');
                return saved ? JSON.parse(saved) : [
                    { shortcut: 'k', description: 'krank' }
                ];
            });

            // Daten speichern bei jeder Änderung
            useEffect(() => {
                saveData(data);
                // History für Undo/Redo
                if (historyIndex === -1 || JSON.stringify(data) !== JSON.stringify(history[historyIndex])) {
                    const newHistory = history.slice(0, historyIndex + 1);
                    newHistory.push(JSON.parse(JSON.stringify(data)));
                    if (newHistory.length > 50) newHistory.shift(); // Max 50 Schritte
                    setHistory(newHistory);
                    setHistoryIndex(newHistory.length - 1);
                }
            }, [data]);

            // Dark Mode speichern und Klasse anwenden
            useEffect(() => {
                localStorage.setItem('notenmanager_darkmode', JSON.stringify(darkMode));
                if (darkMode) {
                    document.body.classList.add('dark-mode');
                    document.body.style.background = '#1a1a1a';
                } else {
                    document.body.classList.remove('dark-mode');
                    document.body.style.background = '#f5f5f5';
                }
            }, [darkMode]);

            // Initialisiere Dark Mode beim Start
            useEffect(() => {
                if (darkMode) {
                    document.body.classList.add('dark-mode');
                    document.body.style.background = '#1a1a1a';
                }
            }, []);

            // Custom Shortcuts speichern
            useEffect(() => {
                localStorage.setItem('notenmanager_shortcuts', JSON.stringify(customShortcuts));
            }, [customShortcuts]);

            // Undo
            const undo = () => {
                if (historyIndex > 0) {
                    setHistoryIndex(historyIndex - 1);
                    setData(JSON.parse(JSON.stringify(history[historyIndex - 1])));
                }
            };

            // Redo
            const redo = () => {
                if (historyIndex < history.length - 1) {
                    setHistoryIndex(historyIndex + 1);
                    setData(JSON.parse(JSON.stringify(history[historyIndex + 1])));
                }
            };

            // Keyboard Shortcuts
            useEffect(() => {
                const handleKeyPress = (e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                        e.preventDefault();
                        undo();
                    }
                    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                        e.preventDefault();
                        redo();
                    }
                };
                window.addEventListener('keydown', handleKeyPress);
                return () => window.removeEventListener('keydown', handleKeyPress);
            }, [historyIndex, history]);

            // Klassen-Info aktualisieren
            const updateClassInfo = (field, value) => {
                setData(prev => ({
                    ...prev,
                    classInfo: { ...prev.classInfo, [field]: value }
                }));
            };

            // Kategorie hinzufügen
            const addCategory = () => {
                const newId = Math.max(0, ...data.categories.map(c => c.id)) + 1;
                setData(prev => ({
                    ...prev,
                    categories: [...prev.categories, { 
                        id: newId, 
                        name: 'Neue Kategorie', 
                        weight: 0,
                        assignments: [{ id: 1, name: 'Note 1' }]
                    }]
                }));
            };

            // Assignment hinzufügen (optional mit Name)
            const addAssignment = (categoryId, assignmentName) => {
                setData(prev => ({
                    ...prev,
                    categories: prev.categories.map(cat => {
                        if (cat.id !== categoryId) return cat;
                        const newAssignmentId = Math.max(0, ...cat.assignments.map(a => a.id)) + 1;
                        return {
                            ...cat,
                            assignments: [...cat.assignments, { 
                                id: newAssignmentId, 
                                name: assignmentName ? assignmentName : `${cat.name} ${newAssignmentId}`,
                                notes: ''
                            }]
                        };
                    })
                }));
            };

            // Assignment umbenennen
            const renameAssignment = (categoryId, assignmentId, newName) => {
                setData(prev => ({
                    ...prev,
                    categories: prev.categories.map(cat => {
                        if (cat.id !== categoryId) return cat;
                        return {
                            ...cat,
                            assignments: cat.assignments.map(a =>
                                a.id === assignmentId ? { ...a, name: newName } : a
                            )
                        };
                    })
                }));
            };

            // Hilfsfunktionen für Custom Shortcuts
            const isShortcut = (gradeValue) => {
                if (typeof gradeValue !== 'string') return false;
                return customShortcuts.some(s => s.shortcut.toLowerCase() === gradeValue.toLowerCase());
            };

            const getShortcutLabel = (gradeValue) => {
                const val = typeof gradeValue === 'string' ? gradeValue : String(gradeValue);
                const shortcut = customShortcuts.find(s => s.shortcut && s.shortcut.toLowerCase() === val.toLowerCase());
                return shortcut ? (shortcut.description || shortcut.label || shortcut.shortcut) : gradeValue;
            };

            // Assignment Notizen aktualisieren
            const updateAssignmentNotes = (categoryId, assignmentId, notes) => {
                setData(prev => ({
                    ...prev,
                    categories: prev.categories.map(cat => {
                        if (cat.id !== categoryId) return cat;
                        return {
                            ...cat,
                            assignments: cat.assignments.map(a =>
                                a.id === assignmentId ? { ...a, notes: notes } : a
                            )
                        };
                    })
                }));
            };

            // Assignment löschen
            const deleteAssignment = (categoryId, assignmentId) => {
                setData(prev => ({
                    ...prev,
                    categories: prev.categories.map(cat => {
                        if (cat.id !== categoryId) return cat;
                        return {
                            ...cat,
                            assignments: cat.assignments.filter(a => a.id !== assignmentId)
                        };
                    }),
                    students: prev.students.map(student => ({
                        ...student,
                        grades: student.grades.filter(g => 
                            !(g.categoryId === categoryId && g.assignmentId === assignmentId)
                        )
                    }))
                }));
            };

            // Kategorie aktualisieren
            const updateCategory = (id, field, value) => {
                setData(prev => ({
                    ...prev,
                    categories: prev.categories.map(cat =>
                        cat.id === id ? { ...cat, [field]: value } : cat
                    )
                }));
            };

            // Kategorie löschen
            const deleteCategory = (id) => {
                if (!confirm('Kategorie wirklich löschen? Alle Noten dieser Kategorie gehen verloren!')) return;
                setData(prev => ({
                    ...prev,
                    categories: prev.categories.filter(cat => cat.id !== id),
                    students: prev.students.map(student => ({
                        ...student,
                        grades: student.grades.filter(g => g.categoryId !== id)
                    }))
                }));
            };

            // Schüler hinzufügen
            const addStudent = () => {
                if (!newStudentName.trim()) return;
                const newId = Math.max(0, ...data.students.map(s => s.id)) + 1;
                setData(prev => ({
                    ...prev,
                    students: [...prev.students, {
                        id: newId,
                        name: newStudentName.trim(),
                        grades: [],
                        notes: ''
                    }]
                }));
                setNewStudentName('');
            };

            // Schüler löschen
            const deleteStudent = (id) => {
                if (!confirm('Schüler wirklich löschen?')) return;
                setData(prev => ({
                    ...prev,
                    students: prev.students.filter(s => s.id !== id)
                }));
            };

            // Note hinzufügen/aktualisieren
            const updateGrade = (studentId, categoryId, assignmentId, value) => {
                setData(prev => ({
                    ...prev,
                    students: prev.students.map(student => {
                        if (student.id !== studentId) return student;
                        
                        const existingGradeIndex = student.grades.findIndex(
                            g => g.categoryId === categoryId && g.assignmentId === assignmentId
                        );
                        const newGrades = [...student.grades];
                        
                        if (value === '') {
                            // Leeres Feld = Note löschen
                            if (existingGradeIndex >= 0) {
                                newGrades.splice(existingGradeIndex, 1);
                            }
                        } else {
                            // Prüfe auf Custom Shortcuts
                            const matchedShortcut = customShortcuts.find(s => s.shortcut.toLowerCase() === value.toLowerCase());
                            if (matchedShortcut) {
                                // Shortcut gefunden (z.B. "k" für krank)
                                if (existingGradeIndex >= 0) {
                                    newGrades[existingGradeIndex] = { categoryId, assignmentId, grade: matchedShortcut.shortcut.toLowerCase() };
                                } else {
                                    newGrades.push({ categoryId, assignmentId, grade: matchedShortcut.shortcut.toLowerCase() });
                                }
                            } else {
                                // Komma durch Punkt ersetzen für Zahlen
                                const normalizedValue = value.replace(',', '.').trim();

                                // Wenn der Nutzer gerade einen Dezimaltrenner eingibt (z.B. "2." oder "2,")
                                // behalten wir den Roh‑String, damit das Eingabefeld den Punkt/Komma nicht sofort entfernt.
                                if (normalizedValue === '.' || value.endsWith('.') || value.endsWith(',')) {
                                    if (existingGradeIndex >= 0) {
                                        newGrades[existingGradeIndex] = { categoryId, assignmentId, grade: value };
                                    } else {
                                        newGrades.push({ categoryId, assignmentId, grade: value });
                                    }
                                } else {
                                    const grade = parseFloat(normalizedValue);
                                    if (!isNaN(grade)) {
                                        if (existingGradeIndex >= 0) {
                                            newGrades[existingGradeIndex] = { categoryId, assignmentId, grade };
                                        } else {
                                            newGrades.push({ categoryId, assignmentId, grade });
                                        }
                                    } else {
                                        // Ungültige Eingabe als Rohstring speichern, damit der Nutzer korrigieren kann
                                        if (existingGradeIndex >= 0) {
                                            newGrades[existingGradeIndex] = { categoryId, assignmentId, grade: value };
                                        } else {
                                            newGrades.push({ categoryId, assignmentId, grade: value });
                                        }
                                    }
                                }
                            }
                        }
                        
                        return { ...student, grades: newGrades };
                    })
                }));
            };

            // Bemerkung aktualisieren
            const updateNotes = (studentId, notes) => {
                setData(prev => ({
                    ...prev,
                    students: prev.students.map(student =>
                        student.id === studentId ? { ...student, notes } : student
                    )
                }));
            };

            // Durchschnitt berechnen
            const calculateAverage = (student) => {
                const totalWeight = data.categories.reduce((sum, cat) => sum + cat.weight, 0);
                if (totalWeight === 0) return null;

                let weightedSum = 0;
                let usedWeight = 0;

                data.categories.forEach(category => {
                    // Alle Noten dieser Kategorie sammeln (über alle Assignments), Shortcuts ignorieren
                    const categoryGrades = student.grades
                        .filter(g => g.categoryId === category.id && !isShortcut(g.grade))
                        .map(g => {
                            if (typeof g.grade === 'number') return g.grade;
                            const parsed = parseFloat(String(g.grade).replace(',', '.'));
                            return isNaN(parsed) ? null : parsed;
                        })
                        .filter(g => g !== null);
                    
                    if (categoryGrades.length > 0) {
                        // Durchschnitt aller Noten in dieser Kategorie
                        const categoryAvg = categoryGrades.reduce((sum, g) => sum + g, 0) / categoryGrades.length;
                        weightedSum += categoryAvg * category.weight;
                        usedWeight += category.weight;
                    }
                });

                if (usedWeight === 0) return null;

                const avg = weightedSum / usedWeight;

                switch (data.roundingMode) {
                    case 'up':
                        return Math.ceil(avg * 100) / 100;
                    case 'down':
                        return Math.floor(avg * 100) / 100;
                    case 'standard':
                        return Math.round(avg * 100) / 100;
                    case 'none':
                        return Math.round(avg * 1000) / 1000;
                    default:
                        return Math.round(avg * 100) / 100;
                }
            };

            // Farbe für Dark Mode anpassen - NUR helle Farben abdunkeln
            // Farbe für Durchschnitt ermitteln
            const getGradeColor = (average) => {
                if (!data.colorGrading.enabled || average === null) return null;
                
                for (const range of data.colorGrading.ranges) {
                    if (average <= range.max) {
                        return range.color;
                    }
                }
                return null;
            };

            // Schüler sortieren und filtern
            const getSortedStudents = () => {
                let students = [...data.students];
                
                // Textfilter (Name)
                if (filterText) {
                    students = students.filter(s => 
                        s.name.toLowerCase().includes(filterText.toLowerCase())
                    );
                }
                
                // Modus-Filter
                if (filterMode === 'failing') {
                    // Nur Schüler mit Note >= 4.5
                    students = students.filter(s => {
                        const avg = calculateAverage(s);
                        return avg !== null && avg >= 4.5;
                    });
                } else if (filterMode === 'excellent') {
                    // Nur Schüler mit Note <= 2.0
                    students = students.filter(s => {
                        const avg = calculateAverage(s);
                        return avg !== null && avg <= 2.0;
                    });
                } else if (filterMode === 'absences') {
                    // Nur Schüler mit >= 3 Fehlstunden
                    students = students.filter(s => countAbsences(s.id) >= 3);
                }
                
                // Sortierung
                if (sortMode === 'name') {
                    students.sort((a, b) => {
                        const comparison = a.name.localeCompare(b.name, 'de');
                        return sortOrder === 'asc' ? comparison : -comparison;
                    });
                } else if (sortMode === 'average') {
                    students.sort((a, b) => {
                        const avgA = calculateAverage(a) || 999;
                        const avgB = calculateAverage(b) || 999;
                        const comparison = avgA - avgB;
                        return sortOrder === 'asc' ? comparison : -comparison;
                    });
                }
                
                return students;
            };

            // Klassen-Statistiken berechnen
            const getClassStatistics = () => {
                const averages = data.students
                    .map(s => calculateAverage(s))
                    .filter(avg => avg !== null);
                
                if (averages.length === 0) return null;
                
                const sum = averages.reduce((acc, avg) => acc + avg, 0);
                const classAverage = sum / averages.length;
                const best = Math.min(...averages);
                const worst = Math.max(...averages);
                
                // Notenspiegel
                const gradeDistribution = {
                    '1': averages.filter(a => a >= 1.0 && a < 1.5).length,
                    '2': averages.filter(a => a >= 1.5 && a < 2.5).length,
                    '3': averages.filter(a => a >= 2.5 && a < 3.5).length,
                    '4': averages.filter(a => a >= 3.5 && a < 4.5).length,
                    '5': averages.filter(a => a >= 4.5 && a < 5.5).length,
                    '6': averages.filter(a => a >= 5.5).length
                };
                
                return {
                    classAverage,
                    best,
                    worst,
                    gradeDistribution,
                    totalStudents: data.students.length,
                    studentsWithGrades: averages.length
                };
            };

            // Excel Export
            const exportToExcel = () => {
                // Headers aufbauen mit allen Assignments
                const headers = ['Name'];
                data.categories.forEach(cat => {
                    cat.assignments.forEach(assignment => {
                        headers.push(`${cat.name} - ${assignment.name}`);
                    });
                    headers.push(`${cat.name} Ø`);
                });
                headers.push('Gesamtdurchschnitt', 'Fehlstunden', 'Bemerkungen');
                
                const rows = data.students.map(student => {
                    const row = [student.name];
                    
                    // Noten pro Assignment und Kategorie-Durchschnitte
                    data.categories.forEach(category => {
                        const categoryGrades = [];
                        
                        // Einzelne Assignments
                        category.assignments.forEach(assignment => {
                            const grade = student.grades.find(
                                g => g.categoryId === category.id && g.assignmentId === assignment.id
                            );
                            if (grade) {
                                row.push(isShortcut(grade.grade) ? getShortcutLabel(grade.grade) : grade.grade);
                                if (!isShortcut(grade.grade)) {
                                    categoryGrades.push(grade.grade);
                                }
                            } else {
                                row.push('');
                            }
                        });
                        
                        // Kategorie-Durchschnitt
                        if (categoryGrades.length > 0) {
                            const catAvg = categoryGrades.reduce((sum, g) => sum + g, 0) / categoryGrades.length;
                            row.push(parseFloat(catAvg.toFixed(2)));
                        } else {
                            row.push('');
                        }
                    });
                    
                    // Gesamtdurchschnitt
                    const avg = calculateAverage(student);
                    row.push(avg !== null ? parseFloat(avg.toFixed(2)) : '');
                    
                    // Fehlstunden
                    row.push(countAbsences(student.id) || 0);
                    
                    // Bemerkungen
                    row.push(student.notes || '');
                    
                    return row;
                });

                const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
                
                // Spaltenbreiten automatisch anpassen
                const colWidths = [{ wch: 25 }]; // Name breiter
                data.categories.forEach(cat => {
                    cat.assignments.forEach(() => colWidths.push({ wch: 8 })); // Noten
                    colWidths.push({ wch: 12 }); // Kategorie Ø
                });
                colWidths.push({ wch: 15 }); // Gesamtdurchschnitt
                colWidths.push({ wch: 12 }); // Fehlstunden
                colWidths.push({ wch: 35 }); // Bemerkungen breiter
                ws['!cols'] = colWidths;
                
                // Zellen-Formatierung
                const range = XLSX.utils.decode_range(ws['!ref']);
                for (let R = range.s.r; R <= range.e.r; ++R) {
                    for (let C = range.s.c; C <= range.e.c; ++C) {
                        const cell_address = XLSX.utils.encode_cell({ r: R, c: C });
                        if (!ws[cell_address]) continue;
                        
                        // Header-Zeile
                        if (R === 0) {
                            ws[cell_address].s = {
                                font: { bold: true, sz: 11 },
                                fill: { fgColor: { rgb: "E8F5E9" } },
                                alignment: { horizontal: "center", vertical: "center", wrapText: true },
                                border: {
                                    top: { style: "thin", color: { rgb: "000000" } },
                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                    left: { style: "thin", color: { rgb: "000000" } },
                                    right: { style: "thin", color: { rgb: "000000" } }
                                }
                            };
                        } else {
                            // Daten-Zeilen
                            ws[cell_address].s = {
                                alignment: { 
                                    horizontal: C === 0 ? "left" : (C === range.e.c ? "left" : "center"),
                                    vertical: "center"
                                },
                                border: {
                                    top: { style: "thin", color: { rgb: "CCCCCC" } },
                                    bottom: { style: "thin", color: { rgb: "CCCCCC" } },
                                    left: { style: "thin", color: { rgb: "CCCCCC" } },
                                    right: { style: "thin", color: { rgb: "CCCCCC" } }
                                }
                            };
                            
                            // Durchschnittsspalten hervorheben
                            const isDurchschnitt = headers[C].includes('Ø') || headers[C] === 'Gesamtdurchschnitt';
                            if (isDurchschnitt && typeof ws[cell_address].v === 'number') {
                                ws[cell_address].s.font = { bold: true };
                                ws[cell_address].s.fill = { fgColor: { rgb: "FFF3E0" } };
                            }
                        }
                    }
                }
                
                // Worksheet-Eigenschaften
                ws['!margins'] = { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 };
                ws['!printHeader'] = [0, 0]; // Erste Zeile als Wiederholungszeile beim Drucken
                
                const wb = XLSX.utils.book_new();
                wb.Props = {
                    Title: `${data.classInfo.name || 'Klasse'} - ${data.classInfo.subject || 'Fach'}`,
                    Subject: "Notenliste",
                    Author: "Notenmanager",
                    CreatedDate: new Date()
                };
                XLSX.utils.book_append_sheet(wb, ws, "Noten");
                
                const filename = `${data.classInfo.name || 'Klasse'}_${data.classInfo.subject || 'Fach'}_${data.classInfo.year || 'Jahr'}.xlsx`;
                XLSX.writeFile(wb, filename);
            };

            // JSON Export (für Backup)
            const exportToJSON = () => {
                const now = new Date();
                const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
                const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-'); // HH-MM-SS
                
                const dataStr = JSON.stringify(data, null, 2);
                const dataBlob = new Blob([dataStr], { type: 'application/json' });
                const url = URL.createObjectURL(dataBlob);
                const link = document.createElement('a');
                link.href = url;
                
                // Dateiname mit Version und Timestamp
                const className = data.classInfo.name || 'Klasse';
                const subject = data.classInfo.subject || 'Fach';
                link.download = `${className}_${subject}_${dateStr}_${timeStr}.json`;
                
                link.click();
                URL.revokeObjectURL(url);
            };

            // Verschlüsseltes Backup exportieren
            const exportEncryptedBackup = () => {
                if (!window.CryptoJS) {
                    alert('Verschlüsselung nicht verfügbar! Bitte Seite neu laden.');
                    return;
                }
                setPasswordModal({
                    show: true,
                    mode: 'export',
                    password: '',
                    confirmPassword: '',
                    showPassword: false,
                    file: null
                });
            };

            const performEncryptedExport = () => {
                const { password, confirmPassword } = passwordModal;

                if (password.length < 6) {
                    alert('❌ Passwort zu kurz! Mindestens 6 Zeichen erforderlich.');
                    return;
                }

                if (password !== confirmPassword) {
                    alert('❌ Passwörter stimmen nicht überein!');
                    return;
                }

                try {
                    const jsonStr = JSON.stringify(data);
                    const encrypted = CryptoJS.AES.encrypt(jsonStr, password).toString();

                    const now = new Date();
                    const dateStr = now.toISOString().split('T')[0];
                    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
                    const className = data.classInfo.name || 'Klasse';
                    const subject = data.classInfo.subject || 'Fach';

                    const blob = new Blob([encrypted], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `${className}_${subject}_${dateStr}_${timeStr}_encrypted.enc`;
                    link.click();
                    URL.revokeObjectURL(url);

                    setPasswordModal({ ...passwordModal, show: false });
                    alert('✅ Verschlüsseltes Backup erstellt!\n\n⚠️ Passwort nicht vergessen!');
                } catch (e) {
                    alert('❌ Fehler beim Verschlüsseln: ' + e.message);
                }
            };

            // Verschlüsseltes Backup importieren
            const importEncryptedBackup = (file) => {
                if (!window.CryptoJS) {
                    alert('Verschlüsselung nicht verfügbar! Bitte Seite neu laden.');
                    return;
                }
                setPasswordModal({
                    show: true,
                    mode: 'import',
                    password: '',
                    confirmPassword: '',
                    showPassword: false,
                    file: file
                });
            };

            const performEncryptedImport = () => {
                const { password, file } = passwordModal;

                if (!file) {
                    alert('❌ Keine Datei ausgewählt!');
                    return;
                }

                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const encrypted = e.target.result;
                        const decrypted = CryptoJS.AES.decrypt(encrypted, password);
                        const jsonStr = decrypted.toString(CryptoJS.enc.Utf8);

                        if (!jsonStr) {
                            alert('❌ Falsches Passwort oder beschädigte Datei!');
                            return;
                        }

                        const importedData = JSON.parse(jsonStr);

                        if (data.students.length > 0) {
                            if (!confirm('⚠️ Backup laden? Aktuelle Daten werden überschrieben!')) {
                                return;
                            }
                        }

                        setData(importedData);
                        setPasswordModal({ ...passwordModal, show: false });
                        alert('✅ Verschlüsseltes Backup erfolgreich geladen!');
                    } catch (e) {
                        alert('❌ Fehler beim Entschlüsseln: Falsches Passwort oder beschädigte Datei!');
                    }
                };
                reader.readAsText(file);
            };

            // JSON Import
            const importFromJSON = (file) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const importedData = JSON.parse(e.target.result);
                        // Validierung
                        if (importedData.classInfo && importedData.categories && importedData.students) {
                            if (confirm('Alle aktuellen Daten werden überschrieben. Fortfahren?')) {
                                setData(importedData);
                                saveData(importedData);
                                alert('Daten erfolgreich importiert!');
                            }
                        } else {
                            alert('Ungültiges Dateiformat!');
                        }
                    } catch (error) {
                        alert('Fehler beim Importieren: ' + error.message);
                    }
                };
                reader.readAsText(file);
            };

            // Daten zurücksetzen
            const resetData = () => {
                if (!confirm('Wirklich alle Daten löschen? Dies kann nicht rückgängig gemacht werden!')) return;
                const emptyData = {
                    classInfo: { name: '', subject: '', year: '', teacher: '' },
                    categories: [
                        {
                            id: 1,
                            name: 'Schriftlich',
                            weight: 60,
                            assignments: [{ id: 1, name: 'Schriftlich 1' }]
                        },
                        { 
                            id: 2, 
                            name: 'Mündlich', 
                            weight: 40,
                            assignments: [{ id: 1, name: 'Note 1' }]
                        }
                    ],
                    students: [],
                    roundingMode: 'standard',
                    colorGrading: {
                        enabled: false,
                        ranges: [
                            { max: 1.5, color: '#4caf50', label: 'Sehr gut' },
                            { max: 2.5, color: '#8bc34a', label: 'Gut' },
                            { max: 3.5, color: '#ffc107', label: 'Befriedigend' },
                            { max: 4.5, color: '#ff9800', label: 'Ausreichend' },
                            { max: 6.0, color: '#f44336', label: 'Mangelhaft' }
                        ]
                    }
                };
                setData(emptyData);
                saveData(emptyData);
            };

            // Cache (LocalStorage) löschen - entfernt alle 'notenmanager' Schlüssel
            const clearCache = () => {
                if (!confirm('Cache löschen? Dies entfernt lokale Einstellungen und Daten (LocalStorage). Bitte vorher ein JSON-Backup erstellen. Fortfahren?')) return;
                const keys = Object.keys(localStorage);
                keys.forEach(k => {
                    if (k.startsWith('notenmanager') || k.startsWith('notenschluss')) {
                        localStorage.removeItem(k);
                    }
                });
                alert('Cache wurde geleert. Die Seite wird neu geladen.');
                window.location.reload();
            };

            // Neue Klasse beginnen (mit Speicher-Abfrage)
            const startNewClass = () => {
                if (data.students.length > 0 || data.classInfo.name) {
                    const shouldExport = confirm(
                        '⚠️ Du hast bereits Daten eingegeben!\n\n' +
                        'Möchtest du die aktuelle Klasse als Backup speichern?\n\n' +
                        'OK = Backup wird heruntergeladen, dann neue Klasse\n' +
                        'Abbrechen = Abbrechen'
                    );
                    
                    if (shouldExport) {
                        exportToJSON();
                        setTimeout(() => {
                            if (confirm('Backup gespeichert! Jetzt neue Klasse beginnen?\n\nOK = Neue Klasse\nAbbrechen = Abbrechen')) {
                                resetData();
                            }
                        }, 500);
                    }
                } else {
                    if (confirm('Neue Klasse beginnen?\n\nOK = Neue Klasse\nAbbrechen = Abbrechen')) {
                        resetData();
                    }
                }
            };

            // Template anwenden
            const applyTemplate = (templateName) => {
                const templates = {
                    grundschule: {
                        categories: [
                            { id: 1, name: 'Schriftlich', weight: 50, assignments: [{ id: 1, name: 'Arbeit 1' }] },
                            { id: 2, name: 'Mündlich', weight: 30, assignments: [{ id: 1, name: 'Mitarbeit' }] },
                            { id: 3, name: 'Sonstiges', weight: 20, assignments: [{ id: 1, name: 'Heft' }] }
                        ],
                        roundingMode: 'standard',
                        colorGrading: {
                            enabled: true,
                            ranges: [
                                { max: 1.5, color: '#4caf50', label: 'Sehr gut' },
                                { max: 2.5, color: '#8bc34a', label: 'Gut' },
                                { max: 3.5, color: '#ffc107', label: 'Befriedigend' },
                                { max: 4.5, color: '#ff9800', label: 'Ausreichend' },
                                { max: 6.0, color: '#f44336', label: 'Mangelhaft' }
                            ]
                        }
                    },
                    gymnasium: {
                        categories: [
                            { id: 1, name: 'Klausuren', weight: 50, assignments: [{ id: 1, name: 'Klausur 1' }] },
                            { id: 2, name: 'Mündlich', weight: 50, assignments: [{ id: 1, name: 'Mitarbeit' }] }
                        ],
                        roundingMode: 'standard',
                        colorGrading: {
                            enabled: true,
                            ranges: [
                                { max: 1.5, color: '#4caf50', label: 'Sehr gut' },
                                { max: 2.5, color: '#8bc34a', label: 'Gut' },
                                { max: 3.5, color: '#ffc107', label: 'Befriedigend' },
                                { max: 4.5, color: '#ff9800', label: 'Ausreichend' },
                                { max: 6.0, color: '#f44336', label: 'Mangelhaft' }
                            ]
                        }
                    },
                    sport: {
                        categories: [
                            { id: 1, name: 'Praxis', weight: 70, assignments: [{ id: 1, name: 'Übung 1' }] },
                            { id: 2, name: 'Theorie', weight: 30, assignments: [{ id: 1, name: 'Test 1' }] }
                        ],
                        roundingMode: 'standard',
                        colorGrading: {
                            enabled: true,
                            ranges: [
                                { max: 1.5, color: '#4caf50', label: 'Sehr gut' },
                                { max: 2.5, color: '#8bc34a', label: 'Gut' },
                                { max: 3.5, color: '#ffc107', label: 'Befriedigend' },
                                { max: 4.5, color: '#ff9800', label: 'Ausreichend' },
                                { max: 6.0, color: '#f44336', label: 'Mangelhaft' }
                            ]
                        }
                    }
                };

                if (templates[templateName]) {
                    if (confirm('Template anwenden? Aktuelle Kategorien werden ersetzt (Schüler bleiben erhalten).')) {
                        setData(prev => ({
                            ...prev,
                            categories: templates[templateName].categories,
                            roundingMode: templates[templateName].roundingMode,
                            colorGrading: templates[templateName].colorGrading
                        }));
                    }
                }
            };

            // Fehlstunden zählen
            const countAbsences = (studentId) => {
                const student = data.students.find(s => s.id === studentId);
                if (!student) return 0;
                return student.grades.filter(g => isShortcut(g.grade)).length;
            };

            // Zielnotenberechner
            const calculateRequiredGrade = (student, targetAvg, categoryId, assignmentId) => {
                const category = data.categories.find(c => c.id === categoryId);
                if (!category) return null;

                // Aktuelle Noten in dieser Kategorie
                const categoryGrades = student.grades
                    .filter(g => g.categoryId === categoryId && !isShortcut(g.grade))
                    .map(g => g.grade);
                
                // Aktuelle Summe
                const currentSum = categoryGrades.reduce((sum, g) => sum + g, 0);
                const currentCount = categoryGrades.length;
                
                // Benötigte Note berechnen
                // Formel: (Ziel * (Anzahl+1)) - aktuelle Summe
                const requiredGrade = (targetAvg * (currentCount + 1)) - currentSum;
                {darkMode ? 'container dark-mode' : 'container'}
                return {
                    requiredGrade: requiredGrade,
                    currentAvg: currentCount > 0 ? currentSum / currentCount : null,
                    feasible: requiredGrade >= 1.0 && requiredGrade <= 6.0,
                    categoryName: category.name
                };
            };

            return (
                <div className="container">
                    <header>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '20px' }}>
                            <div>
                                <h1>📊 Notenschluss</h1>
                                {(data.classInfo.name || data.classInfo.subject || data.classInfo.year) && (
                                    <div style={{ fontSize: '16px', color: '#4a4a4a', marginTop: '5px', marginBottom: '10px' }}>
                                        <strong>{data.classInfo.name || 'Klasse'}</strong>
                                        {data.classInfo.subject && ` | ${data.classInfo.subject}`}
                                        {data.classInfo.year && ` | ${data.classInfo.year}`}
                                        {data.classInfo.teacher && (
                                            <span style={{ marginLeft: '10px', fontSize: '14px', color: '#888' }}>
                                                ({data.classInfo.teacher})
                                            </span>
                                        )}
                                    </div>
                                )}
                                <div style={{ 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: '8px', 
                                background: darkMode ? '#2e7d32' : '#e8f5e9', 
                                padding: '8px 16px', 
                                borderRadius: '20px',
                                fontSize: '13px',
                                color: darkMode ? '#a5d6a7' : '#2e7d32',
                                marginTop: '10px'
                            }}>
                                <span style={{ fontSize: '16px' }}>🔒</span>
                                <strong>100% Privat</strong> - Alle Daten bleiben lokal in deinem Browser. Keine Cloud, kein Server.
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <button
                                onClick={undo}
                                disabled={historyIndex <= 0}
                                className="btn btn-secondary"
                                style={{ padding: '8px 12px', opacity: historyIndex <= 0 ? 0.5 : 1 }}
                                title="Rückgängig (Ctrl+Z)"
                            >
                                ↶ Undo
                            </button>
                            <button
                                onClick={redo}
                                disabled={historyIndex >= history.length - 1}
                                className="btn btn-secondary"
                                style={{ padding: '8px 12px', opacity: historyIndex >= history.length - 1 ? 0.5 : 1 }}
                                title="Wiederholen (Ctrl+Y)"
                            >
                                ↷ Redo
                            </button>
                            <button
                                onClick={() => {
                                    setDarkMode(!darkMode);
                                    document.body.classList.toggle('dark-mode');
                                }}
                                className="btn btn-secondary"
                                style={{ padding: '8px 12px', fontSize: '16px' }}
                                title={darkMode ? 'Hell-Modus' : 'Dunkel-Modus'}
                            >
                                {darkMode ? '☀️' : '🌙'}
                            </button>
                            <a 
                                href="https://buymeacoffee.com/philsmith91" 
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    background: '#FFDD00',
                                    color: '#000000',
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    textDecoration: 'none',
                                    fontWeight: '600',
                                    fontSize: '14px',
                                    transition: 'transform 0.2s',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                }}
                                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            >
                                <span style={{ fontSize: '18px' }}>☕</span>
                                Buy me a coffee
                            </a>
                        </div>
                    </div>
                    
                    <div className="header-section">
                        <div className="input-group">
                            <label htmlFor="class-name">Klassenname</label>
                            <input
                                id="class-name"
                                type="text"
                                value={data.classInfo.name}
                                onChange={(e) => updateClassInfo('name', e.target.value)}
                                placeholder="z.B. 10a"
                                aria-label="Klassenname eingeben"
                            />
                        </div>
                        <div className="input-group">
                            <label htmlFor="subject">Fach</label>
                            <input
                                id="subject"
                                type="text"
                                value={data.classInfo.subject}
                                onChange={(e) => updateClassInfo('subject', e.target.value)}
                                placeholder="z.B. Mathematik"
                                aria-label="Fach eingeben"
                            />
                        </div>
                        <div className="input-group">
                            <label htmlFor="school-year">Schuljahr</label>
                            <input
                                id="school-year"
                                type="text"
                                value={data.classInfo.year}
                                onChange={(e) => updateClassInfo('year', e.target.value)}
                                placeholder="z.B. 2024/25"
                                aria-label="Schuljahr eingeben"
                            />
                        </div>
                        <div className="input-group">
                            <label htmlFor="teacher-name">Lehrer/in</label>
                            <input
                                id="teacher-name"
                                type="text"
                                value={data.classInfo.teacher}
                                onChange={(e) => updateClassInfo('teacher', e.target.value)}
                                placeholder="z.B. Frau Müller"
                                aria-label="Lehrername eingeben"
                            />
                        </div>
                    </div>
                    </header>

                    <nav aria-label="Hauptnavigation">
                        <div className="tabs" role="tablist">
                        <button
                            id="tab-students"
                            className={`tab ${activeTab === 'students' ? 'active' : ''}`}
                            onClick={() => setActiveTab('students')}
                            role="tab"
                            aria-label="Schüler und Noten verwalten"
                            aria-selected={activeTab === 'students'}
                            aria-controls="students-panel"
                        >
                            Schüler & Noten
                        </button>
                        <button
                            id="tab-statistics"
                            className={`tab ${activeTab === 'statistics' ? 'active' : ''}`}
                            onClick={() => setActiveTab('statistics')}
                            role="tab"
                            aria-label="Statistiken und Notenspiegel"
                            aria-selected={activeTab === 'statistics'}
                            aria-controls="statistics-panel"
                        >
                            📊 Statistiken
                        </button>
                        <button
                            id="tab-settings"
                            className={`tab ${activeTab === 'settings' ? 'active' : ''}`}
                            onClick={() => setActiveTab('settings')}
                            role="tab"
                            aria-label="Einstellungen öffnen"
                            aria-selected={activeTab === 'settings'}
                            aria-controls="settings-panel"
                        >
                            Einstellungen
                        </button>
                        <button
                            id="tab-help"
                            className={`tab ${activeTab === 'help' ? 'active' : ''}`}
                            onClick={() => setActiveTab('help')}
                            role="tab"
                            aria-label="Anleitung und Hilfe"
                            aria-selected={activeTab === 'help'}
                            aria-controls="help-panel"
                        >
                            ❓ Anleitung
                        </button>
                    </div>
                    </nav>

                    <main id="main-content">

                                        <section
                                            id="students-panel"
                                            role="tabpanel"
                                            aria-labelledby="tab-students"
                                            hidden={activeTab !== 'students'}
                                            style={{ display: activeTab === 'students' ? 'block' : 'none' }}
                                        >
                                        {activeTab === 'students' && (
                                                <>
                            <div className="add-student-section">
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label htmlFor="new-student">Neuer Schüler</label>
                                    <input
                                        id="new-student"
                                        type="text"
                                        value={newStudentName}
                                        onChange={(e) => setNewStudentName(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && addStudent()}
                                        placeholder="Name eingeben..."
                                        aria-label="Namen des neuen Schülers eingeben"
                                    />
                                </div>
                                <button 
                                    className="btn btn-primary" 
                                    onClick={addStudent} 
                                    style={{ marginTop: '20px' }}
                                    aria-label="Schüler zur Liste hinzufügen"
                                >
                                    + Schüler hinzufügen
                                </button>
                            </div>

                            <div className="action-buttons" style={{ marginBottom: '20px' }}>
                                <button 
                                    className="btn btn-success" 
                                    onClick={exportToExcel}
                                    aria-label="Notenliste als Excel-Datei exportieren"
                                    disabled={data.students.length === 0}
                                    style={{ opacity: data.students.length === 0 ? 0.5 : 1 }}
                                >
                                    📥 Excel exportieren
                                </button>
                                <button 
                                    className="btn btn-primary" 
                                    onClick={exportToJSON}
                                    aria-label="Backup als JSON-Datei speichern"
                                >
                                    💾 Backup speichern
                                </button>
                                <button 
                                    className="btn btn-primary" 
                                    onClick={exportEncryptedBackup}
                                    aria-label="Verschlüsseltes Backup speichern"
                                    style={{ background: '#d95b00', color: '#fff' }}
                                    title="Backup mit Passwort schützen"
                                >
                                    🔐 Verschlüsselt speichern
                                </button>
                                <label 
                                    className="btn btn-secondary" 
                                    style={{ cursor: 'pointer', margin: 0 }}
                                    aria-label="Backup-Datei laden"
                                >
                                    📂 Backup laden
                                    <input
                                        type="file"
                                        accept=".json"
                                        onChange={(e) => {
                                            if (e.target.files[0]) {
                                                importFromJSON(e.target.files[0]);
                                                e.target.value = '';
                                            }
                                        }}
                                        style={{ display: 'none' }}
                                        aria-label="JSON-Backup-Datei auswählen"
                                    />
                                </label>
                                <label 
                                    className="btn btn-secondary" 
                                    style={{ cursor: 'pointer', margin: 0, background: '#d95b00', borderColor: '#d95b00', color: '#fff' }}
                                    aria-label="Verschlüsseltes Backup laden"
                                    title="Verschlüsseltes Backup mit Passwort öffnen"
                                >
                                    🔓 Verschlüsselt laden
                                    <input
                                        type="file"
                                        accept=".enc"
                                        onChange={(e) => {
                                            if (e.target.files[0]) {
                                                importEncryptedBackup(e.target.files[0]);
                                                e.target.value = '';
                                            }
                                        }}
                                        style={{ display: 'none' }}
                                        aria-label="Verschlüsselte Backup-Datei auswählen"
                                    />
                                </label>
                                <button 
                                    className="btn btn-primary" 
                                    onClick={startNewClass}
                                    aria-label="Neue Klasse beginnen"
                                    style={{ background: '#9c27b0' }}
                                >
                                    ➕ Neue Klasse
                                </button>
                            </div>

                            {data.students.length === 0 ? (
                                <div className="empty-state">
                                    <div>📚</div>
                                    <h2>Noch keine Schüler</h2>
                                    <p>Füge den ersten Schüler hinzu, um zu starten.</p>
                                </div>
                            ) : (
                                <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '15px' }}>
                                        <div className="student-count">
                                            {getSortedStudents().length} / {data.students.length} Schüler
                                            {filterText || filterMode !== 'none' ? ' (gefiltert)' : ''}
                                            {(() => {
                                                const stats = getClassStatistics();
                                                return stats && (
                                                    <span style={{ marginLeft: '15px', color: '#4a4a4a', fontSize: '13px' }}>
                                                        | Klassendurchschnitt: <strong>{stats.classAverage.toFixed(2)}</strong>
                                                        | Beste: <strong>{stats.best.toFixed(2)}</strong>
                                                        | Schlechteste: <strong>{stats.worst.toFixed(2)}</strong>
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                            <input
                                                type="text"
                                                placeholder="🔍 Schüler suchen..."
                                                value={filterText}
                                                onChange={(e) => setFilterText(e.target.value)}
                                                style={{ 
                                                    padding: '6px 12px', 
                                                    fontSize: '13px', 
                                                    borderRadius: '4px', 
                                                    border: '1px solid #ddd',
                                                    minWidth: '150px'
                                                }}
                                            />
                                            <select
                                                value={filterMode}
                                                onChange={(e) => setFilterMode(e.target.value)}
                                                style={{ 
                                                    padding: '6px 10px', 
                                                    fontSize: '13px', 
                                                    borderRadius: '4px', 
                                                    border: '1px solid #ddd'
                                                }}
                                            >
                                                <option value="none">Alle anzeigen</option>
                                                <option value="failing">⚠️ Gefährdet (≥4.5)</option>
                                                <option value="excellent">⭐ Sehr gut (≤2.0)</option>
                                                <option value="absences">📅 Viele Fehlstunden (≥3)</option>
                                            </select>
                                            <label style={{ fontSize: '13px', color: '#4a4a4a' }}>Sortieren:</label>
                                            <select 
                                                value={sortMode}
                                                onChange={(e) => setSortMode(e.target.value)}
                                                style={{ padding: '6px 10px', fontSize: '13px', borderRadius: '4px', border: '1px solid #ddd' }}
                                                aria-label="Sortierung auswählen"
                                            >
                                                <option value="name">Nach Name</option>
                                                <option value="average">Nach Durchschnitt</option>
                                            </select>
                                            <button
                                                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                                                style={{ 
                                                    padding: '6px 12px', 
                                                    fontSize: '16px', 
                                                    borderRadius: '4px', 
                                                    border: '1px solid #ddd',
                                                    background: 'white',
                                                    cursor: 'pointer'
                                                }}
                                                aria-label={`Sortierreihenfolge: ${sortOrder === 'asc' ? 'Aufsteigend' : 'Absteigend'}`}
                                                title={sortOrder === 'asc' ? 'Aufsteigend' : 'Absteigend'}
                                            >
                                                {sortOrder === 'asc' ? '↑' : '↓'}
                                            </button>
                                            <button
                                                onClick={() => window.print()}
                                                className="btn btn-secondary"
                                                style={{ padding: '6px 12px', fontSize: '13px' }}
                                                aria-label="Notenliste drucken"
                                            >
                                                🖨️ Drucken
                                            </button>
                                            <button
                                                onClick={() => {
                                                    // Wechsel zu Statistik-Tab und dann drucken
                                                    setActiveTab('statistics');
                                                    setTimeout(() => window.print(), 100);
                                                }}
                                                className="btn btn-secondary"
                                                style={{ padding: '6px 12px', fontSize: '13px' }}
                                                aria-label="Statistiken drucken"
                                            >
                                                📊 Statistiken drucken
                                            </button>
                                        </div>
                                    </div>
                                    <div className="table-wrapper" role="region" aria-label="Notentabelle">
                                        <table className="students-table" role="table" aria-label="Schülernoten">
                                            <thead>
                                                <tr role="row">
                                                    <th style={{ position: 'sticky', left: 0, background: '#f8f9fa', zIndex: 10 }}>Name</th>
                                                    {data.categories.map(cat => (
                                                        <React.Fragment key={cat.id}>
                                                            {cat.assignments.map(assignment => (
                                                                <th 
                                                                    key={`${cat.id}-${assignment.id}`}
                                                                    title={assignment.notes ? `📝 ${assignment.notes}` : ''}
                                                                    style={{ cursor: assignment.notes ? 'help' : 'default' }}
                                                                >
                                                                    {assignment.name}
                                                                    {assignment.notes && <span style={{ marginLeft: '4px', fontSize: '12px' }}>📝</span>}
                                                                    <br/>
                                                                    <small style={{ color: '#7f8c8d' }}>({cat.name})</small>
                                                                </th>
                                                            ))}
                                                            <th style={{ background: '#e8f5e9', fontWeight: 'bold' }}>
                                                                {cat.name} Ø
                                                                <br/>
                                                                <small>({cat.weight}%)</small>
                                                            </th>
                                                        </React.Fragment>
                                                    ))}
                                                    <th style={{ background: '#fff3e0', fontWeight: 'bold' }}>Gesamt Ø</th>
                                                    <th style={{ background: '#ffebee' }}>Fehlstunden</th>
                                                    <th>Bemerkungen</th>
                                                    <th>Aktionen</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {getSortedStudents().map(student => {
                                                    const overallAverage = calculateAverage(student);
                                                    const gradeColor = getGradeColor(overallAverage);
                                                    
                                                    return (
                                                        <tr key={student.id}>
                                                            <td style={{ position: 'sticky', left: 0, background: 'white', fontWeight: '500', zIndex: 5 }}>
                                                                {student.name}
                                                            </td>
                                                            {data.categories.map(cat => {
                                                                const categoryGrades = student.grades
                                                                    .filter(g => g.categoryId === cat.id && !isShortcut(g.grade))
                                                                    .map(g => g.grade);
                                                                const categoryAvg = categoryGrades.length > 0
                                                                    ? categoryGrades.reduce((sum, g) => sum + g, 0) / categoryGrades.length
                                                                    : null;
                                                                
                                                                return (
                                                                    <React.Fragment key={cat.id}>
                                                                        {cat.assignments.map(assignment => {
                                                                            const grade = student.grades.find(
                                                                                g => g.categoryId === cat.id && g.assignmentId === assignment.id
                                                                            );
                                                                            return (
                                                                                <td key={`${cat.id}-${assignment.id}`}>
                                                                                    <input
                                                                                        type="text"
                                                                                        inputMode="decimal"
                                                                                        className="grade-input"
                                                                                        value={grade ? grade.grade : ''}
                                                                                        onChange={(e) => updateGrade(student.id, cat.id, assignment.id, e.target.value)}
                                                                                        placeholder="-"
                                                                                        title={`Note (z.B. 2,5 oder 2.5)${customShortcuts.length > 0 ? ' oder Kürzel: ' + customShortcuts.map(s => `"${s.shortcut}"=${s.description || s.label || s.shortcut}`).join(', ') : ''}`}
                                                                                    />
                                                                                </td>
                                                                            );
                                                                        })}
                                                                        <td style={{ background: '#f1f8f4', fontWeight: '600', color: '#27ae60' }}>
                                                                            {categoryAvg !== null ? categoryAvg.toFixed(2) : '-'}
                                                                        </td>
                                                                    </React.Fragment>
                                                                );
                                                            })}
                                                            <td 
                                                                className="average-cell" 
                                                                style={{ 
                                                                    background: gradeColor || '#fff8e1',
                                                                    color: gradeColor ? 'white' : '#d95b00',
                                                                    fontWeight: 'bold'
                                                                }}
                                                            >
                                                                {overallAverage !== null 
                                                                    ? overallAverage.toFixed(2)
                                                                    : '-'}
                                                            </td>
                                                            <td style={{ textAlign: 'center', background: '#ffebee', fontWeight: '600', color: '#c62828' }}>
                                                                {countAbsences(student.id) || '-'}
                                                            </td>
                                                            <td>
                                                                <input
                                                                    type="text"
                                                                    className="notes-input"
                                                                    value={student.notes}
                                                                    onChange={(e) => updateNotes(student.id, e.target.value)}
                                                                    placeholder="Bemerkungen..."
                                                                />
                                                            </td>
                                                            <td style={{ whiteSpace: 'nowrap' }}>
                                                                <button
                                                                    className="btn btn-secondary"
                                                                    onClick={() => {
                                                                        const currentAvg = calculateAverage(student);
                                                                        if (!currentAvg) {
                                                                            alert('Noch keine Noten für Berechnung vorhanden!');
                                                                            return;
                                                                        }
                                                                        
                                                                        const target = prompt(`🎯 Zielnotenberechner für ${student.name}\n\nAktueller Durchschnitt: ${currentAvg.toFixed(2)}\n\nWelche Zielnote soll erreicht werden?`, '2.0');
                                                                        if (!target) return;
                                                                        
                                                                        const targetNum = parseFloat(target.replace(',', '.'));
                                                                        if (isNaN(targetNum) || targetNum < 1 || targetNum > 6) {
                                                                            alert('Ungültige Note! Bitte Wert zwischen 1.0 und 6.0 eingeben.');
                                                                            return;
                                                                        }
                                                                        
                                                                        // Wähle erste Kategorie für Berechnung
                                                                        if (data.categories.length === 0) {
                                                                            alert('Keine Kategorien vorhanden!');
                                                                            return;
                                                                        }
                                                                        
                                                                        const result = calculateRequiredGrade(student, targetNum, data.categories[0].id);
                                                                        
                                                                        if (!result) {
                                                                            alert('Fehler bei der Berechnung!');
                                                                            return;
                                                                        }
                                                                        
                                                                        let message = `📊 Analyse für ${student.name}\n\n`;
                                                                        message += `Aktuelle Note: ${currentAvg.toFixed(2)}\n`;
                                                                        message += `Zielnote: ${targetNum.toFixed(2)}\n\n`;
                                                                        
                                                                        if (result.currentAvg) {
                                                                            message += `${result.categoryName}-Durchschnitt: ${result.currentAvg.toFixed(2)}\n`;
                                                                        }
                                                                        
                                                                        if (currentAvg <= targetNum) {
                                                                            message += `\n✅ Ziel bereits erreicht!`;
                                                                        } else if (!result.feasible) {
                                                                            if (result.requiredGrade < 1) {
                                                                                message += `\n✅ Ziel bereits erreicht!`;
                                                                            } else {
                                                                                message += `\n❌ Ziel nicht mehr erreichbar!\nBenötigte Note: ${result.requiredGrade.toFixed(2)} (außerhalb 1.0-6.0)`;
                                                                            }
                                                                        } else {
                                                                            message += `\n🎯 Benötigte Note im nächsten ${result.categoryName}-Test:\n${result.requiredGrade.toFixed(2)}`;
                                                                        }
                                                                        
                                                                        alert(message);
                                                                    }}
                                                                    style={{ padding: '5px 10px', fontSize: '12px', marginRight: '5px' }}
                                                                    title="Zielnotenberechner"
                                                                >
                                                                    🎯
                                                                </button>

                                                                {/* Schnell-Button: Test/Arbeit zu einer Kategorie hinzufügen */}
                                                                <button
                                                                    className="btn btn-primary"
                                                                    onClick={() => {
                                                                        if (data.categories.length === 0) {
                                                                            alert('Keine Kategorien vorhanden! Bitte erst eine Kategorie anlegen.');
                                                                            return;
                                                                        }

                                                                        // Öffne Modal (Dropdown zeigt Kategorien; erste Kategorie vorausgewählt)
                                                                        openAddAssignmentModal();
                                                                    }}
                                                                    style={{ padding: '5px 8px', fontSize: '12px', marginRight: '5px' }}
                                                                    title="Neuen Test/Arbeit zu einer Kategorie hinzufügen"
                                                                >
                                                                    ➕
                                                                </button>
                                                                <button
                                                                    className="btn btn-danger"
                                                                    onClick={() => deleteStudent(student.id)}
                                                                    style={{ padding: '5px 10px', fontSize: '12px' }}
                                                                >
                                                                    Löschen
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </>
                    )}
                    </section>

                                        <section
                                            id="statistics-panel"
                                            role="tabpanel"
                                            aria-labelledby="tab-statistics"
                                            hidden={activeTab !== 'statistics'}
                                            style={{ display: activeTab === 'statistics' ? 'block' : 'none' }}
                                        >
                                        {activeTab === 'statistics' && (
                                                <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                            <div style={{ marginBottom: '30px', padding: '20px', background: darkMode ? '#3d3d3d' : '#f8f9fa', borderRadius: '8px' }}>
                                <h2 style={{ marginBottom: '10px' }}>
                                    {data.classInfo.name || 'Klasse'} - {data.classInfo.subject || 'Fach'}
                                </h2>
                                <p style={{ color: '#4a4a4a', fontSize: '14px' }}>
                                    Schuljahr: {data.classInfo.year || 'Nicht angegeben'}
                                    {data.classInfo.teacher && ` | Lehrkraft: ${data.classInfo.teacher}`}
                                </p>
                            </div>
                            {(() => {
                                const stats = getClassStatistics();
                                if (!stats) {
                                    return (
                                        <div className="empty-state">
                                            <div>📊</div>
                                            <h2>Noch keine Statistiken verfügbar</h2>
                                            <p>Trage Noten ein, um Statistiken zu sehen.</p>
                                        </div>
                                    );
                                }

                                return (
                                    <>
                                        <h2 style={{ marginBottom: '20px', color: '#2c3e50' }}>Klassenübersicht</h2>
                                        
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                                            <div className="settings-card" style={{ background: '#e3f2fd', textAlign: 'center' }}>
                                                <h3 style={{ fontSize: '14px', color: '#4a4a4a', marginBottom: '10px' }}>Klassendurchschnitt</h3>
                                                <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#1976d2' }}>
                                                    {stats.classAverage.toFixed(2)}
                                                </div>
                                            </div>
                                            
                                            <div className="settings-card" style={{ background: '#e8f5e9', textAlign: 'center' }}>
                                                <h3 style={{ fontSize: '14px', color: '#4a4a4a', marginBottom: '10px' }}>Beste Note</h3>
                                                <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#4caf50' }}>
                                                    {stats.best.toFixed(2)}
                                                </div>
                                            </div>
                                            
                                            <div className="settings-card" style={{ background: '#ffebee', textAlign: 'center' }}>
                                                <h3 style={{ fontSize: '14px', color: '#4a4a4a', marginBottom: '10px' }}>Schlechteste Note</h3>
                                                <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#f44336' }}>
                                                    {stats.worst.toFixed(2)}
                                                </div>
                                            </div>
                                            
                                            <div className="settings-card" style={{ background: '#fff3e0', textAlign: 'center' }}>
                                                <h3 style={{ fontSize: '14px', color: '#4a4a4a', marginBottom: '10px' }}>Schüler</h3>
                                                <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#ff9800' }}>
                                                    {stats.studentsWithGrades}/{stats.totalStudents}
                                                </div>
                                                <div style={{ fontSize: '12px', color: '#4a4a4a', marginTop: '5px' }}>mit Noten</div>
                                            </div>
                                        </div>

                                        <h2 style={{ marginBottom: '20px', color: '#2c3e50' }}>Notenspiegel</h2>
                                        <div className="settings-card">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                                {Object.entries(stats.gradeDistribution).map(([grade, count]) => {
                                                    const percentage = stats.studentsWithGrades > 0 
                                                        ? (count / stats.studentsWithGrades * 100).toFixed(1)
                                                        : 0;
                                                    
                                                    const colors = {
                                                        '1': '#4caf50',
                                                        '2': '#8bc34a',
                                                        '3': '#ffc107',
                                                        '4': '#ff9800',
                                                        '5': '#ff5722',
                                                        '6': '#f44336'
                                                    };
                                                    
                                                    return (
                                                        <div key={grade}>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '14px' }}>
                                                                <span><strong>Note {grade}</strong></span>
                                                                <span>{count} Schüler ({percentage}%)</span>
                                                            </div>
                                                            <div style={{ 
                                                                width: '100%', 
                                                                height: '30px', 
                                                                background: '#f5f5f5', 
                                                                borderRadius: '4px', 
                                                                overflow: 'hidden',
                                                                position: 'relative'
                                                            }}>
                                                                <div style={{ 
                                                                    width: `${percentage}%`, 
                                                                    height: '100%', 
                                                                    background: colors[grade],
                                                                    transition: 'width 0.3s ease',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    paddingLeft: '10px',
                                                                    color: 'white',
                                                                    fontWeight: 'bold',
                                                                    fontSize: '13px'
                                                                }}>
                                                                    {count > 0 && count}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="action-buttons" style={{ marginTop: '30px' }}>
                                            <button
                                                onClick={() => window.print()}
                                                className="btn btn-primary"
                                                aria-label="Statistiken drucken"
                                            >
                                                🖨️ Statistiken drucken
                                            </button>
                                        </div>
                                    </>
                                );
                            })()}
                                                </div>
                                        )}
                                        </section>

                                        <section
                                            id="settings-panel"
                                            role="tabpanel"
                                            aria-labelledby="tab-settings"
                                            hidden={activeTab !== 'settings'}
                                            style={{ display: activeTab === 'settings' ? 'block' : 'none' }}
                                        >
                                            {activeTab === 'settings' && (
                                                <div className="settings-grid">
                                                    <div className="settings-card">
                                                        <h2>🏷️ Noten-Shortcuts</h2>
                                                        <p style={{ fontSize: '14px', marginBottom: '15px', color: '#4a4a4a' }}>
                                                            Definiere Kürzel für besondere Einträge (z.B. "k" für krank). Diese werden nicht in den Durchschnitt eingerechnet.
                                                        </p>
                                                        <div style={{ marginBottom: '15px' }}>
                                                            {customShortcuts.map((shortcut, index) => (
                                                                <div key={index} className="shortcut-row" style={{ marginBottom: '10px' }}>
                                                                    <input
                                                                        className="shortcut-input"
                                                                        type="text"
                                                                        value={shortcut.shortcut}
                                                                        onChange={(e) => {
                                                                            const newShortcuts = [...customShortcuts];
                                                                            newShortcuts[index].shortcut = e.target.value;
                                                                            setCustomShortcuts(newShortcuts);
                                                                        }}
                                                                        placeholder="Kürzel (z.B. k)"
                                                                        style={{ padding: '8px', fontSize: '14px' }}
                                                                        maxLength={3}
                                                                    />
                                                                    {/* Entfernt: separates Label-Feld. Beschreibung dient als Anzeige. */}
                                                                    <input
                                                                        className="description-input"
                                                                        type="text"
                                                                        value={shortcut.description}
                                                                        onChange={(e) => {
                                                                            const newShortcuts = [...customShortcuts];
                                                                            newShortcuts[index].description = e.target.value;
                                                                            setCustomShortcuts(newShortcuts);
                                                                        }}
                                                                        placeholder="Beschreibung/Anzeige"
                                                                        style={{ padding: '8px', fontSize: '14px' }}
                                                                    />
                                                                    <button
                                                                        className="btn btn-danger"
                                                                        onClick={() => {
                                                                            const newShortcuts = customShortcuts.filter((_, i) => i !== index);
                                                                            setCustomShortcuts(newShortcuts);
                                                                        }}
                                                                        style={{ padding: '5px 10px', fontSize: '12px' }}
                                                                    >
                                                                        ✕
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <button
                                                            className="btn btn-primary"
                                                            onClick={() => {
                                                                setCustomShortcuts([...customShortcuts, { shortcut: '', description: '' }]);
                                                            }}
                                                            style={{ padding: '8px 16px', fontSize: '13px' }}
                                                        >
                                                            + Neues Kürzel hinzufügen
                                                        </button>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>📋 Vorlagen (Templates)</h2>
                                                        <p style={{ fontSize: '14px', marginBottom: '15px', color: '#4a4a4a' }}>
                                                            Wähle eine Vorlage für dein Fach (ersetzt nur Kategorien, Schüler bleiben erhalten):
                                                        </p>
                                                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                                            <button className="btn btn-primary" onClick={() => applyTemplate('grundschule')} style={{ padding: '8px 16px', fontSize: '13px' }}>
                                                                🏫 Grundschule
                                                            </button>
                                                            <button className="btn btn-primary" onClick={() => applyTemplate('gymnasium')} style={{ padding: '8px 16px', fontSize: '13px' }}>
                                                                🎓 Gymnasium
                                                            </button>
                                                            <button className="btn btn-primary" onClick={() => applyTemplate('sport')} style={{ padding: '8px 16px', fontSize: '13px' }}>
                                                                ⚽ Sport
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>Notenkategorien & Gewichtung</h2>
                                                        <div className="category-list">
                                                            {data.categories.map(cat => (
                                                                <div key={cat.id} style={{ marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px' }}>
                                                                    <div className="category-item" style={{ marginBottom: '10px' }}>
                                                                        <input
                                                                            type="text"
                                                                            value={cat.name}
                                                                            onChange={(e) => updateCategory(cat.id, 'name', e.target.value)}
                                                                            placeholder="Kategorie-Name"
                                                                            style={{ fontWeight: 'bold', minWidth: 0 }}
                                                                        />
                                                                        <input
                                                                            type="number"
                                                                            value={cat.weight}
                                                                            onChange={(e) => updateCategory(cat.id, 'weight', parseFloat(e.target.value) || 0)}
                                                                            placeholder="Gewichtung %"
                                                                            style={{ width: '100px' }}
                                                                        />
                                                                        <button
                                                                            className="btn btn-danger"
                                                                            onClick={() => deleteCategory(cat.id)}
                                                                            style={{ padding: '5px 10px' }}
                                                                        >
                                                                            ✕
                                                                        </button>
                                                                    </div>
                                                                    
                                                                    <div style={{ marginLeft: '20px' }}>
                                                                        <p style={{ fontSize: '12px', color: '#4a4a4a', marginBottom: '8px' }}>
                                                                            Tests/Arbeiten in dieser Kategorie:
                                                                        </p>
                                                                        {cat.assignments.map(assignment => (
                                                                            <div key={assignment.id} style={{ marginBottom: '15px', padding: '10px', background: '#f8f9fa', borderRadius: '4px' }}>
                                                                                <div style={{ display: 'flex', gap: '8px', marginBottom: '5px', alignItems: 'center' }}>
                                                                                    <input
                                                                                        type="text"
                                                                                        value={assignment.name}
                                                                                        onChange={(e) => renameAssignment(cat.id, assignment.id, e.target.value)}
                                                                                        placeholder="Test/Arbeit Name"
                                                                                        style={{ flex: 1, fontSize: '13px' }}
                                                                                    />
                                                                                    {cat.assignments.length > 1 && (
                                                                                        <button
                                                                                            className="btn btn-secondary"
                                                                                            onClick={() => deleteAssignment(cat.id, assignment.id)}
                                                                                            style={{ padding: '3px 8px', fontSize: '11px' }}
                                                                                            title="Test löschen"
                                                                                        >
                                                                                            ✕
                                                                                        </button>
                                                                                    )}
                                                                                </div>
                                                                                <div style={{ marginTop: '5px' }}>
                                                                                    <input
                                                                                        type="text"
                                                                                        value={assignment.notes || ''}
                                                                                        onChange={(e) => updateAssignmentNotes(cat.id, assignment.id, e.target.value)}
                                                                                        placeholder="📝 Notizen (z.B. Thema: Bruchrechnung, Schwierigkeit: mittel)"
                                                                                        style={{ width: '100%', fontSize: '12px', color: '#4a4a4a', fontStyle: 'italic' }}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                        <button
                                                                            className="btn btn-primary"
                                                                            onClick={() => addAssignment(cat.id)}
                                                                            style={{ padding: '5px 10px', fontSize: '12px', marginTop: '5px' }}
                                                                        >
                                                                            + Test/Arbeit hinzufügen
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <button className="btn btn-primary" onClick={addCategory} style={{ marginTop: '10px' }}>
                                                            + Kategorie hinzufügen
                                                        </button>
                                                        {(() => {
                                                            const totalWeight = data.categories.reduce((sum, cat) => sum + cat.weight, 0);
                                                            const isCorrect = totalWeight === 100;
                                                            return (
                                                                <p style={{ 
                                                                    fontSize: '14px', 
                                                                    fontWeight: '600',
                                                                    color: isCorrect ? '#4caf50' : '#f44336', 
                                                                    marginTop: '15px',
                                                                    padding: '10px',
                                                                    background: isCorrect ? '#e8f5e9' : '#ffebee',
                                                                    borderRadius: '4px'
                                                                }}>
                                                                    Gesamtgewichtung: {totalWeight}%
                                                                    {!isCorrect && ' ⚠️ (Sollte 100% sein!)'}
                                                                </p>
                                                            );
                                                        })()}
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>Rundungseinstellungen</h2>
                                                        <div className="input-group">
                                                            <label>Rundungsmodus</label>
                                                            <select
                                                                value={data.roundingMode}
                                                                onChange={(e) => setData(prev => ({ ...prev, roundingMode: e.target.value }))}
                                                            >
                                                                <option value="standard">Standard (kaufmännisch)</option>
                                                                <option value="up">Immer aufrunden</option>
                                                                <option value="down">Immer abrunden</option>
                                                                <option value="none">Keine Rundung (3 Dezimalstellen)</option>
                                                            </select>
                                                        </div>
                                                        <p style={{ fontSize: '12px', color: '#4a4a4a', marginTop: '10px' }}>
                                                            Standard: 2.5 → 2.5, 2.51 → 2.51<br/>
                                                            Aufrunden: 2.51 → 2.52<br/>
                                                            Abrunden: 2.59 → 2.59<br/>
                                                            Keine: 2.5123 → 2.512
                                                        </p>
                                                    </div>

                                                    <div className="settings-card" style={{ clear: 'both' }}>
                                                        <h2>Farbliche Markierung</h2>
                                                        <div className="input-group" style={{ marginBottom: '15px' }}>
                                                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={data.colorGrading.enabled}
                                                                    onChange={(e) => setData(prev => ({
                                                                        ...prev,
                                                                        colorGrading: { ...prev.colorGrading, enabled: e.target.checked }
                                                                    }))}
                                                                />
                                                                Durchschnittsnoten farblich markieren
                                                            </label>
                                                        </div>
                                                        {data.colorGrading.enabled && (
                                                            <div style={{ marginTop: '15px' }}>
                                                                {data.colorGrading.ranges.map((range, index) => (
                                                                    <div key={index} style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                                                                        <input
                                                                            type="color"
                                                                            value={range.color}
                                                                            onChange={(e) => {
                                                                                const newRanges = [...data.colorGrading.ranges];
                                                                                newRanges[index].color = e.target.value;
                                                                                setData(prev => ({
                                                                                    ...prev,
                                                                                    colorGrading: { ...prev.colorGrading, ranges: newRanges }
                                                                                }));
                                                                            }}
                                                                            style={{ width: '40px', height: '30px', border: '1px solid #ddd', cursor: 'pointer' }}
                                                                        />
                                                                        <span style={{ fontSize: '14px', minWidth: '80px' }}>bis {range.max}</span>
                                                                        <input
                                                                            type="text"
                                                                            value={range.label}
                                                                            onChange={(e) => {
                                                                                const newRanges = [...data.colorGrading.ranges];
                                                                                newRanges[index].label = e.target.value;
                                                                                setData(prev => ({
                                                                                    ...prev,
                                                                                    colorGrading: { ...prev.colorGrading, ranges: newRanges }
                                                                                }));
                                                                            }}
                                                                            style={{ flex: 1, fontSize: '13px' }}
                                                                            placeholder="Beschreibung"
                                                                        />
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>Datenverwaltung</h2>
                                                        <p style={{ fontSize: '14px', marginBottom: '15px' }}>
                                                            Alle Daten werden lokal in deinem Browser gespeichert und verlassen nie deinen Computer.
                                                        </p>
                                                        <div style={{ marginBottom: '15px', padding: '10px', background: '#e3f2fd', borderRadius: '4px', fontSize: '14px' }}>
                                                            💡 <strong>Mehrere Klassen verwalten:</strong><br/>
                                                            1. Aktuelle Klasse als Backup speichern<br/>
                                                            2. "Neue Klasse" Button klicken<br/>
                                                            3. Zum Wechseln: Backup der anderen Klasse laden
                                                        </div>
                                                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                                            <button className="btn btn-danger" onClick={resetData}>
                                                                🗑️ Alle Daten unwiderruflich löschen
                                                            </button>
                                                            <button className="btn btn-secondary" onClick={() => clearCache()} title="Löscht alle Einstellungen und Daten aus dem LocalStorage (Backup vorher erstellen)">
                                                                🧹 Cache löschen
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </section>

                                        <section
                                            id="help-panel"
                                            role="tabpanel"
                                            aria-labelledby="tab-help"
                                            hidden={activeTab !== 'help'}
                                            style={{ display: activeTab === 'help' ? 'block' : 'none' }}
                                        >
                                            {activeTab === 'help' && (
                                                <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                                                    <div className="settings-card" style={{ background: '#e8f5e9', borderLeft: '4px solid #4caf50' }}>
                                                        <h2>🔒 Datenschutz & Privatsphäre</h2>
                                                        <p style={{ fontSize: '15px', lineHeight: '1.8', marginBottom: '15px' }}>
                                                            Dieser Notenmanager wurde speziell für maximalen Datenschutz entwickelt. 
                                                            Als Lehrer arbeitest du mit sensiblen Schülerdaten - deshalb ist Privatsphäre oberste Priorität.
                                                        </p>
                                                        <div style={{ background: 'white', padding: '15px', borderRadius: '8px', marginTop: '15px' }}>
                                                            <h3 style={{ marginBottom: '10px', color: '#2e7d32' }}>✓ Was diese App NICHT tut:</h3>
                                                            <ul style={{ lineHeight: '1.8', paddingLeft: '20px', color: '#555' }}>
                                                                <li>Keine Datenübertragung ins Internet</li>
                                                                <li>Kein Server, keine Datenbank</li>
                                                                <li>Keine Cookies, kein Tracking</li>
                                                                <li>Keine Registrierung oder Login erforderlich</li>
                                                                <li>Kein Zugriff von außen möglich</li>
                                                            </ul>
                                                            <h3 style={{ marginTop: '15px', marginBottom: '10px', color: '#2e7d32' }}>✓ Wo deine Daten gespeichert werden:</h3>
                                                            <ul style={{ lineHeight: '1.8', paddingLeft: '20px', color: '#555' }}>
                                                                <li><strong>LocalStorage deines Browsers:</strong> Wie ein privater Tresor auf deinem Computer</li>
                                                                <li>Nur du hast Zugriff - nicht mal der Entwickler kann deine Daten sehen</li>
                                                                <li>Daten bleiben auch bei geschlossenem Browser erhalten</li>
                                                                <li>Bei Export: Dateien werden lokal auf deinem Computer gespeichert</li>
                                                            </ul>
                                                        </div>
                                                        <div style={{ marginTop: '15px', padding: '10px', background: '#fff3e0', borderRadius: '4px', fontSize: '14px' }}>
                                                            💡 <strong>Perfekt für DSGVO-Konformität:</strong> Da keine Daten an Dritte weitergegeben werden, 
                                                            sind keine zusätzlichen Datenschutzerklärungen oder Einwilligungen nötig.
                                                        </div>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>📚 Schnellstart</h2>
                                                        <ol style={{ lineHeight: '1.8', paddingLeft: '20px' }}>
                                                            <li><strong>Klasseninformationen</strong> oben eingeben (Name, Fach, Schuljahr)</li>
                                                            <li><strong>Kategorien anpassen</strong> im Tab "Einstellungen" → Tests/Arbeiten hinzufügen</li>
                                                            <li><strong>Schüler hinzufügen</strong> über das Eingabefeld</li>
                                                            <li><strong>Noten eintragen</strong> in der Tabelle</li>
                                                            <li><strong>Backup erstellen</strong> mit "Backup speichern (JSON)" für Sicherheit</li>
                                                            <li><strong>Exportieren</strong> als Excel-Datei für Dokumentation</li>
                                                        </ol>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>✏️ Noten eintragen</h2>
                                                        <ul style={{ lineHeight: '1.8', paddingLeft: '20px' }}>
                                                            <li><strong>Zahlen:</strong> Beliebige Noten (z.B. 1.0, 2.5, 3.75)</li>
                                                            {customShortcuts.length > 0 && (
                                                                <li><strong>Kürzel:</strong> {customShortcuts.map(s => `"${s.shortcut}" für ${s.description || s.label || s.shortcut}`).join(', ')} (wird nicht in Durchschnitt eingerechnet)</li>
                                                            )}
                                                            <li><strong>Leer lassen:</strong> Noch keine Leistung erbracht</li>
                                                            <li><strong>Pfeiltasten:</strong> Werte mit ↑ ↓ anpassen</li>
                                                        </ul>
                                                        <div style={{ marginTop: '15px', padding: '10px', background: '#e3f2fd', borderRadius: '4px', fontSize: '14px' }}>
                                                            💡 <strong>Tipp:</strong> Mit Tab-Taste zwischen Feldern wechseln für schnellere Eingabe
                                                        </div>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h3>⚙️ Kategorien & Tests einrichten</h3>
                                                        <p style={{ marginBottom: '10px' }}>Im Tab <strong>"Einstellungen"</strong> kannst du:</p>
                                                        <ul style={{ lineHeight: '1.8', paddingLeft: '20px' }}>
                                                            <li><strong>Kategorien erstellen:</strong> z.B. "Schriftlich", "Mündlich", "Praktisch"</li>
                                                            <li><strong>Gewichtung festlegen:</strong> Wie viel Prozent jede Kategorie zählt</li>
                                                            <li><strong>Tests hinzufügen:</strong> Innerhalb jeder Kategorie beliebig viele Tests/Arbeiten</li>
                                                            <li><strong>Umbenennen:</strong> Tests sinnvoll benennen (z.B. "Klassenarbeit 1", "Vokabeltest")</li>
                                                        </ul>
                                                        <div style={{ marginTop: '15px', padding: '10px', background: '#fff3e0', borderRadius: '4px', fontSize: '14px' }}>
                                                            ⚠️ <strong>Wichtig:</strong> Gesamtgewichtung sollte 100% ergeben
                                                        </div>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h3>🧹 Cache & Fehlerbehebung</h3>
                                                        <p style={{ marginBottom: '10px' }}>Wenn die Seite merkwürdig aussieht oder Einstellungen nicht übernommen werden, hilft oft das Leeren des lokalen Caches.</p>
                                                        <ol style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
                                                            <li><strong>Backup erstellen:</strong> Gehe zu <em>Einstellungen → Datenverwaltung</em> und klicke "Backup speichern (JSON)".</li>
                                                            <li><strong>Cache löschen:</strong> In <em>Einstellungen → Datenverwaltung</em> klicke auf "🧹 Cache löschen". Dies entfernt lokale Einstellungen und Daten (LocalStorage).</li>
                                                            <li><strong>Seite neu laden:</strong> Nach dem Leeren wird die Seite automatisch neu geladen. Lade anschließend ggf. dein JSON-Backup wieder.</li>
                                                        </ol>
                                                        <div style={{ marginTop: '10px', padding: '10px', background: '#e3f2fd', borderRadius: '4px', fontSize: '14px' }}>
                                                            ℹ️ <strong>Hinweis:</strong> Wenn Probleme weiter bestehen, lösche die Site-Daten über die Browser-Einstellungen (Einstellungen → Datenschutz → Websitedaten löschen) oder versuche den Browser-Cache zu leeren.
                                                        </div>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>🎨 Farbliche Markierung</h2>
                                                        <p style={{ marginBottom: '10px' }}>Der Gesamtdurchschnitt kann automatisch eingefärbt werden:</p>
                                                        <ul style={{ lineHeight: '1.8', paddingLeft: '20px' }}>
                                                            <li>In <strong>Einstellungen</strong> → "Farbliche Markierung" aktivieren</li>
                                                            <li>Notenbereiche definieren (z.B. bis 1.5 = Grün)</li>
                                                            <li>Farben individuell anpassen</li>
                                                        </ul>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h2>📊 Berechnung verstehen</h2>
                                                        <p style={{ marginBottom: '10px', fontWeight: '500' }}>So wird der Durchschnitt berechnet:</p>
                                                        <div style={{ background: '#f5f5f5', padding: '15px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '13px' }}>
                                                            1. <strong>Pro Kategorie:</strong><br/>
                                                            &nbsp;&nbsp;&nbsp;Durchschnitt aller Tests in dieser Kategorie<br/>
                                                            &nbsp;&nbsp;&nbsp;Beispiel: (Test1: 2.0 + Test2: 3.0) / 2 = 2.5<br/><br/>
                                                            
                                                            2. <strong>Gesamtdurchschnitt:</strong><br/>
                                                            &nbsp;&nbsp;&nbsp;Gewichteter Durchschnitt aller Kategorien<br/>
                                                            &nbsp;&nbsp;&nbsp;Beispiel: (Schriftlich: 2.5 × 60%) + (Mündlich: 1.5 × 40%)<br/>
                                                            &nbsp;&nbsp;&nbsp;= 1.5 + 0.6 = 2.1
                                                        </div>
                                                        {customShortcuts.length > 0 && (
                                                            <div style={{ marginTop: '15px', padding: '10px', background: '#e8f5e9', borderRadius: '4px', fontSize: '14px' }}>
                                                                ✓ <strong>Kürzel ({customShortcuts.map(s => `"${s.shortcut}"`).join(', ')})</strong> werden automatisch ignoriert und fließen nicht in die Berechnung ein
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="settings-card">
                                                        <h3>💾 Daten & Sicherheit</h3>
                                                        <ul style={{ lineHeight: '1.8', paddingLeft: '20px' }}>
                                                            <li><strong>Lokale Speicherung:</strong> Alle Daten bleiben in deinem Browser</li>
                                                            <li><strong>Keine Cloud:</strong> Nichts wird ins Internet hochgeladen</li>
                                                            <li><strong>Automatisches Speichern:</strong> Jede Änderung wird sofort gespeichert</li>
                                                            <li><strong>Browser-abhängig:</strong> Daten nur in diesem Browser verfügbar</li>
                                                            <li><strong>Excel-Export:</strong> Für offizielle Dokumentation (schöne Formatierung)</li>
                                                            <li><strong>JSON-Backup:</strong> Zum Sichern und Wiederherstellen aller Daten</li>
                                                        </ul>
                                                        <div style={{ marginTop: '15px', padding: '10px', background: '#e3f2fd', borderRadius: '4px', fontSize: '14px' }}>
                                                            💡 <strong>Tipp:</strong> Regelmäßig JSON-Backup erstellen! Damit kannst du:
                                                            <ul style={{ marginTop: '8px', marginBottom: '0' }}>
                                                                <li>Daten auf einem anderen Computer öffnen</li>
                                                                <li>Mehrere Klassen verwalten (exportieren, zurücksetzen, neue laden)</li>
                                                                <li>Versehentliches Löschen rückgängig machen</li>
                                                            </ul>
                                                        </div>
                                                        <div style={{ marginTop: '15px', padding: '10px', background: '#ffebee', borderRadius: '4px', fontSize: '14px' }}>
                                                            ⚠️ <strong>Achtung:</strong> Browser-Daten löschen = Notendaten weg! Immer Backup haben!
                                                        </div>
                                                    </div>

                                                    <div className="settings-card">
                                                        <h3>❓ Häufige Fragen</h3>
                                                        <div style={{ lineHeight: '1.8' }}>
                                                            <p style={{ fontWeight: '500', marginTop: '15px' }}>Kann ich mehrere Klassen verwalten?</p>
                                                            <p style={{ marginLeft: '15px', color: '#4a4a4a' }}>Ja! Exportiere die aktuelle Klasse als JSON-Backup, setze die Daten zurück, lege eine neue Klasse an. Zum Wechseln einfach das entsprechende Backup laden.</p>
                                                            
                                                            <p style={{ fontWeight: '500', marginTop: '15px' }}>Was ist der Unterschied zwischen Excel und JSON Export?</p>
                                                            <p style={{ marginLeft: '15px', color: '#4a4a4a' }}><strong>Excel:</strong> Schön formatiert für Ausdrucke und offizielle Dokumentation.<br/><strong>JSON:</strong> Vollständiges Backup mit allen Einstellungen - kann wieder importiert werden.</p>
                                                            
                                                            <p style={{ fontWeight: '500', marginTop: '15px' }}>Kann ich die Daten auf einem anderen Computer nutzen?</p>
                                                            <p style={{ marginLeft: '15px', color: '#4a4a4a' }}>Ja! JSON-Backup exportieren, auf den anderen Computer übertragen (USB, E-Mail, Cloud), dort die Seite öffnen und Backup laden.</p>
                                                            
                                                            <p style={{ fontWeight: '500', marginTop: '15px' }}>Was passiert, wenn ich eine Kategorie lösche?</p>
                                                            <p style={{ marginLeft: '15px', color: '#4a4a4a' }}>Alle Noten in dieser Kategorie gehen verloren. Vorher Backup erstellen!</p>
                                                            
                                                            <p style={{ fontWeight: '500', marginTop: '15px' }}>Wie viele Tests kann ich pro Kategorie haben?</p>
                                                            <p style={{ marginLeft: '15px', color: '#4a4a4a' }}>Unbegrenzt! Die Tabelle scrollt automatisch horizontal.</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                    </main>

                    <footer style={{ 
                        maxWidth: '100%', 
                        margin: '30px 0 0 0', 
                        padding: '20px 0',
                        textAlign: 'center',
                        borderTop: '1px solid #eee',
                        fontSize: '13px',
                        color: '#4a4a4a'
                    }}>
                        <div style={{ marginBottom: '10px' }}>
                            <strong style={{ color: '#2e7d32' }}>🔒 100% Privat & Sicher</strong> - Alle Daten bleiben lokal in deinem Browser
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', flexWrap: 'wrap', marginBottom: '10px' }}>
                            <a href="datenschutz.html" style={{ color: '#0b5ea5', textDecoration: 'underline', fontWeight: 600 }}>Datenschutz</a>
                            <span>|</span>
                            <a href="impressum.html" style={{ color: '#0b5ea5', textDecoration: 'underline', fontWeight: 600 }}>Impressum</a>
                            <span>|</span>
                            <a href="support.html" style={{ color: '#0b5ea5', textDecoration: 'underline', fontWeight: 600 }}>Fehler melden</a>
                            <span>|</span>
                            <a href="https://github.com/phismith91/notenschluss" target="_blank" rel="noopener noreferrer" style={{ color: '#0b5ea5', textDecoration: 'underline', fontWeight: 600 }}>GitHub</a>
                        </div>
                        <div>
                            Made with ❤️ for teachers | 
                            <a 
                                href="https://buymeacoffee.com/philsmith91" 
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: '#0b5ea5', textDecoration: 'underline', marginLeft: '5px', fontWeight: 600 }}
                            >
                                Support this project ☕
                            </a>
                        </div>
                    </footer>

                    {/* Passwort-Modal */}
                    {passwordModal.show && (
                        <div style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.6)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 9999
                        }}>
                            <div style={{
                                background: darkMode ? '#2c3e50' : 'white',
                                color: darkMode ? '#ecf0f1' : '#2c3e50',
                                padding: '30px',
                                borderRadius: '8px',
                                minWidth: '400px',
                                maxWidth: '500px',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
                            }}>
                                <h3 style={{ marginTop: 0, marginBottom: '20px' }}>
                                    {passwordModal.mode === 'export' ? '🔐 Backup verschlüsseln' : '🔓 Backup entschlüsseln'}
                                </h3>

                                <div style={{ marginBottom: '15px' }}>
                                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                                        Passwort {passwordModal.mode === 'export' ? '(mind. 6 Zeichen)' : ''}:
                                    </label>
                                    <div style={{ position: 'relative' }}>
                                        <input
                                            type={passwordModal.showPassword ? 'text' : 'password'}
                                            value={passwordModal.password}
                                            onChange={(e) => setPasswordModal({ ...passwordModal, password: e.target.value })}
                                            style={{
                                                width: '100%',
                                                padding: '10px',
                                                paddingRight: '45px',
                                                fontSize: '14px',
                                                border: darkMode ? '1px solid #34495e' : '1px solid #ddd',
                                                borderRadius: '4px',
                                                background: darkMode ? '#34495e' : 'white',
                                                color: darkMode ? '#ecf0f1' : '#2c3e50',
                                                boxSizing: 'border-box'
                                            }}
                                            autoFocus
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter') {
                                                    if (passwordModal.mode === 'export') {
                                                        if (passwordModal.password === passwordModal.confirmPassword) {
                                                            performEncryptedExport();
                                                        }
                                                    } else {
                                                        performEncryptedImport();
                                                    }
                                                }
                                            }}
                                        />
                                        <button
                                            onClick={() => setPasswordModal({ ...passwordModal, showPassword: !passwordModal.showPassword })}
                                            style={{
                                                position: 'absolute',
                                                right: '8px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                fontSize: '18px',
                                                padding: '5px'
                                            }}
                                            title={passwordModal.showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                                        >
                                            {passwordModal.showPassword ? '🙈' : '👁️'}
                                        </button>
                                    </div>
                                </div>

                                {passwordModal.mode === 'export' && (
                                    <div style={{ marginBottom: '20px' }}>
                                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                                            Passwort bestätigen:
                                        </label>
                                        <input
                                            type={passwordModal.showPassword ? 'text' : 'password'}
                                            value={passwordModal.confirmPassword}
                                            onChange={(e) => setPasswordModal({ ...passwordModal, confirmPassword: e.target.value })}
                                            style={{
                                                width: '100%',
                                                padding: '10px',
                                                fontSize: '14px',
                                                border: darkMode ? '1px solid #34495e' : '1px solid #ddd',
                                                borderRadius: '4px',
                                                background: darkMode ? '#34495e' : 'white',
                                                color: darkMode ? '#ecf0f1' : '#2c3e50',
                                                boxSizing: 'border-box'
                                            }}
                                            onKeyPress={(e) => {
                                                if (e.key === 'Enter' && passwordModal.password === passwordModal.confirmPassword) {
                                                    performEncryptedExport();
                                                }
                                            }}
                                        />
                                    </div>
                                )}

                                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                                    <button
                                        className="btn btn-secondary"
                                        onClick={() => setPasswordModal({ ...passwordModal, show: false })}
                                    >
                                        Abbrechen
                                    </button>
                                    <button
                                        className="btn btn-primary"
                                        onClick={passwordModal.mode === 'export' ? performEncryptedExport : performEncryptedImport}
                                        style={{ background: '#d95b00', borderColor: '#d95b00', color: '#fff' }}
                                    >
                                        {passwordModal.mode === 'export' ? '🔐 Verschlüsseln & Speichern' : '🔓 Entschlüsseln & Laden'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Add-Assignment Modal */}
                    {showAddAssignmentModal && (
                        <div style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.6)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 10000
                        }}>
                            <div style={{
                                background: darkMode ? '#222' : 'white',
                                color: darkMode ? '#fff' : '#2c3e50',
                                padding: '20px',
                                borderRadius: '8px',
                                minWidth: '320px',
                                maxWidth: '520px',
                                boxShadow: '0 6px 30px rgba(0,0,0,0.4)'
                            }} role="dialog" aria-modal="true" aria-label="Test hinzufügen">
                                <h3 style={{ marginTop: 0, marginBottom: '10px' }}>➕ Test/Arbeit hinzufügen</h3>

                                <div style={{ marginBottom: '10px' }}>
                                    <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Kategorie</label>
                                    <select value={modalAssignmentCategoryId || ''} onChange={(e) => setModalAssignmentCategoryId(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: darkMode ? '1px solid #444' : '1px solid #ddd', background: darkMode ? '#2a2a2a' : 'white', color: darkMode ? '#fff' : '#2c3e50' }}>
                                        <option value="" disabled>-- Kategorie wählen --</option>
                                        {data.categories.map(c => (
                                            <option key={c.id} value={c.id}>{c.name} ({c.weight}%)</option>
                                        ))}
                                    </select>
                                </div>

                                <div style={{ marginBottom: '15px' }}>
                                    <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>Name des Tests/der Arbeit</label>
                                    <input value={modalAssignmentName} onChange={(e) => setModalAssignmentName(e.target.value)} placeholder="z.B. Klausur 2" onKeyPress={(e) => { if (e.key === 'Enter') confirmAddAssignmentModal(); }} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: darkMode ? '1px solid #444' : '1px solid #ddd', background: darkMode ? '#2a2a2a' : 'white', color: darkMode ? '#fff' : '#2c3e50' }} autoFocus />
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                    <button className="btn btn-secondary" onClick={closeAddAssignmentModal}>Abbrechen</button>
                                    <button className="btn btn-primary" onClick={confirmAddAssignmentModal}>Hinzufügen</button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(NotenManager));
        } // End of CDN check
