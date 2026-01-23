// Transpiled app entry (moved from inline <script type="text/babel"> in index.html)
// Keep the CDN checks — if React/CDN blocked, we show a helpful message.
// (File created by automated migration for production build using esbuild)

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
    const [customShortcuts, setCustomShortcuts] = useState(() => {
      const saved = localStorage.getItem('notenmanager_shortcuts');
      return saved ? JSON.parse(saved) : [
        { shortcut: 'k', label: 'krank', description: 'Krankmeldung - wird nicht bewertet' }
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

    // Dark Mode speichern
    useEffect(() => {
      localStorage.setItem('notenmanager_darkmode', JSON.stringify(darkMode));
      if (darkMode) {
        document.body.style.background = '#1a1a1a';
      } else {
        document.body.style.background = '#f5f5f5';
      }
    }, [darkMode]);

    // Custom Shortcuts speichern
    useEffect(() => {
      localStorage.setItem('notenmanager_shortcuts', JSON.stringify(customShortcuts));
    }, [darkMode]);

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

    // Assignment hinzufügen
    const addAssignment = (categoryId) => {
      setData(prev => ({
        ...prev,
        categories: prev.categories.map(cat => {
          if (cat.id !== categoryId) return cat;
          const newAssignmentId = Math.max(0, ...cat.assignments.map(a => a.id)) + 1;
          return {
            ...cat,
            assignments: [...cat.assignments, { 
              id: newAssignmentId, 
              name: `${cat.name} ${newAssignmentId}`,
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

    // (Truncated rest — full app logic continues in original source)
  }

  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(React.createElement(NotenManager));

} // End of CDN check
