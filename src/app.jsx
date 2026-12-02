import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { computeCategoryAverage, formatGrade, isBackup, parseGradeInput } from './utils';
import { SCALES, distribution, getScale, targetGrade as calcTarget } from './scales';
import { addClass, loadStore, removeClass, saveStore } from './classes';
import { decryptBackup, encryptBackup } from './crypto';
// App code starts here


const emptyClass = () => ({
    classInfo: { name: '', subject: '', year: '', teacher: '' },
    categories: [
        { id: 1, name: 'Schriftlich', weight: 60, assignments: [{ id: 1, name: 'Schriftlich 1', notes: '' }] },
        { id: 2, name: 'Mündlich', weight: 40, assignments: [{ id: 1, name: 'Note 1', notes: '' }] }
    ],
    students: [],
    scale: 'de6',
    roundingMode: 'standard', // standard, up, down, none
    colorGrading: { enabled: false, ranges: SCALES.de6.ranges.map(r => ({ ...r })) }
});

const classLabel = (c) => [c.classInfo.name || 'Neue Klasse', c.classInfo.subject].filter(Boolean).join(', ');

// Hauptkomponente
function NotenManager({ initialData, classId, classes, onSave, onSwitchClass, onAddClass, onRemoveClass }) {
    const [data, setData] = useState(initialData);
    const scale = getScale(data);
    const [activeTab, setActiveTab] = useState('students');
    const [newStudentName, setNewStudentName] = useState('');
    const [showHelp, setShowHelp] = useState(false);
    const [sortMode, setSortMode] = useState('name'); // 'name' or 'average'
    const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'
    const [filterText, setFilterText] = useState('');
    const [filterMode, setFilterMode] = useState('none'); // 'none', 'failing', 'excellent', 'absences'
    const [showGradeCalculator, setShowGradeCalculator] = useState(false);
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
    const [appDialog, setAppDialog] = useState({
        open: false,
        type: 'alert',
        title: '',
        message: '',
        confirmLabel: 'OK',
        cancelLabel: 'Abbrechen',
        inputValue: '',
        inputPlaceholder: '',
        danger: false
    });
    const dialogResolverRef = useRef(null);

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

    const openDialog = (config) => new Promise((resolve) => {
        dialogResolverRef.current = resolve;
        setAppDialog({
            open: true,
            type: 'alert',
            title: 'Hinweis',
            message: '',
            confirmLabel: 'OK',
            cancelLabel: 'Abbrechen',
            inputValue: config.defaultValue || '',
            inputPlaceholder: '',
            danger: false,
            ...config
        });
    });

    const closeDialog = (result) => {
        const resolver = dialogResolverRef.current;
        dialogResolverRef.current = null;
        setAppDialog((prev) => ({ ...prev, open: false }));
        if (resolver) resolver(result);
    };

    const showAlertDialog = (title, message, options = {}) => openDialog({
        type: 'alert',
        title,
        message,
        ...options
    });

    const showConfirmDialog = (title, message, options = {}) => openDialog({
        type: 'confirm',
        title,
        message,
        ...options
    });

    const showPromptDialog = (title, message, options = {}) => openDialog({
        type: 'prompt',
        title,
        message,
        ...options
    });

    const confirmAddAssignmentModal = async () => {
        if (!modalAssignmentName || !modalAssignmentCategoryId) {
            await showAlertDialog('Eingabe unvollständig', 'Bitte wähle eine Kategorie und gib einen Namen für den Test oder die Arbeit ein.');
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
        onSave(data);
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

    // Custom Shortcuts speichern
    useEffect(() => {
        localStorage.setItem('notenmanager_shortcuts', JSON.stringify(customShortcuts));
    }, [customShortcuts]);

    useEffect(() => {
        if (!appDialog.open) return undefined;

        const handleEscape = (event) => {
            if (event.key !== 'Escape') return;

            if (appDialog.type === 'alert') {
                closeDialog(true);
            } else if (appDialog.type === 'prompt') {
                closeDialog(null);
            } else {
                closeDialog(false);
            }
        };

        window.addEventListener('keydown', handleEscape);
        return () => window.removeEventListener('keydown', handleEscape);
    }, [appDialog.open, appDialog.type]);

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
    const deleteCategory = async (id) => {
        const confirmed = await showConfirmDialog(
            'Kategorie löschen',
            'Wenn du diese Kategorie löschst, werden auch alle zugehörigen Noten dauerhaft entfernt.',
            { confirmLabel: 'Kategorie löschen', danger: true }
        );
        if (!confirmed) return;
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
    const deleteStudent = async (id) => {
        const confirmed = await showConfirmDialog(
            'Schüler löschen',
            'Der Schüler wird mit allen zugehörigen Noten und Bemerkungen aus dieser Klasse entfernt.',
            { confirmLabel: 'Schüler löschen', danger: true }
        );
        if (!confirmed) return;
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
                    // Use helper to parse input (handles shortcuts, decimals, in-progress input)
                    const parsed = parseGradeInput(value, customShortcuts);
                    if (parsed === null) {
                        // empty / deleted
                        if (existingGradeIndex >= 0) {
                            newGrades.splice(existingGradeIndex, 1);
                        }
                    } else {
                        if (existingGradeIndex >= 0) {
                            newGrades[existingGradeIndex] = { categoryId, assignmentId, grade: parsed };
                        } else {
                            newGrades.push({ categoryId, assignmentId, grade: parsed });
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
            const gradesForCategory = student.grades.filter(g => g.categoryId === category.id && !isShortcut(g.grade));
            const categoryAvg = computeCategoryAverage(gradesForCategory);
            if (categoryAvg !== null) {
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
                return avg !== null && scale.failing(avg);
            });
        } else if (filterMode === 'excellent') {
            // Nur Schüler mit Note <= 2.0
            students = students.filter(s => {
                const avg = calculateAverage(s);
                return avg !== null && scale.excellent(avg);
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
                const avgA = calculateAverage(a) ?? 999;
                const avgB = calculateAverage(b) ?? 999;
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
        const best = scale.best(averages);
        const worst = scale.worst(averages);

        const gradeDistribution = distribution(averages, scale);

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
                        const num = computeCategoryAverage([grade.grade]);
                        if (isShortcut(grade.grade)) {
                            row.push(getShortcutLabel(grade.grade));
                        } else {
                            row.push(num === null ? grade.grade : num);
                            categoryGrades.push(grade.grade);
                        }
                    } else {
                        row.push('');
                    }
                });

                // Kategorie-Durchschnitt
                const catAvg = computeCategoryAverage(categoryGrades);
                row.push(catAvg === null ? '' : parseFloat(catAvg.toFixed(2)));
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
    const exportEncryptedBackup = async () => {
        setPasswordModal({
            show: true,
            mode: 'export',
            password: '',
            confirmPassword: '',
            showPassword: false,
            file: null
        });
    };

    const performEncryptedExport = async () => {
        const { password, confirmPassword } = passwordModal;

        if (password.length < 8) {
            await showAlertDialog('Passwort zu kurz', 'Bitte verwende ein Passwort mit mindestens 8 Zeichen.');
            return;
        }

        if (password !== confirmPassword) {
            await showAlertDialog('Passwörter stimmen nicht überein', 'Bitte prüfe beide Eingabefelder und versuche es erneut.');
            return;
        }

        try {
            const encrypted = await encryptBackup(data, password);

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
            await showAlertDialog('Backup erstellt', 'Das verschlüsselte Backup wurde gespeichert.\n\nBewahre das Passwort sicher auf.');
        } catch (e) {
            await showAlertDialog('Fehler beim Verschlüsseln', e.message);
        }
    };

    // Backup übernehmen: eine Klasse mit Schülern wird nie überschrieben
    const takeBackup = async (imported) => {
        if (!isBackup(imported)) {
            await showAlertDialog('Ungültiges Dateiformat', 'Die gewählte Datei enthält kein gültiges Notenschluss-Backup.');
            return;
        }
        const base = emptyClass();
        const next = { ...base, ...imported, classInfo: { ...base.classInfo, ...imported.classInfo } };
        if (data.students.length > 0) {
            onAddClass(next);
        } else {
            setData(next);
            await showAlertDialog('Backup geladen', 'Die Klasse wurde geladen.');
        }
    };

    // Verschlüsseltes Backup importieren
    const importEncryptedBackup = (file) => {
        setPasswordModal({ show: true, mode: 'import', password: '', confirmPassword: '', showPassword: false, file });
    };

    const performEncryptedImport = async () => {
        const { password, file } = passwordModal;

        if (!file) {
            await showAlertDialog('Keine Datei ausgewählt', 'Bitte wähle zuerst eine verschlüsselte Backup-Datei aus.');
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            let imported;
            try {
                imported = await decryptBackup(e.target.result, password, window.CryptoJS);
            } catch (error) {
                await showAlertDialog('Fehler beim Entschlüsseln', 'Das Passwort ist falsch oder die Datei ist beschädigt.');
                return;
            }
            setPasswordModal(prev => ({ ...prev, show: false, password: '' }));
            await takeBackup(imported);
        };
        reader.readAsText(file);
    };

    // JSON Import
    const importFromJSON = (file) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
            let imported;
            try {
                imported = JSON.parse(e.target.result);
            } catch (error) {
                await showAlertDialog('Fehler beim Importieren', error.message);
                return;
            }
            await takeBackup(imported);
        };
        reader.readAsText(file);
    };

    // Aktuelle Klasse löschen
    const deleteClass = async () => {
        const confirmed = await showConfirmDialog(
            'Diese Klasse löschen',
            `„${classLabel(data)}“ wird mit allen Schülern und Noten gelöscht. Das kann nicht rückgängig gemacht werden.`,
            { confirmLabel: 'Klasse löschen', danger: true }
        );
        if (!confirmed) return;
        localStorage.removeItem('notenmanager_data'); // alte Ein-Klassen-Kopie, sonst bliebe Gelöschtes lesbar
        onRemoveClass(classId);
    };

    // Cache (LocalStorage) löschen - entfernt alle 'notenmanager' Schlüssel
    const clearCache = async () => {
        const confirmed = await showConfirmDialog(
            'Cache löschen',
            'Dadurch werden alle Klassen und Einstellungen aus diesem Browser entfernt. Speichere vorher von jeder Klasse ein Backup.',
            { confirmLabel: 'Cache löschen', danger: true }
        );
        if (!confirmed) return;
        const keys = Object.keys(localStorage);
        keys.forEach(k => {
            if (k.startsWith('notenmanager') || k.startsWith('notenschluss')) {
                localStorage.removeItem(k);
            }
        });
        await showAlertDialog('Cache geleert', 'Die Seite wird jetzt neu geladen.');
        window.location.reload();
    };

    // Template anwenden
    const applyTemplate = async (templateName) => {
        const templates = {
            grundschule: {
                categories: [
                    { id: 1, name: 'Schriftlich', weight: 50, assignments: [{ id: 1, name: 'Arbeit 1' }] },
                    { id: 2, name: 'Mündlich', weight: 30, assignments: [{ id: 1, name: 'Mitarbeit' }] },
                    { id: 3, name: 'Sonstiges', weight: 20, assignments: [{ id: 1, name: 'Heft' }] }
                ],
                roundingMode: 'standard'
            },
            gymnasium: {
                categories: [
                    { id: 1, name: 'Klausuren', weight: 50, assignments: [{ id: 1, name: 'Klausur 1' }] },
                    { id: 2, name: 'Mündlich', weight: 50, assignments: [{ id: 1, name: 'Mitarbeit' }] }
                ],
                roundingMode: 'standard'
            },
            sport: {
                categories: [
                    { id: 1, name: 'Praxis', weight: 70, assignments: [{ id: 1, name: 'Übung 1' }] },
                    { id: 2, name: 'Theorie', weight: 30, assignments: [{ id: 1, name: 'Test 1' }] }
                ],
                roundingMode: 'standard'
            }
        };

        if (templates[templateName]) {
            const confirmed = await showConfirmDialog(
                'Vorlage anwenden',
                'Die Kategorien und Gewichtungen werden durch die Vorlage ersetzt. Schüler bleiben erhalten.',
                { confirmLabel: 'Vorlage anwenden' }
            );
            if (confirmed) {
                setData(prev => ({
                    ...prev,
                    categories: templates[templateName].categories,
                    roundingMode: templates[templateName].roundingMode,
                    colorGrading: { enabled: true, ranges: scale.ranges.map(r => ({ ...r })) }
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

    const changeScale = async (id) => {
        if (data.students.some(s => s.grades.length > 0)) {
            const ok = await showConfirmDialog('Notensystem wechseln', 'Bereits eingetragene Noten werden nicht umgerechnet. Die Farbbereiche werden zurückgesetzt.', { confirmLabel: 'Wechseln' });
            if (!ok) return;
        }
        setData(prev => ({ ...prev, scale: id, colorGrading: { ...prev.colorGrading, ranges: SCALES[id].ranges.map(r => ({ ...r })) } }));
    };

    // Zielnotenberechner
    const showTargetGrade = async (student) => {
        const current = calculateAverage(student);
        if (current === null) {
            await showAlertDialog('Noch keine Noten vorhanden', `Für ${student.name} gibt es noch keine bewerteten Leistungen.`);
            return;
        }
        const category = data.categories[0];
        const input = await showPromptDialog(
            'Zielnote berechnen',
            `Aktueller Durchschnitt von ${student.name}: ${formatGrade(current)}\n\nWelchen Durchschnitt soll „${category.name}“ erreichen?`,
            { confirmLabel: 'Berechnen', defaultValue: scale.defaultTarget }
        );
        if (!input) return;
        const target = parseFloat(input.replace(',', '.'));
        if (isNaN(target) || target < scale.min || target > scale.max) {
            await showAlertDialog('Ungültige Zielnote', `Bitte gib einen Wert zwischen ${scale.min} und ${scale.max} ein.`);
            return;
        }
        const grades = student.grades
            .filter(g => g.categoryId === category.id && !isShortcut(g.grade))
            .map(g => computeCategoryAverage([g.grade]))
            .filter(g => g !== null);
        const { required, status } = calcTarget(grades, target, scale);
        const text = {
            possible: `Nötig im nächsten Test in „${category.name}“: ${formatGrade(required)}`,
            unreachable: 'Mit nur einem weiteren Test ist das Ziel nicht erreichbar.',
            any: 'Das Ziel wird mit jeder Note im nächsten Test erreicht.'
        }[status];
        await showAlertDialog('Zielnote', `${student.name}, Ziel ${formatGrade(target)}\n\n${text}`, { confirmLabel: 'Schließen' });
    };

    return (
        <div className="container">
            <header>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '20px' }}>
                    <div>
                        <h1>Notenschluss</h1>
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
                        <p className="privacy-line">Namen und Noten bleiben in diesem Browser. Sie sind dort nicht verschlüsselt, sperre also dein Gerät.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                            onClick={undo}
                            disabled={historyIndex <= 0}
                            className="btn btn-secondary"
                            style={{ padding: '8px 12px', opacity: historyIndex <= 0 ? 0.5 : 1 }}
                            title="Rückgängig (Ctrl+Z)"
                        >
                            Rückgängig
                        </button>
                        <button
                            onClick={redo}
                            disabled={historyIndex >= history.length - 1}
                            className="btn btn-secondary"
                            style={{ padding: '8px 12px', opacity: historyIndex >= history.length - 1 ? 0.5 : 1 }}
                            title="Wiederholen (Ctrl+Y)"
                        >
                            Wiederholen
                        </button>
                        <button
                            onClick={() => {
                                setDarkMode(!darkMode);
                            }}
                            className="btn btn-secondary"
                            style={{ padding: '8px 12px', fontSize: '16px' }}
                            title={darkMode ? 'Hell-Modus' : 'Dunkel-Modus'}
                        >
                            {darkMode ? 'Hell' : 'Dunkel'}
                        </button>
                    </div>
                </div>

                <div className="class-bar">
                    <label htmlFor="class-switch">Klasse</label>
                    <select id="class-switch" value={classId} onChange={(e) => onSwitchClass(e.target.value)}>
                        {Object.entries(classes).map(([id, c]) => (
                            <option key={id} value={id}>{classLabel(id === classId ? data : c)}</option>
                        ))}
                    </select>
                    <button className="btn btn-secondary" onClick={() => onAddClass(emptyClass())}>Neue Klasse</button>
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
                        Statistiken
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
                        Anleitung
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
                                        onKeyDown={(e) => e.key === 'Enter' && addStudent()}
                                        placeholder="Name eingeben..."
                                        aria-label="Namen des neuen Schülers eingeben"
                                        data-testid="new-student-input"
                                    />
                                </div>
                                <button
                                    className="btn btn-primary"
                                    onClick={addStudent}
                                    style={{ marginTop: '20px' }}
                                    aria-label="Schüler zur Liste hinzufügen"
                                    data-testid="add-student-button"
                                >
                                    + Schüler hinzufügen
                                </button>
                            </div>

                            <div className="action-buttons" style={{ marginBottom: '20px' }}>
                                <button className="btn btn-secondary" onClick={() => openAddAssignmentModal()} disabled={data.categories.length === 0}>
                                    Test hinzufügen
                                </button>
                                <button
                                    className="btn btn-secondary"
                                    onClick={exportToExcel}
                                    aria-label="Notenliste als Excel-Datei exportieren"
                                    disabled={data.students.length === 0}
                                >
                                    Excel exportieren
                                </button>
                                <details className="data-menu">
                                    <summary className="btn btn-secondary">Backup</summary>
                                    <div className="data-menu-list" onClick={(e) => { if (e.target.tagName === 'BUTTON') e.currentTarget.parentElement.open = false; }}>
                                        <button onClick={exportEncryptedBackup}>Speichern mit Passwort</button>
                                        <button onClick={exportToJSON} aria-label="Backup als JSON-Datei speichern">Speichern ohne Passwort</button>
                                        <label>
                                            Backup laden
                                            <input type="file" accept=".enc,.json" className="visually-hidden"
                                                onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (!file) return;
                                                    (file.name.endsWith('.json') ? importFromJSON : importEncryptedBackup)(file);
                                                    e.target.value = '';
                                                    e.target.closest('details').open = false;
                                                }} />
                                        </label>
                                    </div>
                                </details>
                            </div>

                            {data.students.length === 0 ? (
                                <div className="empty-state">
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
                                                        | Klassendurchschnitt: <strong>{formatGrade(stats.classAverage)}</strong>
                                                        | Beste: <strong>{formatGrade(stats.best)}</strong>
                                                        | Schlechteste: <strong>{formatGrade(stats.worst)}</strong>
                                                    </span>
                                                );
                                            })()}
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                            <input
                                                type="text"
                                                placeholder="Schüler suchen" aria-label="Schüler suchen"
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
                                                <option value="failing">{scale.failingLabel}</option>
                                                <option value="excellent">{scale.excellentLabel}</option>
                                                <option value="absences">Ab 3 Fehlstunden</option>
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
                                                Drucken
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
                                                Statistiken drucken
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
                                                                    title={assignment.notes || ''}
                                                                    style={{ cursor: assignment.notes ? 'help' : 'default' }}
                                                                >
                                                                    {assignment.name}
                                                                    {assignment.notes && <span style={{ marginLeft: '4px', fontSize: '12px' }}>(Notiz)</span>}
                                                                    <br />
                                                                    <small style={{ color: '#7f8c8d' }}>({cat.name})</small>
                                                                </th>
                                                            ))}
                                                            <th style={{ background: '#e8f5e9', fontWeight: 'bold' }}>
                                                                {cat.name} Ø
                                                                <br />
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
                                                                const categoryAvg = computeCategoryAverage(categoryGrades);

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
                                                                                        value={grade ? String(grade.grade).replace('.', ',') : ''}
                                                                                        onChange={(e) => updateGrade(student.id, cat.id, assignment.id, e.target.value)}
                                                                                        placeholder="-"
                                                                                        title={`Note (z.B. 2,5 oder 2.5)${customShortcuts.length > 0 ? ' oder Kürzel: ' + customShortcuts.map(s => `"${s.shortcut}"=${s.description || s.label || s.shortcut}`).join(', ') : ''}`}
                                                                                    />
                                                                                </td>
                                                                            );
                                                                        })}
                                                                        <td style={{ background: '#f1f8f4', fontWeight: '600' }}>
                                                                            {formatGrade(categoryAvg)}
                                                                        </td>
                                                                    </React.Fragment>
                                                                );
                                                            })}
                                                            <td
                                                                className="average-cell"
                                                                style={{
                                                                    background: gradeColor || '#fff8e1',
                                                                    color: gradeColor ? 'white' : 'inherit',
                                                                    fontWeight: 'bold'
                                                                }}
                                                            >
                                                                {formatGrade(overallAverage)}
                                                            </td>
                                                            <td style={{ textAlign: 'center', background: '#ffebee', fontWeight: '600', color: '#c62828' }}>
                                                                {countAbsences(student.id) || '-'}
                                                            </td>
                                                            <td>
                                                                <input
                                                                    type="text"
                                                                    className="notes-input"
                                                                    value={student.notes || ''}
                                                                    aria-label={`Bemerkung zu ${student.name}`}
                                                                    onChange={(e) => updateNotes(student.id, e.target.value)}
                                                                    placeholder="Bemerkungen..."
                                                                />
                                                            </td>
                                                            <td style={{ whiteSpace: 'nowrap' }}>
                                                                <button
                                                                    className="btn btn-secondary"
                                                                    onClick={() => showTargetGrade(student)}
                                                                    disabled={data.categories.length === 0}
                                                                    style={{ padding: '5px 10px', fontSize: '12px', marginRight: '5px' }}
                                                                >
                                                                    Zielnote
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
                        <div className="stats-page">
                            <div className="stats-header">
                                <h2>
                                    {data.classInfo.name || 'Klasse'} - {data.classInfo.subject || 'Fach'}
                                </h2>
                                <p className="stats-subline">
                                    Schuljahr: {data.classInfo.year || 'Nicht angegeben'}
                                    {data.classInfo.teacher && ` | Lehrkraft: ${data.classInfo.teacher}`}
                                </p>
                            </div>
                            {(() => {
                                const stats = getClassStatistics();
                                if (!stats) {
                                    return (
                                        <div className="empty-state">
                                                                                        <h2>Noch keine Statistiken verfügbar</h2>
                                            <p>Trage Noten ein, um Statistiken zu sehen.</p>
                                        </div>
                                    );
                                }

                                return (
                                    <>
                                        <h2 className="stats-title">Klassenübersicht</h2>

                                        <div className="stats-grid">
                                            <div className="stats-card stats-card--avg">
                                                <h3>Klassendurchschnitt</h3>
                                                <div className="stats-metric">
                                                    {formatGrade(stats.classAverage)}
                                                </div>
                                            </div>

                                            <div className="stats-card stats-card--best">
                                                <h3>Beste Note</h3>
                                                <div className="stats-metric">
                                                    {formatGrade(stats.best)}
                                                </div>
                                            </div>

                                            <div className="stats-card stats-card--worst">
                                                <h3>Schlechteste Note</h3>
                                                <div className="stats-metric">
                                                    {formatGrade(stats.worst)}
                                                </div>
                                            </div>

                                            <div className="stats-card stats-card--count">
                                                <h3>Schüler</h3>
                                                <div className="stats-metric">
                                                    {stats.studentsWithGrades}/{stats.totalStudents}
                                                </div>
                                                <div className="stats-caption">mit Noten</div>
                                            </div>
                                        </div>

                                        <h2 className="stats-title">Notenspiegel</h2>
                                        <div className="settings-card">
                                            <div className="grade-distribution-list">
                                                {stats.gradeDistribution.map(([label, count], i) => {
                                                    const percentage = count / stats.studentsWithGrades * 100;
                                                    const color = ['#23672b', '#46721f', '#7a6000', '#a34f00', '#b3261e', '#8c1d18'][i];
                                                    return (
                                                        <div key={label}>
                                                            <div className="grade-distribution-head">
                                                                <span><strong>{data.scale === 'punkte' ? `${label} Punkte` : `Note ${label}`}</strong></span>
                                                                <span>{count} Schüler ({formatGrade(percentage, 1)} %)</span>
                                                            </div>
                                                            <div className="grade-distribution-track">
                                                                <div style={{ width: `${percentage}%`, background: color, minWidth: count > 0 ? '34px' : '0' }}>
                                                                    <div className="grade-distribution-fill" style={{ background: color, width: '100%' }}>
                                                                        {count > 0 && count}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="action-buttons">
                                            <button
                                                onClick={() => window.print()}
                                                className="btn btn-primary"
                                                aria-label="Statistiken drucken"
                                            >
                                                Statistiken drucken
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
                                <h2>Noten-Shortcuts</h2>
                                <p className="settings-muted-text">
                                    Definiere Kürzel für besondere Einträge (z.B. "k" für krank). Diese werden nicht in den Durchschnitt eingerechnet.
                                </p>
                                <div className="settings-box-row">
                                    {customShortcuts.map((shortcut, index) => (
                                        <div key={index} className="shortcut-row settings-box-row">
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
                                            />
                                            <button
                                                className="btn btn-danger settings-shortcut-btn"
                                                onClick={() => {
                                                    const newShortcuts = customShortcuts.filter((_, i) => i !== index);
                                                    setCustomShortcuts(newShortcuts);
                                                }}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <button
                                    className="btn btn-primary settings-compact-btn"
                                    onClick={() => {
                                        setCustomShortcuts([...customShortcuts, { shortcut: '', description: '' }]);
                                    }}
                                >
                                    + Neues Kürzel hinzufügen
                                </button>
                            </div>

                            <div className="settings-card">
                                <h2>Vorlagen</h2>
                                <p className="settings-muted-text">
                                    Wähle eine Vorlage für dein Fach (ersetzt nur Kategorien, Schüler bleiben erhalten):
                                </p>
                                <div className="settings-flex-row">
                                    <button className="btn btn-primary settings-compact-btn" onClick={() => applyTemplate('grundschule')}>
                                        Grundschule
                                    </button>
                                    <button className="btn btn-primary settings-compact-btn" onClick={() => applyTemplate('gymnasium')}>
                                        Gymnasium
                                    </button>
                                    <button className="btn btn-primary settings-compact-btn" onClick={() => applyTemplate('sport')}>
                                        Sport
                                    </button>
                                </div>
                            </div>

                            <div className="settings-card">
                                <h2>Notensystem</h2>
                                <div className="input-group">
                                    <label htmlFor="scale">System dieser Klasse</label>
                                    <select id="scale" value={data.scale || 'de6'} onChange={(e) => changeScale(e.target.value)}>
                                        {Object.entries(SCALES).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="settings-card">
                                <h2>Notenkategorien & Gewichtung</h2>
                                <div className="category-list">
                                    {data.categories.map(cat => (
                                        <div key={cat.id} className="settings-box">
                                            <div className="category-item settings-box-row">
                                                <input
                                                    type="text"
                                                    value={cat.name}
                                                    onChange={(e) => updateCategory(cat.id, 'name', e.target.value)}
                                                    placeholder="Kategorie-Name"
                                                    className="settings-category-name"
                                                />
                                                <input
                                                    type="number"
                                                    value={cat.weight}
                                                    onChange={(e) => updateCategory(cat.id, 'weight', parseFloat(e.target.value) || 0)}
                                                    placeholder="Gewichtung %"
                                                    className="settings-weight-input"
                                                />
                                                <button
                                                    className="btn btn-danger settings-shortcut-btn"
                                                    onClick={() => deleteCategory(cat.id)}
                                                >
                                                    ✕
                                                </button>
                                            </div>

                                            <div className="settings-box-sub">
                                                <p className="settings-box-subtitle">
                                                    Tests/Arbeiten in dieser Kategorie:
                                                </p>
                                                {cat.assignments.map(assignment => (
                                                    <div key={assignment.id} className="settings-assignment">
                                                        <div className="settings-assignment-head">
                                                            <input
                                                                type="text"
                                                                value={assignment.name}
                                                                onChange={(e) => renameAssignment(cat.id, assignment.id, e.target.value)}
                                                                placeholder="Test/Arbeit Name"
                                                                className="settings-assignment-name"
                                                            />
                                                            {cat.assignments.length > 1 && (
                                                                <button
                                                                    className="btn btn-secondary settings-assignment-delete"
                                                                    onClick={() => deleteAssignment(cat.id, assignment.id)}
                                                                    title="Test löschen"
                                                                >
                                                                    ✕
                                                                </button>
                                                            )}
                                                        </div>
                                                        <div className="settings-assignment-notes-wrap">
                                                            <input
                                                                type="text"
                                                                value={assignment.notes || ''}
                                                                onChange={(e) => updateAssignmentNotes(cat.id, assignment.id, e.target.value)}
                                                                placeholder="Notizen (z.B. Thema: Bruchrechnung, Schwierigkeit: mittel)"
                                                                className="settings-assignment-notes"
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                                <button
                                                    className="btn btn-primary settings-add-assignment"
                                                    onClick={() => addAssignment(cat.id)}
                                                >
                                                    + Test/Arbeit hinzufügen
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button className="btn btn-primary settings-add-category" onClick={addCategory}>
                                    + Kategorie hinzufügen
                                </button>
                                {(() => {
                                    const totalWeight = data.categories.reduce((sum, cat) => sum + cat.weight, 0);
                                    const isCorrect = totalWeight === 100;
                                    return (
                                        <p className={`settings-weight-status ${isCorrect ? 'settings-weight-status--ok' : 'settings-weight-status--warn'}`}>
                                            Gesamtgewichtung: {totalWeight}%
                                            {!isCorrect && ' (Sollte 100% sein!)'}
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
                                <p className="settings-note">
                                    Standard: 2,514 → 2,51<br />
                                    Aufrunden: 2,511 → 2,52<br />
                                    Abrunden: 2,519 → 2,51<br />
                                    Keine: 2,5123 → 2,512
                                </p>
                            </div>

                            <div className="settings-card">
                                <h2>Farbliche Markierung</h2>
                                <div className="input-group settings-box-row">
                                    <label className="settings-color-toggle">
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
                                    <div className="settings-color-grid">
                                        {data.colorGrading.ranges.map((range, index) => (
                                            <div key={index} className="settings-color-row">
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
                                                    className="settings-color-picker"
                                                />
                                                <span className="settings-color-max">bis {range.max}</span>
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
                                                    className="settings-color-label"
                                                    placeholder="Beschreibung"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="settings-card">
                                <h2>Datenverwaltung</h2>
                                <p className="settings-muted-text">
                                    Alle Klassen werden in diesem Browser gespeichert. Browserdaten löschen heißt Noten weg, speichere deshalb regelmäßig ein Backup.
                                </p>
                                <div className="settings-flex-row">
                                    <button className="btn btn-danger" onClick={deleteClass}>
                                        Diese Klasse löschen
                                    </button>
                                    <button className="btn btn-secondary" onClick={() => clearCache()} title="Löscht alle Einstellungen und Daten aus dem LocalStorage (Backup vorher erstellen)">
                                        Alle Klassen löschen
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
                        <div className="help-page">
                            <div className="settings-card help-card--privacy">
                                <h2>Datenschutz & Privatsphäre</h2>
                                <p className="help-privacy-intro">
                                    Als Lehrkraft arbeitest du mit sensiblen Schülerdaten. Deshalb bleiben Klassen-, Noten- und Bemerkungsdaten vollständig lokal auf diesem Gerät.
                                </p>
                                <div className="help-privacy-box">
                                    <h3 className="help-privacy-title">Was diese App NICHT tut:</h3>
                                    <ul className="settings-list">
                                        <li>Keine Cloud-Speicherung für Klassen-, Noten- oder Schülerdaten</li>
                                        <li>Kein Server und keine Datenbank für deine Klassendaten</li>
                                        <li>Keine Analyse-Skripte in der Notentabelle</li>
                                        <li>Keine Registrierung oder Login erforderlich</li>
                                    </ul>
                                    <h3 className="help-privacy-title">Wo deine Daten gespeichert werden:</h3>
                                    <ul className="settings-list">
                                        <li><strong>LocalStorage deines Browsers:</strong> unverschlüsselt auf diesem Gerät. Sperre deinen Bildschirm</li>
                                        <li>Wer dein Gerät und Browserprofil nutzen kann, kann die Daten lesen</li>
                                        <li>Daten bleiben auch bei geschlossenem Browser erhalten</li>
                                        <li>Bei Export: Dateien werden lokal auf deinem Computer gespeichert</li>
                                    </ul>
                                </div>
                                <div className="info-note info-note--orange">
                                    <strong>Hinweis zur Website-Statistik:</strong> Die Info-Seiten von notenschluss.de zählen Seitenaufrufe anonym. Diese App-Seite lädt kein Analyse-Skript.
                                </div>
                            </div>

                            <div className="settings-card">
                                <h2>Schnellstart</h2>
                                <ol className="settings-list">
                                    <li><strong>Klasseninformationen</strong> oben eingeben (Name, Fach, Schuljahr)</li>
                                    <li><strong>Kategorien anpassen</strong> im Tab "Einstellungen" → Tests/Arbeiten hinzufügen</li>
                                    <li><strong>Schüler hinzufügen</strong> über das Eingabefeld</li>
                                    <li><strong>Noten eintragen</strong> in der Tabelle</li>
                                    <li><strong>Backup speichern</strong> über das Menü „Backup“</li>
                                    <li><strong>Exportieren</strong> als Excel-Datei für Dokumentation</li>
                                </ol>
                            </div>

                            <div className="settings-card">
                                <h2>Noten eintragen</h2>
                                <ul className="settings-list">
                                    <li><strong>Zahlen:</strong> z. B. 1 oder 2,5 (Notensystem unter „Einstellungen“)</li>
                                    {customShortcuts.length > 0 && (
                                        <li><strong>Kürzel:</strong> {customShortcuts.map(s => `"${s.shortcut}" für ${s.description || s.label || s.shortcut}`).join(', ')} (wird nicht in Durchschnitt eingerechnet)</li>
                                    )}
                                    <li><strong>Leer lassen:</strong> Noch keine Leistung erbracht</li>
                                    <li><strong>Pfeiltasten:</strong> Werte mit ↑ ↓ anpassen</li>
                                </ul>
                                <div className="info-note info-note--blue">
                                    <strong>Tipp:</strong> Mit Tab-Taste zwischen Feldern wechseln für schnellere Eingabe
                                </div>
                            </div>

                            <div className="settings-card">
                                <h3>Kategorien & Tests einrichten</h3>
                                <p className="settings-paragraph">Im Tab <strong>"Einstellungen"</strong> kannst du:</p>
                                <ul className="settings-list">
                                    <li><strong>Kategorien erstellen:</strong> z.B. "Schriftlich", "Mündlich", "Praktisch"</li>
                                    <li><strong>Gewichtung festlegen:</strong> Wie viel Prozent jede Kategorie zählt</li>
                                    <li><strong>Tests hinzufügen:</strong> Innerhalb jeder Kategorie beliebig viele Tests/Arbeiten</li>
                                    <li><strong>Umbenennen:</strong> Tests sinnvoll benennen (z.B. "Klassenarbeit 1", "Vokabeltest")</li>
                                </ul>
                                <div className="info-note info-note--orange">
                                    <strong>Wichtig:</strong> Gesamtgewichtung sollte 100% ergeben
                                </div>
                            </div>

                            <div className="settings-card">
                                <h2>Farbliche Markierung</h2>
                                <p className="settings-paragraph">Der Gesamtdurchschnitt kann automatisch eingefärbt werden:</p>
                                <ul className="settings-list">
                                    <li>In <strong>Einstellungen</strong> → "Farbliche Markierung" aktivieren</li>
                                    <li>Notenbereiche definieren (z. B. bis 1,5 = Grün)</li>
                                    <li>Farben individuell anpassen</li>
                                </ul>
                            </div>

                            <div className="settings-card">
                                <h2>Berechnung verstehen</h2>
                                <p className="help-faq-question">So wird der Durchschnitt berechnet:</p>
                                <div className="settings-formula">
                                    1. <strong>Pro Kategorie:</strong><br />
                                    &nbsp;&nbsp;&nbsp;Durchschnitt aller Tests in dieser Kategorie<br />
                                    &nbsp;&nbsp;&nbsp;Beispiel: (Test 1: 2,0 + Test 2: 3,0) / 2 = 2,5<br /><br />

                                    2. <strong>Gesamtdurchschnitt:</strong><br />
                                    &nbsp;&nbsp;&nbsp;Gewichteter Durchschnitt aller Kategorien<br />
                                    &nbsp;&nbsp;&nbsp;Beispiel: (Schriftlich: 2,5 × 60 %) + (Mündlich: 1,5 × 40 %)<br />
                                    &nbsp;&nbsp;&nbsp;= 1,5 + 0,6 = 2,1
                                </div>
                                {customShortcuts.length > 0 && (
                                    <div className="info-note info-note--green">
                                        <strong>Kürzel ({customShortcuts.map(s => `"${s.shortcut}"`).join(', ')})</strong> werden automatisch ignoriert und fließen nicht in die Berechnung ein
                                    </div>
                                )}
                            </div>

                            <div className="settings-card">
                                <h3>Daten & Sicherheit</h3>
                                <ul className="settings-list">
                                    <li><strong>Lokale Speicherung:</strong> Alle Daten bleiben in deinem Browser</li>
                                    <li><strong>Keine Cloud für Klassendaten:</strong> Noten, Namen und Bemerkungen werden nicht ins Internet hochgeladen</li>
                                    <li><strong>Automatisches Speichern:</strong> Jede Änderung wird sofort gespeichert</li>
                                    <li><strong>Browser-abhängig:</strong> Daten nur in diesem Browser verfügbar</li>
                                    <li><strong>Excel-Export:</strong> Für Ausdruck und Dokumentation</li>
                                    <li><strong>JSON-Backup:</strong> Zum Sichern und Wiederherstellen aller Daten</li>
                                </ul>
                                <div className="info-note info-note--blue">
                                    <strong>Tipp:</strong> Regelmäßig JSON-Backup erstellen! Damit kannst du:
                                    <ul>
                                        <li>Daten auf einem anderen Computer öffnen</li>
                                        <li>Eine Klasse auf ein anderes Gerät mitnehmen</li>
                                        <li>Versehentliches Löschen rückgängig machen</li>
                                    </ul>
                                </div>
                                <div className="info-note info-note--red">
                                    <strong>Achtung:</strong> Browser-Daten löschen = Notendaten weg! Immer Backup haben!
                                </div>
                            </div>

                            <div className="settings-card">
                                <h3>Häufige Fragen</h3>
                                <div className="help-faq">
                                    <p className="help-faq-question">Kann ich mehrere Klassen verwalten?</p>
                                    <p className="help-faq-answer">Ja. Lege oben mit „Neue Klasse“ eine weitere an und wechsle über die Auswahl „Klasse“.</p>

                                    <p className="help-faq-question">Was ist der Unterschied zwischen Excel und JSON Export?</p>
                                    <p className="help-faq-answer"><strong>Excel:</strong> Tabelle zum Drucken und Weiterverarbeiten.<br /><strong>JSON:</strong> Backup der Klasse mit ihren Einstellungen, kann wieder geladen werden.</p>

                                    <p className="help-faq-question">Kann ich die Daten auf einem anderen Computer nutzen?</p>
                                    <p className="help-faq-answer">Ja. Speichere ein Backup mit Passwort, übertrage die Datei und lade sie dort. Beachte, welche Übertragungswege deine Schule erlaubt.</p>

                                    <p className="help-faq-question">Was passiert, wenn ich eine Kategorie lösche?</p>
                                    <p className="help-faq-answer">Alle Noten in dieser Kategorie gehen verloren. Speichere vorher ein Backup.</p>

                                    <p className="help-faq-question">Wie viele Tests kann ich pro Kategorie haben?</p>
                                    <p className="help-faq-answer">So viele du brauchst. Die Tabelle scrollt seitlich.</p>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </main>

            <footer className="app-footer">
                <div className="app-footer-title">Noten bleiben in diesem Browser</div>
                <div className="app-footer-links">
                    <a href="datenschutz.html">Datenschutz</a>
                    <span>|</span>
                    <a href="impressum.html">Impressum</a>
                    <span>|</span>
                    <a href="support.html">Fehler melden</a>
                    <span>|</span>
                    <a href="https://github.com/phismith91/notenschluss" target="_blank" rel="noopener noreferrer">GitHub</a>
                </div>
                <div>
                    <a href="https://buymeacoffee.com/philsmith91" target="_blank" rel="noopener noreferrer" className="app-footer-support">Projekt unterstützen</a>
                </div>
            </footer>

            {appDialog.open && (
                <div
                    className="app-dialog-backdrop"
                    role="presentation"
                    onClick={() => closeDialog(appDialog.type === 'alert' ? true : appDialog.type === 'prompt' ? null : false)}
                >
                    <div
                        className="app-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="app-dialog-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <h3 id="app-dialog-title">{appDialog.title}</h3>
                        <p style={{ whiteSpace: 'pre-line' }}>{appDialog.message}</p>
                        {appDialog.type === 'prompt' && (
                            <input
                                className="app-dialog-input"
                                type="text"
                                value={appDialog.inputValue}
                                onChange={(event) => setAppDialog((prev) => ({ ...prev, inputValue: event.target.value }))}
                                placeholder={appDialog.inputPlaceholder}
                                autoFocus
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        closeDialog(appDialog.inputValue.trim());
                                    }
                                }}
                            />
                        )}
                        <div className="app-dialog-actions">
                            {appDialog.type !== 'alert' && (
                                <button className="btn btn-secondary" onClick={() => closeDialog(appDialog.type === 'prompt' ? null : false)}>
                                    {appDialog.cancelLabel}
                                </button>
                            )}
                            <button
                                className={appDialog.danger ? 'btn btn-danger' : 'btn btn-primary'}
                                onClick={() => closeDialog(appDialog.type === 'prompt' ? appDialog.inputValue.trim() : true)}
                            >
                                {appDialog.confirmLabel}
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                        width: 'min(400px, 94vw)',
                        maxWidth: '500px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
                    }}>
                        <h3 style={{ marginTop: 0, marginBottom: '20px' }}>
                            {passwordModal.mode === 'export' ? 'Backup verschlüsseln' : 'Backup entschlüsseln'}
                        </h3>

                        <div style={{ marginBottom: '15px' }}>
                            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>
                                Passwort {passwordModal.mode === 'export' ? '(mind. 8 Zeichen)' : ''}:
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={passwordModal.showPassword ? 'text' : 'password'}
                                    value={passwordModal.password}
                                    onChange={(e) => setPasswordModal({ ...passwordModal, password: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '10px',
                                        paddingRight: '70px',
                                        fontSize: '14px',
                                        border: darkMode ? '1px solid #34495e' : '1px solid #ddd',
                                        borderRadius: '4px',
                                        background: darkMode ? '#34495e' : 'white',
                                        color: darkMode ? '#ecf0f1' : '#2c3e50',
                                        boxSizing: 'border-box'
                                    }}
                                    autoFocus
                                    onKeyDown={(e) => {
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
                                        fontSize: '12px',
                                        padding: '5px'
                                    }}
                                    title={passwordModal.showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                                >
                                    {passwordModal.showPassword ? 'Aus' : 'Zeigen'}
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
                                    onKeyDown={(e) => {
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
                                
                            >
                                {passwordModal.mode === 'export' ? 'Verschlüsseln & Speichern' : 'Entschlüsseln & Laden'}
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
                        width: 'min(360px, 94vw)',
                        maxWidth: '520px',
                        boxShadow: '0 6px 30px rgba(0,0,0,0.4)'
                    }} role="dialog" aria-modal="true" aria-label="Test hinzufügen">
                        <h3 style={{ marginTop: 0, marginBottom: '10px' }}>Test/Arbeit hinzufügen</h3>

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
                            <input value={modalAssignmentName} onChange={(e) => setModalAssignmentName(e.target.value)} placeholder="z.B. Klausur 2" onKeyDown={(e) => { if (e.key === 'Enter') confirmAddAssignmentModal(); }} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: darkMode ? '1px solid #444' : '1px solid #ddd', background: darkMode ? '#2a2a2a' : 'white', color: darkMode ? '#fff' : '#2c3e50' }} autoFocus />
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

function App() {
    const [store, setStore] = useState(() => loadStore(localStorage, emptyClass));
    useEffect(() => saveStore(localStorage, store), [store]);
    const id = store.activeId;

    return (
        <NotenManager
            key={id}
            classId={id}
            classes={store.classes}
            initialData={store.classes[id]}
            onSave={(data) => setStore(s => s.classes[id] === data ? s : { ...s, classes: { ...s.classes, [id]: data } })}
            onSwitchClass={(next) => setStore(s => ({ ...s, activeId: next }))}
            onAddClass={(data) => setStore(s => addClass(s, data))}
            onRemoveClass={(gone) => setStore(s => removeClass(s, gone, emptyClass))}
        />
    );
}

if (typeof window !== 'undefined' && document.getElementById('root')) {
    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(React.createElement(App));
}

export default App;
