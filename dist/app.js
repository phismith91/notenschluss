(() => {
  // src/shims/react-global.js
  var React = window.React;
  var react_global_default = React;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  // src/shims/react-dom-client-global.js
  var ReactDOM = window.ReactDOM;
  var react_dom_client_global_default = ReactDOM;
  var createRoot = ReactDOM.createRoot;

  // src/utils.js
  function parseGradeInput(value, customShortcuts = []) {
    if (value === null || value === void 0) return null;
    const raw = String(value).trim();
    if (raw === "") return null;
    const shortcut = customShortcuts.find((s) => s.shortcut && s.shortcut.toLowerCase() === raw.toLowerCase());
    if (shortcut) return shortcut.shortcut.toLowerCase();
    const normalized = raw.replace(",", ".");
    if (normalized === "." || raw.endsWith(".") || raw.endsWith(",")) return raw;
    const num = parseFloat(normalized);
    if (!isNaN(num)) return num;
    return raw;
  }
  function computeCategoryAverage(grades) {
    if (!Array.isArray(grades)) return null;
    const nums = grades.map((g) => g && typeof g === "object" && "grade" in g ? g.grade : g).map((v) => typeof v === "number" ? v : parseFloat(String(v || "").replace(",", "."))).filter((v) => !Number.isNaN(v));
    if (nums.length === 0) return null;
    return nums.reduce((sum, n) => sum + n, 0) / nums.length;
  }

  // src/app.jsx
  var STORAGE_KEY = "notenmanager_data";
  var loadData = () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    return {
      classInfo: { name: "", subject: "", year: "", teacher: "" },
      categories: [
        {
          id: 1,
          name: "Schriftlich",
          weight: 60,
          assignments: [
            { id: 1, name: "Schriftlich 1", notes: "" }
          ]
        },
        {
          id: 2,
          name: "M\xFCndlich",
          weight: 40,
          assignments: [
            { id: 1, name: "Note 1", notes: "" }
          ]
        }
      ],
      students: [],
      roundingMode: "standard",
      // standard, up, down, none
      colorGrading: {
        enabled: false,
        ranges: [
          { max: 1.5, color: "#4caf50", label: "Sehr gut" },
          { max: 2.5, color: "#8bc34a", label: "Gut" },
          { max: 3.5, color: "#ffc107", label: "Befriedigend" },
          { max: 4.5, color: "#ff9800", label: "Ausreichend" },
          { max: 6, color: "#f44336", label: "Mangelhaft" }
        ]
      }
    };
  };
  var saveData = (data) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  };
  function NotenManager() {
    const [data, setData] = useState(loadData());
    const [activeTab, setActiveTab] = useState("students");
    const [newStudentName, setNewStudentName] = useState("");
    const [showHelp, setShowHelp] = useState(false);
    const [sortMode, setSortMode] = useState("name");
    const [sortOrder, setSortOrder] = useState("asc");
    const [filterText, setFilterText] = useState("");
    const [filterMode, setFilterMode] = useState("none");
    const [showGradeCalculator, setShowGradeCalculator] = useState(false);
    const [targetGrade, setTargetGrade] = useState("2.0");
    const [darkMode, setDarkMode] = useState(() => {
      const saved = localStorage.getItem("notenmanager_darkmode");
      return saved ? JSON.parse(saved) : false;
    });
    const [quickEntryMode, setQuickEntryMode] = useState(false);
    const [quickEntryFocus, setQuickEntryFocus] = useState({ studentIndex: 0, categoryId: null, assignmentId: null });
    const [history, setHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [passwordModal, setPasswordModal] = useState({
      show: false,
      mode: "export",
      // 'export' or 'import'
      password: "",
      confirmPassword: "",
      showPassword: false,
      file: null
    });
    const [appDialog, setAppDialog] = useState({
      open: false,
      type: "alert",
      title: "",
      message: "",
      confirmLabel: "OK",
      cancelLabel: "Abbrechen",
      inputValue: "",
      inputPlaceholder: "",
      danger: false
    });
    const dialogResolverRef = useRef(null);
    const [showAddAssignmentModal, setShowAddAssignmentModal] = useState(false);
    const [modalAssignmentCategoryId, setModalAssignmentCategoryId] = useState(null);
    const [modalAssignmentName, setModalAssignmentName] = useState("");
    const openAddAssignmentModal = (defaultCategoryId) => {
      setModalAssignmentCategoryId(defaultCategoryId || data.categories[0] && data.categories[0].id || null);
      setModalAssignmentName("");
      setShowAddAssignmentModal(true);
    };
    const closeAddAssignmentModal = () => {
      setShowAddAssignmentModal(false);
      setModalAssignmentName("");
      setModalAssignmentCategoryId(null);
    };
    const openDialog = (config) => new Promise((resolve) => {
      dialogResolverRef.current = resolve;
      setAppDialog({
        open: true,
        type: "alert",
        title: "Hinweis",
        message: "",
        confirmLabel: "OK",
        cancelLabel: "Abbrechen",
        inputValue: config.defaultValue || "",
        inputPlaceholder: "",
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
      type: "alert",
      title,
      message,
      ...options
    });
    const showConfirmDialog = (title, message, options = {}) => openDialog({
      type: "confirm",
      title,
      message,
      ...options
    });
    const showPromptDialog = (title, message, options = {}) => openDialog({
      type: "prompt",
      title,
      message,
      ...options
    });
    const confirmAddAssignmentModal = async () => {
      if (!modalAssignmentName || !modalAssignmentCategoryId) {
        await showAlertDialog("Eingabe unvollst\xE4ndig", "Bitte w\xE4hle eine Kategorie und gib einen Namen f\xFCr den Test oder die Arbeit ein.");
        return;
      }
      addAssignment(modalAssignmentCategoryId, modalAssignmentName);
      closeAddAssignmentModal();
    };
    const [customShortcuts, setCustomShortcuts] = useState(() => {
      const saved = localStorage.getItem("notenmanager_shortcuts");
      return saved ? JSON.parse(saved) : [
        { shortcut: "k", description: "krank" }
      ];
    });
    useEffect(() => {
      saveData(data);
      if (historyIndex === -1 || JSON.stringify(data) !== JSON.stringify(history[historyIndex])) {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(JSON.parse(JSON.stringify(data)));
        if (newHistory.length > 50) newHistory.shift();
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
      }
    }, [data]);
    useEffect(() => {
      localStorage.setItem("notenmanager_darkmode", JSON.stringify(darkMode));
      if (darkMode) {
        document.body.classList.add("dark-mode");
        document.body.style.background = "#1a1a1a";
      } else {
        document.body.classList.remove("dark-mode");
        document.body.style.background = "#f5f5f5";
      }
    }, [darkMode]);
    useEffect(() => {
      if (darkMode) {
        document.body.classList.add("dark-mode");
        document.body.style.background = "#1a1a1a";
      }
    }, []);
    useEffect(() => {
      localStorage.setItem("notenmanager_shortcuts", JSON.stringify(customShortcuts));
    }, [customShortcuts]);
    useEffect(() => {
      if (!appDialog.open) return void 0;
      const handleEscape = (event) => {
        if (event.key !== "Escape") return;
        if (appDialog.type === "alert") {
          closeDialog(true);
        } else if (appDialog.type === "prompt") {
          closeDialog(null);
        } else {
          closeDialog(false);
        }
      };
      window.addEventListener("keydown", handleEscape);
      return () => window.removeEventListener("keydown", handleEscape);
    }, [appDialog.open, appDialog.type]);
    const undo = () => {
      if (historyIndex > 0) {
        setHistoryIndex(historyIndex - 1);
        setData(JSON.parse(JSON.stringify(history[historyIndex - 1])));
      }
    };
    const redo = () => {
      if (historyIndex < history.length - 1) {
        setHistoryIndex(historyIndex + 1);
        setData(JSON.parse(JSON.stringify(history[historyIndex + 1])));
      }
    };
    useEffect(() => {
      const handleKeyPress = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) {
          e.preventDefault();
          undo();
        }
        if ((e.ctrlKey || e.metaKey) && (e.key === "y" || e.key === "z" && e.shiftKey)) {
          e.preventDefault();
          redo();
        }
      };
      window.addEventListener("keydown", handleKeyPress);
      return () => window.removeEventListener("keydown", handleKeyPress);
    }, [historyIndex, history]);
    const updateClassInfo = (field, value) => {
      setData((prev) => ({
        ...prev,
        classInfo: { ...prev.classInfo, [field]: value }
      }));
    };
    const addCategory = () => {
      const newId = Math.max(0, ...data.categories.map((c) => c.id)) + 1;
      setData((prev) => ({
        ...prev,
        categories: [...prev.categories, {
          id: newId,
          name: "Neue Kategorie",
          weight: 0,
          assignments: [{ id: 1, name: "Note 1" }]
        }]
      }));
    };
    const addAssignment = (categoryId, assignmentName) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId) return cat;
          const newAssignmentId = Math.max(0, ...cat.assignments.map((a) => a.id)) + 1;
          return {
            ...cat,
            assignments: [...cat.assignments, {
              id: newAssignmentId,
              name: assignmentName ? assignmentName : `${cat.name} ${newAssignmentId}`,
              notes: ""
            }]
          };
        })
      }));
    };
    const renameAssignment = (categoryId, assignmentId, newName) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId) return cat;
          return {
            ...cat,
            assignments: cat.assignments.map(
              (a) => a.id === assignmentId ? { ...a, name: newName } : a
            )
          };
        })
      }));
    };
    const isShortcut = (gradeValue) => {
      if (typeof gradeValue !== "string") return false;
      return customShortcuts.some((s) => s.shortcut.toLowerCase() === gradeValue.toLowerCase());
    };
    const getShortcutLabel = (gradeValue) => {
      const val = typeof gradeValue === "string" ? gradeValue : String(gradeValue);
      const shortcut = customShortcuts.find((s) => s.shortcut && s.shortcut.toLowerCase() === val.toLowerCase());
      return shortcut ? shortcut.description || shortcut.label || shortcut.shortcut : gradeValue;
    };
    const updateAssignmentNotes = (categoryId, assignmentId, notes) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId) return cat;
          return {
            ...cat,
            assignments: cat.assignments.map(
              (a) => a.id === assignmentId ? { ...a, notes } : a
            )
          };
        })
      }));
    };
    const deleteAssignment = (categoryId, assignmentId) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((cat) => {
          if (cat.id !== categoryId) return cat;
          return {
            ...cat,
            assignments: cat.assignments.filter((a) => a.id !== assignmentId)
          };
        }),
        students: prev.students.map((student) => ({
          ...student,
          grades: student.grades.filter(
            (g) => !(g.categoryId === categoryId && g.assignmentId === assignmentId)
          )
        }))
      }));
    };
    const updateCategory = (id, field, value) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map(
          (cat) => cat.id === id ? { ...cat, [field]: value } : cat
        )
      }));
    };
    const deleteCategory = async (id) => {
      const confirmed = await showConfirmDialog(
        "Kategorie l\xF6schen",
        "Wenn du diese Kategorie l\xF6schst, werden auch alle zugeh\xF6rigen Noten dauerhaft entfernt.",
        { confirmLabel: "Kategorie l\xF6schen", danger: true }
      );
      if (!confirmed) return;
      setData((prev) => ({
        ...prev,
        categories: prev.categories.filter((cat) => cat.id !== id),
        students: prev.students.map((student) => ({
          ...student,
          grades: student.grades.filter((g) => g.categoryId !== id)
        }))
      }));
    };
    const addStudent = () => {
      if (!newStudentName.trim()) return;
      const newId = Math.max(0, ...data.students.map((s) => s.id)) + 1;
      setData((prev) => ({
        ...prev,
        students: [...prev.students, {
          id: newId,
          name: newStudentName.trim(),
          grades: [],
          notes: ""
        }]
      }));
      setNewStudentName("");
    };
    const deleteStudent = async (id) => {
      const confirmed = await showConfirmDialog(
        "Sch\xFCler l\xF6schen",
        "Der Sch\xFCler wird mit allen zugeh\xF6rigen Noten und Bemerkungen aus dieser Klasse entfernt.",
        { confirmLabel: "Sch\xFCler l\xF6schen", danger: true }
      );
      if (!confirmed) return;
      setData((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id)
      }));
    };
    const updateGrade = (studentId, categoryId, assignmentId, value) => {
      setData((prev) => ({
        ...prev,
        students: prev.students.map((student) => {
          if (student.id !== studentId) return student;
          const existingGradeIndex = student.grades.findIndex(
            (g) => g.categoryId === categoryId && g.assignmentId === assignmentId
          );
          const newGrades = [...student.grades];
          if (value === "") {
            if (existingGradeIndex >= 0) {
              newGrades.splice(existingGradeIndex, 1);
            }
          } else {
            const parsed = parseGradeInput(value, customShortcuts);
            if (parsed === null) {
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
    const updateNotes = (studentId, notes) => {
      setData((prev) => ({
        ...prev,
        students: prev.students.map(
          (student) => student.id === studentId ? { ...student, notes } : student
        )
      }));
    };
    const calculateAverage = (student) => {
      const totalWeight = data.categories.reduce((sum, cat) => sum + cat.weight, 0);
      if (totalWeight === 0) return null;
      let weightedSum = 0;
      let usedWeight = 0;
      data.categories.forEach((category) => {
        const gradesForCategory = student.grades.filter((g) => g.categoryId === category.id && !isShortcut(g.grade));
        const categoryAvg = computeCategoryAverage(gradesForCategory);
        if (categoryAvg !== null) {
          weightedSum += categoryAvg * category.weight;
          usedWeight += category.weight;
        }
      });
      if (usedWeight === 0) return null;
      const avg = weightedSum / usedWeight;
      switch (data.roundingMode) {
        case "up":
          return Math.ceil(avg * 100) / 100;
        case "down":
          return Math.floor(avg * 100) / 100;
        case "standard":
          return Math.round(avg * 100) / 100;
        case "none":
          return Math.round(avg * 1e3) / 1e3;
        default:
          return Math.round(avg * 100) / 100;
      }
    };
    const getGradeColor = (average) => {
      if (!data.colorGrading.enabled || average === null) return null;
      for (const range of data.colorGrading.ranges) {
        if (average <= range.max) {
          return range.color;
        }
      }
      return null;
    };
    const getSortedStudents = () => {
      let students = [...data.students];
      if (filterText) {
        students = students.filter(
          (s) => s.name.toLowerCase().includes(filterText.toLowerCase())
        );
      }
      if (filterMode === "failing") {
        students = students.filter((s) => {
          const avg = calculateAverage(s);
          return avg !== null && avg >= 4.5;
        });
      } else if (filterMode === "excellent") {
        students = students.filter((s) => {
          const avg = calculateAverage(s);
          return avg !== null && avg <= 2;
        });
      } else if (filterMode === "absences") {
        students = students.filter((s) => countAbsences(s.id) >= 3);
      }
      if (sortMode === "name") {
        students.sort((a, b) => {
          const comparison = a.name.localeCompare(b.name, "de");
          return sortOrder === "asc" ? comparison : -comparison;
        });
      } else if (sortMode === "average") {
        students.sort((a, b) => {
          const avgA = calculateAverage(a) || 999;
          const avgB = calculateAverage(b) || 999;
          const comparison = avgA - avgB;
          return sortOrder === "asc" ? comparison : -comparison;
        });
      }
      return students;
    };
    const getClassStatistics = () => {
      const averages = data.students.map((s) => calculateAverage(s)).filter((avg) => avg !== null);
      if (averages.length === 0) return null;
      const sum = averages.reduce((acc, avg) => acc + avg, 0);
      const classAverage = sum / averages.length;
      const best = Math.min(...averages);
      const worst = Math.max(...averages);
      const gradeDistribution = {
        "1": averages.filter((a) => a >= 1 && a < 1.5).length,
        "2": averages.filter((a) => a >= 1.5 && a < 2.5).length,
        "3": averages.filter((a) => a >= 2.5 && a < 3.5).length,
        "4": averages.filter((a) => a >= 3.5 && a < 4.5).length,
        "5": averages.filter((a) => a >= 4.5 && a < 5.5).length,
        "6": averages.filter((a) => a >= 5.5).length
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
    const exportToExcel = () => {
      const headers = ["Name"];
      data.categories.forEach((cat) => {
        cat.assignments.forEach((assignment) => {
          headers.push(`${cat.name} - ${assignment.name}`);
        });
        headers.push(`${cat.name} \xD8`);
      });
      headers.push("Gesamtdurchschnitt", "Fehlstunden", "Bemerkungen");
      const rows = data.students.map((student) => {
        const row = [student.name];
        data.categories.forEach((category) => {
          const categoryGrades = [];
          category.assignments.forEach((assignment) => {
            const grade = student.grades.find(
              (g) => g.categoryId === category.id && g.assignmentId === assignment.id
            );
            if (grade) {
              row.push(isShortcut(grade.grade) ? getShortcutLabel(grade.grade) : grade.grade);
              if (!isShortcut(grade.grade)) {
                categoryGrades.push(grade.grade);
              }
            } else {
              row.push("");
            }
          });
          if (categoryGrades.length > 0) {
            const catAvg = categoryGrades.reduce((sum, g) => sum + g, 0) / categoryGrades.length;
            row.push(parseFloat(catAvg.toFixed(2)));
          } else {
            row.push("");
          }
        });
        const avg = calculateAverage(student);
        row.push(avg !== null ? parseFloat(avg.toFixed(2)) : "");
        row.push(countAbsences(student.id) || 0);
        row.push(student.notes || "");
        return row;
      });
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const colWidths = [{ wch: 25 }];
      data.categories.forEach((cat) => {
        cat.assignments.forEach(() => colWidths.push({ wch: 8 }));
        colWidths.push({ wch: 12 });
      });
      colWidths.push({ wch: 15 });
      colWidths.push({ wch: 12 });
      colWidths.push({ wch: 35 });
      ws["!cols"] = colWidths;
      const range = XLSX.utils.decode_range(ws["!ref"]);
      for (let R = range.s.r; R <= range.e.r; ++R) {
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const cell_address = XLSX.utils.encode_cell({ r: R, c: C });
          if (!ws[cell_address]) continue;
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
            ws[cell_address].s = {
              alignment: {
                horizontal: C === 0 ? "left" : C === range.e.c ? "left" : "center",
                vertical: "center"
              },
              border: {
                top: { style: "thin", color: { rgb: "CCCCCC" } },
                bottom: { style: "thin", color: { rgb: "CCCCCC" } },
                left: { style: "thin", color: { rgb: "CCCCCC" } },
                right: { style: "thin", color: { rgb: "CCCCCC" } }
              }
            };
            const isDurchschnitt = headers[C].includes("\xD8") || headers[C] === "Gesamtdurchschnitt";
            if (isDurchschnitt && typeof ws[cell_address].v === "number") {
              ws[cell_address].s.font = { bold: true };
              ws[cell_address].s.fill = { fgColor: { rgb: "FFF3E0" } };
            }
          }
        }
      }
      ws["!margins"] = { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 };
      ws["!printHeader"] = [0, 0];
      const wb = XLSX.utils.book_new();
      wb.Props = {
        Title: `${data.classInfo.name || "Klasse"} - ${data.classInfo.subject || "Fach"}`,
        Subject: "Notenliste",
        Author: "Notenmanager",
        CreatedDate: /* @__PURE__ */ new Date()
      };
      XLSX.utils.book_append_sheet(wb, ws, "Noten");
      const filename = `${data.classInfo.name || "Klasse"}_${data.classInfo.subject || "Fach"}_${data.classInfo.year || "Jahr"}.xlsx`;
      XLSX.writeFile(wb, filename);
    };
    const exportToJSON = () => {
      const now = /* @__PURE__ */ new Date();
      const dateStr = now.toISOString().split("T")[0];
      const timeStr = now.toTimeString().split(" ")[0].replace(/:/g, "-");
      const dataStr = JSON.stringify(data, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      const className = data.classInfo.name || "Klasse";
      const subject = data.classInfo.subject || "Fach";
      link.download = `${className}_${subject}_${dateStr}_${timeStr}.json`;
      link.click();
      URL.revokeObjectURL(url);
    };
    const exportEncryptedBackup = async () => {
      if (!window.CryptoJS) {
        await showAlertDialog("Verschl\xFCsselung nicht verf\xFCgbar", "Bitte lade die Seite neu und versuche es dann erneut.");
        return;
      }
      setPasswordModal({
        show: true,
        mode: "export",
        password: "",
        confirmPassword: "",
        showPassword: false,
        file: null
      });
    };
    const performEncryptedExport = async () => {
      const { password, confirmPassword } = passwordModal;
      if (password.length < 6) {
        await showAlertDialog("Passwort zu kurz", "Bitte verwende ein Passwort mit mindestens 6 Zeichen.");
        return;
      }
      if (password !== confirmPassword) {
        await showAlertDialog("Passw\xF6rter stimmen nicht \xFCberein", "Bitte pr\xFCfe beide Eingabefelder und versuche es erneut.");
        return;
      }
      try {
        const jsonStr = JSON.stringify(data);
        const encrypted = CryptoJS.AES.encrypt(jsonStr, password).toString();
        const now = /* @__PURE__ */ new Date();
        const dateStr = now.toISOString().split("T")[0];
        const timeStr = now.toTimeString().split(" ")[0].replace(/:/g, "-");
        const className = data.classInfo.name || "Klasse";
        const subject = data.classInfo.subject || "Fach";
        const blob = new Blob([encrypted], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${className}_${subject}_${dateStr}_${timeStr}_encrypted.enc`;
        link.click();
        URL.revokeObjectURL(url);
        setPasswordModal({ ...passwordModal, show: false });
        await showAlertDialog("Backup erstellt", "Das verschl\xFCsselte Backup wurde gespeichert.\n\nBewahre das Passwort sicher auf.");
      } catch (e) {
        await showAlertDialog("Fehler beim Verschl\xFCsseln", e.message);
      }
    };
    const importEncryptedBackup = async (file) => {
      if (!window.CryptoJS) {
        await showAlertDialog("Verschl\xFCsselung nicht verf\xFCgbar", "Bitte lade die Seite neu und versuche es dann erneut.");
        return;
      }
      setPasswordModal({
        show: true,
        mode: "import",
        password: "",
        confirmPassword: "",
        showPassword: false,
        file
      });
    };
    const performEncryptedImport = async () => {
      const { password, file } = passwordModal;
      if (!file) {
        await showAlertDialog("Keine Datei ausgew\xE4hlt", "Bitte w\xE4hle zuerst eine verschl\xFCsselte Backup-Datei aus.");
        return;
      }
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const encrypted = e.target.result;
          const decrypted = CryptoJS.AES.decrypt(encrypted, password);
          const jsonStr = decrypted.toString(CryptoJS.enc.Utf8);
          if (!jsonStr) {
            await showAlertDialog("Backup konnte nicht entschl\xFCsselt werden", "Das Passwort ist falsch oder die Datei ist besch\xE4digt.");
            return;
          }
          const importedData = JSON.parse(jsonStr);
          if (data.students.length > 0) {
            const confirmed = await showConfirmDialog(
              "Backup laden",
              "Beim Laden des Backups werden die aktuellen Klassendaten \xFCberschrieben.",
              { confirmLabel: "Backup laden", danger: true }
            );
            if (!confirmed) {
              return;
            }
          }
          setData(importedData);
          setPasswordModal({ ...passwordModal, show: false });
          await showAlertDialog("Backup geladen", "Das verschl\xFCsselte Backup wurde erfolgreich importiert.");
        } catch (e2) {
          await showAlertDialog("Fehler beim Entschl\xFCsseln", "Das Passwort ist falsch oder die Datei ist besch\xE4digt.");
        }
      };
      reader.readAsText(file);
    };
    const importFromJSON = async (file) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const importedData = JSON.parse(e.target.result);
          if (importedData.classInfo && importedData.categories && importedData.students) {
            const confirmed = await showConfirmDialog(
              "JSON-Backup laden",
              "Beim Import werden die aktuellen Klassendaten \xFCberschrieben.",
              { confirmLabel: "Backup laden", danger: true }
            );
            if (confirmed) {
              setData(importedData);
              saveData(importedData);
              await showAlertDialog("Daten importiert", "Das JSON-Backup wurde erfolgreich geladen.");
            }
          } else {
            await showAlertDialog("Ung\xFCltiges Dateiformat", "Die gew\xE4hlte Datei enth\xE4lt kein g\xFCltiges Notenschluss-Backup.");
          }
        } catch (error) {
          await showAlertDialog("Fehler beim Importieren", error.message);
        }
      };
      reader.readAsText(file);
    };
    const resetData = async (options = {}) => {
      const { skipConfirm = false } = options;
      if (!skipConfirm) {
        const confirmed = await showConfirmDialog(
          "Alle Daten l\xF6schen",
          "Diese Aktion entfernt die aktuelle Klasse vollst\xE4ndig und kann nicht r\xFCckg\xE4ngig gemacht werden.",
          { confirmLabel: "Alles l\xF6schen", danger: true }
        );
        if (!confirmed) return;
      }
      const emptyData = {
        classInfo: { name: "", subject: "", year: "", teacher: "" },
        categories: [
          {
            id: 1,
            name: "Schriftlich",
            weight: 60,
            assignments: [{ id: 1, name: "Schriftlich 1" }]
          },
          {
            id: 2,
            name: "M\xFCndlich",
            weight: 40,
            assignments: [{ id: 1, name: "Note 1" }]
          }
        ],
        students: [],
        roundingMode: "standard",
        colorGrading: {
          enabled: false,
          ranges: [
            { max: 1.5, color: "#4caf50", label: "Sehr gut" },
            { max: 2.5, color: "#8bc34a", label: "Gut" },
            { max: 3.5, color: "#ffc107", label: "Befriedigend" },
            { max: 4.5, color: "#ff9800", label: "Ausreichend" },
            { max: 6, color: "#f44336", label: "Mangelhaft" }
          ]
        }
      };
      setData(emptyData);
      saveData(emptyData);
    };
    const clearCache = async () => {
      const confirmed = await showConfirmDialog(
        "Cache l\xF6schen",
        "Dadurch werden lokale Einstellungen und gespeicherte Daten aus dem Browser entfernt. Bitte erstelle vorher ein JSON-Backup, falls du Daten behalten m\xF6chtest.",
        { confirmLabel: "Cache l\xF6schen", danger: true }
      );
      if (!confirmed) return;
      const keys = Object.keys(localStorage);
      keys.forEach((k) => {
        if (k.startsWith("notenmanager") || k.startsWith("notenschluss")) {
          localStorage.removeItem(k);
        }
      });
      await showAlertDialog("Cache geleert", "Die Seite wird jetzt neu geladen.");
      window.location.reload();
    };
    const startNewClass = async () => {
      if (data.students.length > 0 || data.classInfo.name) {
        const shouldExport = await showConfirmDialog(
          "Neue Klasse beginnen",
          "F\xFCr die aktuelle Klasse sind bereits Daten vorhanden. M\xF6chtest du vor dem Zur\xFCcksetzen zuerst ein JSON-Backup speichern?",
          { confirmLabel: "Backup speichern" }
        );
        if (shouldExport) {
          exportToJSON();
          const confirmedReset = await showConfirmDialog(
            "Backup gespeichert",
            "Das Backup wurde heruntergeladen. Soll jetzt eine neue, leere Klasse gestartet werden?",
            { confirmLabel: "Neue Klasse starten", danger: true }
          );
          if (confirmedReset) {
            await resetData({ skipConfirm: true });
          }
        }
      } else {
        const confirmed = await showConfirmDialog(
          "Neue Klasse starten",
          "Es sind noch keine Daten vorhanden. M\xF6chtest du mit einer leeren Klasse beginnen?",
          { confirmLabel: "Neue Klasse starten" }
        );
        if (confirmed) {
          await resetData({ skipConfirm: true });
        }
      }
    };
    const applyTemplate = async (templateName) => {
      const templates = {
        grundschule: {
          categories: [
            { id: 1, name: "Schriftlich", weight: 50, assignments: [{ id: 1, name: "Arbeit 1" }] },
            { id: 2, name: "M\xFCndlich", weight: 30, assignments: [{ id: 1, name: "Mitarbeit" }] },
            { id: 3, name: "Sonstiges", weight: 20, assignments: [{ id: 1, name: "Heft" }] }
          ],
          roundingMode: "standard",
          colorGrading: {
            enabled: true,
            ranges: [
              { max: 1.5, color: "#4caf50", label: "Sehr gut" },
              { max: 2.5, color: "#8bc34a", label: "Gut" },
              { max: 3.5, color: "#ffc107", label: "Befriedigend" },
              { max: 4.5, color: "#ff9800", label: "Ausreichend" },
              { max: 6, color: "#f44336", label: "Mangelhaft" }
            ]
          }
        },
        gymnasium: {
          categories: [
            { id: 1, name: "Klausuren", weight: 50, assignments: [{ id: 1, name: "Klausur 1" }] },
            { id: 2, name: "M\xFCndlich", weight: 50, assignments: [{ id: 1, name: "Mitarbeit" }] }
          ],
          roundingMode: "standard",
          colorGrading: {
            enabled: true,
            ranges: [
              { max: 1.5, color: "#4caf50", label: "Sehr gut" },
              { max: 2.5, color: "#8bc34a", label: "Gut" },
              { max: 3.5, color: "#ffc107", label: "Befriedigend" },
              { max: 4.5, color: "#ff9800", label: "Ausreichend" },
              { max: 6, color: "#f44336", label: "Mangelhaft" }
            ]
          }
        },
        sport: {
          categories: [
            { id: 1, name: "Praxis", weight: 70, assignments: [{ id: 1, name: "\xDCbung 1" }] },
            { id: 2, name: "Theorie", weight: 30, assignments: [{ id: 1, name: "Test 1" }] }
          ],
          roundingMode: "standard",
          colorGrading: {
            enabled: true,
            ranges: [
              { max: 1.5, color: "#4caf50", label: "Sehr gut" },
              { max: 2.5, color: "#8bc34a", label: "Gut" },
              { max: 3.5, color: "#ffc107", label: "Befriedigend" },
              { max: 4.5, color: "#ff9800", label: "Ausreichend" },
              { max: 6, color: "#f44336", label: "Mangelhaft" }
            ]
          }
        }
      };
      if (templates[templateName]) {
        const confirmed = await showConfirmDialog(
          "Vorlage anwenden",
          "Die Kategorien und Gewichtungen werden durch die Vorlage ersetzt. Sch\xFCler bleiben erhalten.",
          { confirmLabel: "Vorlage anwenden" }
        );
        if (confirmed) {
          setData((prev) => ({
            ...prev,
            categories: templates[templateName].categories,
            roundingMode: templates[templateName].roundingMode,
            colorGrading: templates[templateName].colorGrading
          }));
        }
      }
    };
    const countAbsences = (studentId) => {
      const student = data.students.find((s) => s.id === studentId);
      if (!student) return 0;
      return student.grades.filter((g) => isShortcut(g.grade)).length;
    };
    const calculateRequiredGrade = (student, targetAvg, categoryId, assignmentId) => {
      const category = data.categories.find((c) => c.id === categoryId);
      if (!category) return null;
      const categoryGrades = student.grades.filter((g) => g.categoryId === categoryId && !isShortcut(g.grade)).map((g) => g.grade);
      const currentSum = categoryGrades.reduce((sum, g) => sum + g, 0);
      const currentCount = categoryGrades.length;
      const requiredGrade = targetAvg * (currentCount + 1) - currentSum;
      {
        darkMode ? "container dark-mode" : "container";
      }
      return {
        requiredGrade,
        currentAvg: currentCount > 0 ? currentSum / currentCount : null,
        feasible: requiredGrade >= 1 && requiredGrade <= 6,
        categoryName: category.name
      };
    };
    return /* @__PURE__ */ react_global_default.createElement("div", { className: "container" }, /* @__PURE__ */ react_global_default.createElement("header", null, /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", flexWrap: "wrap", gap: "20px" } }, /* @__PURE__ */ react_global_default.createElement("div", null, /* @__PURE__ */ react_global_default.createElement("h1", null, "\u{1F4CA} Notenschluss"), (data.classInfo.name || data.classInfo.subject || data.classInfo.year) && /* @__PURE__ */ react_global_default.createElement("div", { style: { fontSize: "16px", color: "#4a4a4a", marginTop: "5px", marginBottom: "10px" } }, /* @__PURE__ */ react_global_default.createElement("strong", null, data.classInfo.name || "Klasse"), data.classInfo.subject && ` | ${data.classInfo.subject}`, data.classInfo.year && ` | ${data.classInfo.year}`, data.classInfo.teacher && /* @__PURE__ */ react_global_default.createElement("span", { style: { marginLeft: "10px", fontSize: "14px", color: "#888" } }, "(", data.classInfo.teacher, ")")), /* @__PURE__ */ react_global_default.createElement("div", { style: {
      display: "inline-flex",
      alignItems: "center",
      gap: "8px",
      background: darkMode ? "#2e7d32" : "#e8f5e9",
      padding: "8px 16px",
      borderRadius: "20px",
      fontSize: "13px",
      color: darkMode ? "#a5d6a7" : "#2e7d32",
      marginTop: "10px"
    } }, /* @__PURE__ */ react_global_default.createElement("span", { style: { fontSize: "16px" } }, "\u{1F512}"), /* @__PURE__ */ react_global_default.createElement("strong", null, "100% Privat"), " - Sch\xFCler- und Notendaten bleiben lokal im Browser. Es gibt keine Cloud f\xFCr Klassendaten.")), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: undo,
        disabled: historyIndex <= 0,
        className: "btn btn-secondary",
        style: { padding: "8px 12px", opacity: historyIndex <= 0 ? 0.5 : 1 },
        title: "R\xFCckg\xE4ngig (Ctrl+Z)"
      },
      "\u21B6 Undo"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: redo,
        disabled: historyIndex >= history.length - 1,
        className: "btn btn-secondary",
        style: { padding: "8px 12px", opacity: historyIndex >= history.length - 1 ? 0.5 : 1 },
        title: "Wiederholen (Ctrl+Y)"
      },
      "\u21B7 Redo"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: () => {
          setDarkMode(!darkMode);
          document.body.classList.toggle("dark-mode");
        },
        className: "btn btn-secondary",
        style: { padding: "8px 12px", fontSize: "16px" },
        title: darkMode ? "Hell-Modus" : "Dunkel-Modus"
      },
      darkMode ? "\u2600\uFE0F" : "\u{1F319}"
    ), /* @__PURE__ */ react_global_default.createElement(
      "a",
      {
        href: "https://buymeacoffee.com/philsmith91",
        target: "_blank",
        rel: "noopener noreferrer",
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          background: "#FFDD00",
          color: "#000000",
          padding: "10px 20px",
          borderRadius: "8px",
          textDecoration: "none",
          fontWeight: "600",
          fontSize: "14px",
          transition: "transform 0.2s",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
        },
        onMouseOver: (e) => e.currentTarget.style.transform = "scale(1.05)",
        onMouseOut: (e) => e.currentTarget.style.transform = "scale(1)"
      },
      /* @__PURE__ */ react_global_default.createElement("span", { style: { fontSize: "18px" } }, "\u2615"),
      "Buy me a coffee"
    ))), /* @__PURE__ */ react_global_default.createElement("div", { className: "header-section" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "class-name" }, "Klassenname"), /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        id: "class-name",
        type: "text",
        value: data.classInfo.name,
        onChange: (e) => updateClassInfo("name", e.target.value),
        placeholder: "z.B. 10a",
        "aria-label": "Klassenname eingeben"
      }
    )), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "subject" }, "Fach"), /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        id: "subject",
        type: "text",
        value: data.classInfo.subject,
        onChange: (e) => updateClassInfo("subject", e.target.value),
        placeholder: "z.B. Mathematik",
        "aria-label": "Fach eingeben"
      }
    )), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "school-year" }, "Schuljahr"), /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        id: "school-year",
        type: "text",
        value: data.classInfo.year,
        onChange: (e) => updateClassInfo("year", e.target.value),
        placeholder: "z.B. 2024/25",
        "aria-label": "Schuljahr eingeben"
      }
    )), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "teacher-name" }, "Lehrer/in"), /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        id: "teacher-name",
        type: "text",
        value: data.classInfo.teacher,
        onChange: (e) => updateClassInfo("teacher", e.target.value),
        placeholder: "z.B. Frau M\xFCller",
        "aria-label": "Lehrername eingeben"
      }
    )))), /* @__PURE__ */ react_global_default.createElement("nav", { "aria-label": "Hauptnavigation" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "tabs", role: "tablist" }, /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        id: "tab-students",
        className: `tab ${activeTab === "students" ? "active" : ""}`,
        onClick: () => setActiveTab("students"),
        role: "tab",
        "aria-label": "Sch\xFCler und Noten verwalten",
        "aria-selected": activeTab === "students",
        "aria-controls": "students-panel"
      },
      "Sch\xFCler & Noten"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        id: "tab-statistics",
        className: `tab ${activeTab === "statistics" ? "active" : ""}`,
        onClick: () => setActiveTab("statistics"),
        role: "tab",
        "aria-label": "Statistiken und Notenspiegel",
        "aria-selected": activeTab === "statistics",
        "aria-controls": "statistics-panel"
      },
      "\u{1F4CA} Statistiken"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        id: "tab-settings",
        className: `tab ${activeTab === "settings" ? "active" : ""}`,
        onClick: () => setActiveTab("settings"),
        role: "tab",
        "aria-label": "Einstellungen \xF6ffnen",
        "aria-selected": activeTab === "settings",
        "aria-controls": "settings-panel"
      },
      "Einstellungen"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        id: "tab-help",
        className: `tab ${activeTab === "help" ? "active" : ""}`,
        onClick: () => setActiveTab("help"),
        role: "tab",
        "aria-label": "Anleitung und Hilfe",
        "aria-selected": activeTab === "help",
        "aria-controls": "help-panel"
      },
      "\u2753 Anleitung"
    ))), /* @__PURE__ */ react_global_default.createElement("main", { id: "main-content" }, /* @__PURE__ */ react_global_default.createElement(
      "section",
      {
        id: "students-panel",
        role: "tabpanel",
        "aria-labelledby": "tab-students",
        hidden: activeTab !== "students",
        style: { display: activeTab === "students" ? "block" : "none" }
      },
      activeTab === "students" && /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, null, /* @__PURE__ */ react_global_default.createElement("div", { className: "add-student-section" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group", style: { flex: 1 } }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "new-student" }, "Neuer Sch\xFCler"), /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          id: "new-student",
          type: "text",
          value: newStudentName,
          onChange: (e) => setNewStudentName(e.target.value),
          onKeyPress: (e) => e.key === "Enter" && addStudent(),
          placeholder: "Name eingeben...",
          "aria-label": "Namen des neuen Sch\xFClers eingeben",
          "data-testid": "new-student-input"
        }
      )), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-primary",
          onClick: addStudent,
          style: { marginTop: "20px" },
          "aria-label": "Sch\xFCler zur Liste hinzuf\xFCgen",
          "data-testid": "add-student-button"
        },
        "+ Sch\xFCler hinzuf\xFCgen"
      )), /* @__PURE__ */ react_global_default.createElement("div", { className: "action-buttons", style: { marginBottom: "20px" } }, /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-success",
          onClick: exportToExcel,
          "aria-label": "Notenliste als Excel-Datei exportieren",
          disabled: data.students.length === 0,
          style: { opacity: data.students.length === 0 ? 0.5 : 1 }
        },
        "\u{1F4E5} Excel exportieren"
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-primary",
          onClick: exportToJSON,
          "aria-label": "Backup als JSON-Datei speichern"
        },
        "\u{1F4BE} Backup speichern"
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-primary",
          onClick: exportEncryptedBackup,
          "aria-label": "Verschl\xFCsseltes Backup speichern",
          style: { background: "#d95b00", color: "#fff" },
          title: "Backup mit Passwort sch\xFCtzen"
        },
        "\u{1F510} Verschl\xFCsselt speichern"
      ), /* @__PURE__ */ react_global_default.createElement(
        "label",
        {
          className: "btn btn-secondary",
          style: { cursor: "pointer", margin: 0 },
          "aria-label": "Backup-Datei laden"
        },
        "\u{1F4C2} Backup laden",
        /* @__PURE__ */ react_global_default.createElement(
          "input",
          {
            type: "file",
            accept: ".json",
            onChange: (e) => {
              if (e.target.files[0]) {
                importFromJSON(e.target.files[0]);
                e.target.value = "";
              }
            },
            style: { display: "none" },
            "aria-label": "JSON-Backup-Datei ausw\xE4hlen"
          }
        )
      ), /* @__PURE__ */ react_global_default.createElement(
        "label",
        {
          className: "btn btn-secondary",
          style: { cursor: "pointer", margin: 0, background: "#d95b00", borderColor: "#d95b00", color: "#fff" },
          "aria-label": "Verschl\xFCsseltes Backup laden",
          title: "Verschl\xFCsseltes Backup mit Passwort \xF6ffnen"
        },
        "\u{1F513} Verschl\xFCsselt laden",
        /* @__PURE__ */ react_global_default.createElement(
          "input",
          {
            type: "file",
            accept: ".enc",
            onChange: (e) => {
              if (e.target.files[0]) {
                importEncryptedBackup(e.target.files[0]);
                e.target.value = "";
              }
            },
            style: { display: "none" },
            "aria-label": "Verschl\xFCsselte Backup-Datei ausw\xE4hlen"
          }
        )
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-primary",
          onClick: startNewClass,
          "aria-label": "Neue Klasse beginnen",
          style: { background: "#9c27b0" }
        },
        "\u2795 Neue Klasse"
      )), data.students.length === 0 ? /* @__PURE__ */ react_global_default.createElement("div", { className: "empty-state" }, /* @__PURE__ */ react_global_default.createElement("div", null, "\u{1F4DA}"), /* @__PURE__ */ react_global_default.createElement("h2", null, "Noch keine Sch\xFCler"), /* @__PURE__ */ react_global_default.createElement("p", null, "F\xFCge den ersten Sch\xFCler hinzu, um zu starten.")) : /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, null, /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", flexWrap: "wrap", gap: "15px" } }, /* @__PURE__ */ react_global_default.createElement("div", { className: "student-count" }, getSortedStudents().length, " / ", data.students.length, " Sch\xFCler", filterText || filterMode !== "none" ? " (gefiltert)" : "", (() => {
        const stats = getClassStatistics();
        return stats && /* @__PURE__ */ react_global_default.createElement("span", { style: { marginLeft: "15px", color: "#4a4a4a", fontSize: "13px" } }, "| Klassendurchschnitt: ", /* @__PURE__ */ react_global_default.createElement("strong", null, stats.classAverage.toFixed(2)), "| Beste: ", /* @__PURE__ */ react_global_default.createElement("strong", null, stats.best.toFixed(2)), "| Schlechteste: ", /* @__PURE__ */ react_global_default.createElement("strong", null, stats.worst.toFixed(2)));
      })()), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          placeholder: "\u{1F50D} Sch\xFCler suchen...",
          value: filterText,
          onChange: (e) => setFilterText(e.target.value),
          style: {
            padding: "6px 12px",
            fontSize: "13px",
            borderRadius: "4px",
            border: "1px solid #ddd",
            minWidth: "150px"
          }
        }
      ), /* @__PURE__ */ react_global_default.createElement(
        "select",
        {
          value: filterMode,
          onChange: (e) => setFilterMode(e.target.value),
          style: {
            padding: "6px 10px",
            fontSize: "13px",
            borderRadius: "4px",
            border: "1px solid #ddd"
          }
        },
        /* @__PURE__ */ react_global_default.createElement("option", { value: "none" }, "Alle anzeigen"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "failing" }, "\u26A0\uFE0F Gef\xE4hrdet (\u22654.5)"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "excellent" }, "\u2B50 Sehr gut (\u22642.0)"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "absences" }, "\u{1F4C5} Viele Fehlstunden (\u22653)")
      ), /* @__PURE__ */ react_global_default.createElement("label", { style: { fontSize: "13px", color: "#4a4a4a" } }, "Sortieren:"), /* @__PURE__ */ react_global_default.createElement(
        "select",
        {
          value: sortMode,
          onChange: (e) => setSortMode(e.target.value),
          style: { padding: "6px 10px", fontSize: "13px", borderRadius: "4px", border: "1px solid #ddd" },
          "aria-label": "Sortierung ausw\xE4hlen"
        },
        /* @__PURE__ */ react_global_default.createElement("option", { value: "name" }, "Nach Name"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "average" }, "Nach Durchschnitt")
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          onClick: () => setSortOrder(sortOrder === "asc" ? "desc" : "asc"),
          style: {
            padding: "6px 12px",
            fontSize: "16px",
            borderRadius: "4px",
            border: "1px solid #ddd",
            background: "white",
            cursor: "pointer"
          },
          "aria-label": `Sortierreihenfolge: ${sortOrder === "asc" ? "Aufsteigend" : "Absteigend"}`,
          title: sortOrder === "asc" ? "Aufsteigend" : "Absteigend"
        },
        sortOrder === "asc" ? "\u2191" : "\u2193"
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          onClick: () => window.print(),
          className: "btn btn-secondary",
          style: { padding: "6px 12px", fontSize: "13px" },
          "aria-label": "Notenliste drucken"
        },
        "\u{1F5A8}\uFE0F Drucken"
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          onClick: () => {
            setActiveTab("statistics");
            setTimeout(() => window.print(), 100);
          },
          className: "btn btn-secondary",
          style: { padding: "6px 12px", fontSize: "13px" },
          "aria-label": "Statistiken drucken"
        },
        "\u{1F4CA} Statistiken drucken"
      ))), /* @__PURE__ */ react_global_default.createElement("div", { className: "table-wrapper", role: "region", "aria-label": "Notentabelle" }, /* @__PURE__ */ react_global_default.createElement("table", { className: "students-table", role: "table", "aria-label": "Sch\xFClernoten" }, /* @__PURE__ */ react_global_default.createElement("thead", null, /* @__PURE__ */ react_global_default.createElement("tr", { role: "row" }, /* @__PURE__ */ react_global_default.createElement("th", { style: { position: "sticky", left: 0, background: "#f8f9fa", zIndex: 10 } }, "Name"), data.categories.map((cat) => /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, { key: cat.id }, cat.assignments.map((assignment) => /* @__PURE__ */ react_global_default.createElement(
        "th",
        {
          key: `${cat.id}-${assignment.id}`,
          title: assignment.notes ? `\u{1F4DD} ${assignment.notes}` : "",
          style: { cursor: assignment.notes ? "help" : "default" }
        },
        assignment.name,
        assignment.notes && /* @__PURE__ */ react_global_default.createElement("span", { style: { marginLeft: "4px", fontSize: "12px" } }, "\u{1F4DD}"),
        /* @__PURE__ */ react_global_default.createElement("br", null),
        /* @__PURE__ */ react_global_default.createElement("small", { style: { color: "#7f8c8d" } }, "(", cat.name, ")")
      )), /* @__PURE__ */ react_global_default.createElement("th", { style: { background: "#e8f5e9", fontWeight: "bold" } }, cat.name, " \xD8", /* @__PURE__ */ react_global_default.createElement("br", null), /* @__PURE__ */ react_global_default.createElement("small", null, "(", cat.weight, "%)")))), /* @__PURE__ */ react_global_default.createElement("th", { style: { background: "#fff3e0", fontWeight: "bold" } }, "Gesamt \xD8"), /* @__PURE__ */ react_global_default.createElement("th", { style: { background: "#ffebee" } }, "Fehlstunden"), /* @__PURE__ */ react_global_default.createElement("th", null, "Bemerkungen"), /* @__PURE__ */ react_global_default.createElement("th", null, "Aktionen"))), /* @__PURE__ */ react_global_default.createElement("tbody", null, getSortedStudents().map((student) => {
        const overallAverage = calculateAverage(student);
        const gradeColor = getGradeColor(overallAverage);
        return /* @__PURE__ */ react_global_default.createElement("tr", { key: student.id }, /* @__PURE__ */ react_global_default.createElement("td", { style: { position: "sticky", left: 0, background: "white", fontWeight: "500", zIndex: 5 } }, student.name), data.categories.map((cat) => {
          const categoryGrades = student.grades.filter((g) => g.categoryId === cat.id && !isShortcut(g.grade)).map((g) => g.grade);
          const categoryAvg = categoryGrades.length > 0 ? categoryGrades.reduce((sum, g) => sum + g, 0) / categoryGrades.length : null;
          return /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, { key: cat.id }, cat.assignments.map((assignment) => {
            const grade = student.grades.find(
              (g) => g.categoryId === cat.id && g.assignmentId === assignment.id
            );
            return /* @__PURE__ */ react_global_default.createElement("td", { key: `${cat.id}-${assignment.id}` }, /* @__PURE__ */ react_global_default.createElement(
              "input",
              {
                type: "text",
                inputMode: "decimal",
                className: "grade-input",
                value: grade ? grade.grade : "",
                onChange: (e) => updateGrade(student.id, cat.id, assignment.id, e.target.value),
                placeholder: "-",
                title: `Note (z.B. 2,5 oder 2.5)${customShortcuts.length > 0 ? " oder K\xFCrzel: " + customShortcuts.map((s) => `"${s.shortcut}"=${s.description || s.label || s.shortcut}`).join(", ") : ""}`
              }
            ));
          }), /* @__PURE__ */ react_global_default.createElement("td", { style: { background: "#f1f8f4", fontWeight: "600", color: "#27ae60" } }, categoryAvg !== null ? categoryAvg.toFixed(2) : "-"));
        }), /* @__PURE__ */ react_global_default.createElement(
          "td",
          {
            className: "average-cell",
            style: {
              background: gradeColor || "#fff8e1",
              color: gradeColor ? "white" : "#d95b00",
              fontWeight: "bold"
            }
          },
          overallAverage !== null ? overallAverage.toFixed(2) : "-"
        ), /* @__PURE__ */ react_global_default.createElement("td", { style: { textAlign: "center", background: "#ffebee", fontWeight: "600", color: "#c62828" } }, countAbsences(student.id) || "-"), /* @__PURE__ */ react_global_default.createElement("td", null, /* @__PURE__ */ react_global_default.createElement(
          "input",
          {
            type: "text",
            className: "notes-input",
            value: student.notes,
            onChange: (e) => updateNotes(student.id, e.target.value),
            placeholder: "Bemerkungen..."
          }
        )), /* @__PURE__ */ react_global_default.createElement("td", { style: { whiteSpace: "nowrap" } }, /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            className: "btn btn-secondary",
            onClick: async () => {
              const currentAvg = calculateAverage(student);
              if (!currentAvg) {
                await showAlertDialog("Noch keine Noten vorhanden", `F\xFCr ${student.name} gibt es noch keine bewerteten Leistungen.`);
                return;
              }
              const target = await showPromptDialog(
                "Zielnote berechnen",
                `Aktueller Durchschnitt von ${student.name}: ${currentAvg.toFixed(2)}

Welche Zielnote soll erreicht werden?`,
                {
                  confirmLabel: "Berechnen",
                  cancelLabel: "Abbrechen",
                  defaultValue: "2.0",
                  inputPlaceholder: "z. B. 2,0"
                }
              );
              if (!target) return;
              const targetNum = parseFloat(target.replace(",", "."));
              if (isNaN(targetNum) || targetNum < 1 || targetNum > 6) {
                await showAlertDialog("Ung\xFCltige Zielnote", "Bitte gib einen Wert zwischen 1,0 und 6,0 ein.");
                return;
              }
              if (data.categories.length === 0) {
                await showAlertDialog("Keine Kategorien vorhanden", "Lege zuerst mindestens eine Kategorie an, bevor du die Zielnote berechnest.");
                return;
              }
              const result = calculateRequiredGrade(student, targetNum, data.categories[0].id);
              if (!result) {
                await showAlertDialog("Berechnung fehlgeschlagen", "Die Zielnote konnte aus den vorhandenen Daten nicht berechnet werden.");
                return;
              }
              let message = `\u{1F4CA} Analyse f\xFCr ${student.name}

`;
              message += `Aktuelle Note: ${currentAvg.toFixed(2)}
`;
              message += `Zielnote: ${targetNum.toFixed(2)}

`;
              if (result.currentAvg) {
                message += `${result.categoryName}-Durchschnitt: ${result.currentAvg.toFixed(2)}
`;
              }
              if (currentAvg <= targetNum) {
                message += `
\u2705 Ziel bereits erreicht!`;
              } else if (!result.feasible) {
                if (result.requiredGrade < 1) {
                  message += `
\u2705 Ziel bereits erreicht!`;
                } else {
                  message += `
\u274C Ziel nicht mehr erreichbar!
Ben\xF6tigte Note: ${result.requiredGrade.toFixed(2)} (au\xDFerhalb 1.0-6.0)`;
                }
              } else {
                message += `
\u{1F3AF} Ben\xF6tigte Note im n\xE4chsten ${result.categoryName}-Test:
${result.requiredGrade.toFixed(2)}`;
              }
              await showAlertDialog("Zielnotenberechner", message, { confirmLabel: "Schlie\xDFen" });
            },
            style: { padding: "5px 10px", fontSize: "12px", marginRight: "5px" },
            title: "Zielnotenberechner"
          },
          "\u{1F3AF}"
        ), /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            className: "btn btn-primary",
            onClick: async () => {
              if (data.categories.length === 0) {
                await showAlertDialog("Keine Kategorien vorhanden", "Bitte lege zuerst eine Kategorie an, bevor du einen Test oder eine Arbeit hinzuf\xFCgst.");
                return;
              }
              openAddAssignmentModal();
            },
            style: { padding: "5px 8px", fontSize: "12px", marginRight: "5px" },
            title: "Neuen Test/Arbeit zu einer Kategorie hinzuf\xFCgen"
          },
          "\u2795"
        ), /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            className: "btn btn-danger",
            onClick: () => deleteStudent(student.id),
            style: { padding: "5px 10px", fontSize: "12px" }
          },
          "L\xF6schen"
        )));
      }))))))
    ), /* @__PURE__ */ react_global_default.createElement(
      "section",
      {
        id: "statistics-panel",
        role: "tabpanel",
        "aria-labelledby": "tab-statistics",
        hidden: activeTab !== "statistics",
        style: { display: activeTab === "statistics" ? "block" : "none" }
      },
      activeTab === "statistics" && /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-page" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-header" }, /* @__PURE__ */ react_global_default.createElement("h2", null, data.classInfo.name || "Klasse", " - ", data.classInfo.subject || "Fach"), /* @__PURE__ */ react_global_default.createElement("p", { className: "stats-subline" }, "Schuljahr: ", data.classInfo.year || "Nicht angegeben", data.classInfo.teacher && ` | Lehrkraft: ${data.classInfo.teacher}`)), (() => {
        const stats = getClassStatistics();
        if (!stats) {
          return /* @__PURE__ */ react_global_default.createElement("div", { className: "empty-state" }, /* @__PURE__ */ react_global_default.createElement("div", null, "\u{1F4CA}"), /* @__PURE__ */ react_global_default.createElement("h2", null, "Noch keine Statistiken verf\xFCgbar"), /* @__PURE__ */ react_global_default.createElement("p", null, "Trage Noten ein, um Statistiken zu sehen."));
        }
        return /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, null, /* @__PURE__ */ react_global_default.createElement("h2", { className: "stats-title" }, "Klassen\xFCbersicht"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-grid" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--avg" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Klassendurchschnitt"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, stats.classAverage.toFixed(2))), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--best" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Beste Note"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, stats.best.toFixed(2))), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--worst" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Schlechteste Note"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, stats.worst.toFixed(2))), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--count" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Sch\xFCler"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, stats.studentsWithGrades, "/", stats.totalStudents), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-caption" }, "mit Noten"))), /* @__PURE__ */ react_global_default.createElement("h2", { className: "stats-title" }, "Notenspiegel"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-list" }, Object.entries(stats.gradeDistribution).map(([grade, count]) => {
          const percentage = stats.studentsWithGrades > 0 ? (count / stats.studentsWithGrades * 100).toFixed(1) : 0;
          const colors = {
            "1": "#4caf50",
            "2": "#8bc34a",
            "3": "#ffc107",
            "4": "#ff9800",
            "5": "#ff5722",
            "6": "#f44336"
          };
          return /* @__PURE__ */ react_global_default.createElement("div", { key: grade }, /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-head" }, /* @__PURE__ */ react_global_default.createElement("span", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Note ", grade)), /* @__PURE__ */ react_global_default.createElement("span", null, count, " Sch\xFCler (", percentage, "%)")), /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-track" }, /* @__PURE__ */ react_global_default.createElement("div", { style: {
            width: `${percentage}%`,
            background: colors[grade],
            minWidth: count > 0 ? "34px" : "0"
          } }, /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-fill", style: { background: colors[grade], width: "100%" } }, count > 0 && count))));
        }))), /* @__PURE__ */ react_global_default.createElement("div", { className: "action-buttons" }, /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            onClick: () => window.print(),
            className: "btn btn-primary",
            "aria-label": "Statistiken drucken"
          },
          "\u{1F5A8}\uFE0F Statistiken drucken"
        )));
      })())
    ), /* @__PURE__ */ react_global_default.createElement(
      "section",
      {
        id: "settings-panel",
        role: "tabpanel",
        "aria-labelledby": "tab-settings",
        hidden: activeTab !== "settings",
        style: { display: activeTab === "settings" ? "block" : "none" }
      },
      activeTab === "settings" && /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-grid" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u{1F3F7}\uFE0F Noten-Shortcuts"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-muted-text" }, 'Definiere K\xFCrzel f\xFCr besondere Eintr\xE4ge (z.B. "k" f\xFCr krank). Diese werden nicht in den Durchschnitt eingerechnet.'), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-box-row" }, customShortcuts.map((shortcut, index) => /* @__PURE__ */ react_global_default.createElement("div", { key: index, className: "shortcut-row settings-box-row" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          className: "shortcut-input",
          type: "text",
          value: shortcut.shortcut,
          onChange: (e) => {
            const newShortcuts = [...customShortcuts];
            newShortcuts[index].shortcut = e.target.value;
            setCustomShortcuts(newShortcuts);
          },
          placeholder: "K\xFCrzel (z.B. k)",
          maxLength: 3
        }
      ), /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          className: "description-input",
          type: "text",
          value: shortcut.description,
          onChange: (e) => {
            const newShortcuts = [...customShortcuts];
            newShortcuts[index].description = e.target.value;
            setCustomShortcuts(newShortcuts);
          },
          placeholder: "Beschreibung/Anzeige"
        }
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-danger settings-shortcut-btn",
          onClick: () => {
            const newShortcuts = customShortcuts.filter((_, i) => i !== index);
            setCustomShortcuts(newShortcuts);
          }
        },
        "\u2715"
      )))), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-primary settings-compact-btn",
          onClick: () => {
            setCustomShortcuts([...customShortcuts, { shortcut: "", description: "" }]);
          }
        },
        "+ Neues K\xFCrzel hinzuf\xFCgen"
      )), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u{1F4CB} Vorlagen (Templates)"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-muted-text" }, "W\xE4hle eine Vorlage f\xFCr dein Fach (ersetzt nur Kategorien, Sch\xFCler bleiben erhalten):"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-flex-row" }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-compact-btn", onClick: () => applyTemplate("grundschule") }, "\u{1F3EB} Grundschule"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-compact-btn", onClick: () => applyTemplate("gymnasium") }, "\u{1F393} Gymnasium"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-compact-btn", onClick: () => applyTemplate("sport") }, "\u26BD Sport"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Notenkategorien & Gewichtung"), /* @__PURE__ */ react_global_default.createElement("div", { className: "category-list" }, data.categories.map((cat) => /* @__PURE__ */ react_global_default.createElement("div", { key: cat.id, className: "settings-box" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "category-item settings-box-row" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          value: cat.name,
          onChange: (e) => updateCategory(cat.id, "name", e.target.value),
          placeholder: "Kategorie-Name",
          className: "settings-category-name"
        }
      ), /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "number",
          value: cat.weight,
          onChange: (e) => updateCategory(cat.id, "weight", parseFloat(e.target.value) || 0),
          placeholder: "Gewichtung %",
          className: "settings-weight-input"
        }
      ), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-danger settings-shortcut-btn",
          onClick: () => deleteCategory(cat.id)
        },
        "\u2715"
      )), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-box-sub" }, /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-box-subtitle" }, "Tests/Arbeiten in dieser Kategorie:"), cat.assignments.map((assignment) => /* @__PURE__ */ react_global_default.createElement("div", { key: assignment.id, className: "settings-assignment" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-assignment-head" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          value: assignment.name,
          onChange: (e) => renameAssignment(cat.id, assignment.id, e.target.value),
          placeholder: "Test/Arbeit Name",
          className: "settings-assignment-name"
        }
      ), cat.assignments.length > 1 && /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-secondary settings-assignment-delete",
          onClick: () => deleteAssignment(cat.id, assignment.id),
          title: "Test l\xF6schen"
        },
        "\u2715"
      )), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-assignment-notes-wrap" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          value: assignment.notes || "",
          onChange: (e) => updateAssignmentNotes(cat.id, assignment.id, e.target.value),
          placeholder: "\u{1F4DD} Notizen (z.B. Thema: Bruchrechnung, Schwierigkeit: mittel)",
          className: "settings-assignment-notes"
        }
      )))), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-primary settings-add-assignment",
          onClick: () => addAssignment(cat.id)
        },
        "+ Test/Arbeit hinzuf\xFCgen"
      ))))), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-add-category", onClick: addCategory }, "+ Kategorie hinzuf\xFCgen"), (() => {
        const totalWeight = data.categories.reduce((sum, cat) => sum + cat.weight, 0);
        const isCorrect = totalWeight === 100;
        return /* @__PURE__ */ react_global_default.createElement("p", { className: `settings-weight-status ${isCorrect ? "settings-weight-status--ok" : "settings-weight-status--warn"}` }, "Gesamtgewichtung: ", totalWeight, "%", !isCorrect && " \u26A0\uFE0F (Sollte 100% sein!)");
      })()), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Rundungseinstellungen"), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", null, "Rundungsmodus"), /* @__PURE__ */ react_global_default.createElement(
        "select",
        {
          value: data.roundingMode,
          onChange: (e) => setData((prev) => ({ ...prev, roundingMode: e.target.value }))
        },
        /* @__PURE__ */ react_global_default.createElement("option", { value: "standard" }, "Standard (kaufm\xE4nnisch)"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "up" }, "Immer aufrunden"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "down" }, "Immer abrunden"),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "none" }, "Keine Rundung (3 Dezimalstellen)")
      )), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-note" }, "Standard: 2.5 \u2192 2.5, 2.51 \u2192 2.51", /* @__PURE__ */ react_global_default.createElement("br", null), "Aufrunden: 2.51 \u2192 2.52", /* @__PURE__ */ react_global_default.createElement("br", null), "Abrunden: 2.59 \u2192 2.59", /* @__PURE__ */ react_global_default.createElement("br", null), "Keine: 2.5123 \u2192 2.512")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Farbliche Markierung"), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group settings-box-row" }, /* @__PURE__ */ react_global_default.createElement("label", { className: "settings-color-toggle" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "checkbox",
          checked: data.colorGrading.enabled,
          onChange: (e) => setData((prev) => ({
            ...prev,
            colorGrading: { ...prev.colorGrading, enabled: e.target.checked }
          }))
        }
      ), "Durchschnittsnoten farblich markieren")), data.colorGrading.enabled && /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-color-grid" }, data.colorGrading.ranges.map((range, index) => /* @__PURE__ */ react_global_default.createElement("div", { key: index, className: "settings-color-row" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "color",
          value: range.color,
          onChange: (e) => {
            const newRanges = [...data.colorGrading.ranges];
            newRanges[index].color = e.target.value;
            setData((prev) => ({
              ...prev,
              colorGrading: { ...prev.colorGrading, ranges: newRanges }
            }));
          },
          className: "settings-color-picker"
        }
      ), /* @__PURE__ */ react_global_default.createElement("span", { className: "settings-color-max" }, "bis ", range.max), /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          value: range.label,
          onChange: (e) => {
            const newRanges = [...data.colorGrading.ranges];
            newRanges[index].label = e.target.value;
            setData((prev) => ({
              ...prev,
              colorGrading: { ...prev.colorGrading, ranges: newRanges }
            }));
          },
          className: "settings-color-label",
          placeholder: "Beschreibung"
        }
      ))))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Datenverwaltung"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-muted-text" }, "Alle Daten werden lokal in deinem Browser gespeichert und verlassen nie deinen Computer."), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-callout" }, "\u{1F4A1} ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Mehrere Klassen verwalten:"), /* @__PURE__ */ react_global_default.createElement("br", null), "1. Aktuelle Klasse als Backup speichern", /* @__PURE__ */ react_global_default.createElement("br", null), '2. "Neue Klasse" Button klicken', /* @__PURE__ */ react_global_default.createElement("br", null), "3. Zum Wechseln: Backup der anderen Klasse laden"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-flex-row" }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-danger", onClick: resetData }, "\u{1F5D1}\uFE0F Alle Daten unwiderruflich l\xF6schen"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: () => clearCache(), title: "L\xF6scht alle Einstellungen und Daten aus dem LocalStorage (Backup vorher erstellen)" }, "\u{1F9F9} Cache l\xF6schen"))))
    ), /* @__PURE__ */ react_global_default.createElement(
      "section",
      {
        id: "help-panel",
        role: "tabpanel",
        "aria-labelledby": "tab-help",
        hidden: activeTab !== "help",
        style: { display: activeTab === "help" ? "block" : "none" }
      },
      activeTab === "help" && /* @__PURE__ */ react_global_default.createElement("div", { className: "help-page" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card help-card--privacy" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u{1F512} Datenschutz & Privatsph\xE4re"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-privacy-intro" }, "Dieser Notenmanager wurde speziell f\xFCr maximalen Datenschutz entwickelt. Als Lehrkraft arbeitest du mit sensiblen Sch\xFClerdaten. Deshalb bleiben Klassen-, Noten- und Bemerkungsdaten vollst\xE4ndig lokal auf diesem Ger\xE4t."), /* @__PURE__ */ react_global_default.createElement("div", { className: "help-privacy-box" }, /* @__PURE__ */ react_global_default.createElement("h3", { className: "help-privacy-title" }, "\u2713 Was diese App NICHT tut:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, "Keine Cloud-Speicherung f\xFCr Klassen-, Noten- oder Sch\xFClerdaten"), /* @__PURE__ */ react_global_default.createElement("li", null, "Kein Server und keine Datenbank f\xFCr deine Klassendaten"), /* @__PURE__ */ react_global_default.createElement("li", null, "Keine Cookies oder Analyse-Skripte innerhalb der Notentabelle"), /* @__PURE__ */ react_global_default.createElement("li", null, "Keine Registrierung oder Login erforderlich"), /* @__PURE__ */ react_global_default.createElement("li", null, "Kein Zugriff von au\xDFen m\xF6glich")), /* @__PURE__ */ react_global_default.createElement("h3", { className: "help-privacy-title" }, "\u2713 Wo deine Daten gespeichert werden:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "LocalStorage deines Browsers:"), " Wie ein privater Tresor auf deinem Computer"), /* @__PURE__ */ react_global_default.createElement("li", null, "Nur du hast Zugriff - nicht mal der Entwickler kann deine Daten sehen"), /* @__PURE__ */ react_global_default.createElement("li", null, "Daten bleiben auch bei geschlossenem Browser erhalten"), /* @__PURE__ */ react_global_default.createElement("li", null, "Bei Export: Dateien werden lokal auf deinem Computer gespeichert"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--orange" }, "\u{1F4A1} ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Hinweis zur Website-Statistik:"), " F\xFCr den \xF6ffentlichen Seitenbetrieb werden nur anonyme Seitenaufrufe gemessen. Klassendaten, Namen und Noten verlassen dabei nie dein Ger\xE4t.")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u{1F4DA} Schnellstart"), /* @__PURE__ */ react_global_default.createElement("ol", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Klasseninformationen"), " oben eingeben (Name, Fach, Schuljahr)"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Kategorien anpassen"), ' im Tab "Einstellungen" \u2192 Tests/Arbeiten hinzuf\xFCgen'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Sch\xFCler hinzuf\xFCgen"), " \xFCber das Eingabefeld"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Noten eintragen"), " in der Tabelle"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Backup erstellen"), ' mit "Backup speichern (JSON)" f\xFCr Sicherheit'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Exportieren"), " als Excel-Datei f\xFCr Dokumentation"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u270F\uFE0F Noten eintragen"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Zahlen:"), " Beliebige Noten (z.B. 1.0, 2.5, 3.75)"), customShortcuts.length > 0 && /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "K\xFCrzel:"), " ", customShortcuts.map((s) => `"${s.shortcut}" f\xFCr ${s.description || s.label || s.shortcut}`).join(", "), " (wird nicht in Durchschnitt eingerechnet)"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Leer lassen:"), " Noch keine Leistung erbracht"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Pfeiltasten:"), " Werte mit \u2191 \u2193 anpassen")), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--blue" }, "\u{1F4A1} ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Tipp:"), " Mit Tab-Taste zwischen Feldern wechseln f\xFCr schnellere Eingabe")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "\u2699\uFE0F Kategorien & Tests einrichten"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-paragraph" }, "Im Tab ", /* @__PURE__ */ react_global_default.createElement("strong", null, '"Einstellungen"'), " kannst du:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Kategorien erstellen:"), ' z.B. "Schriftlich", "M\xFCndlich", "Praktisch"'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Gewichtung festlegen:"), " Wie viel Prozent jede Kategorie z\xE4hlt"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Tests hinzuf\xFCgen:"), " Innerhalb jeder Kategorie beliebig viele Tests/Arbeiten"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Umbenennen:"), ' Tests sinnvoll benennen (z.B. "Klassenarbeit 1", "Vokabeltest")')), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--orange" }, "\u26A0\uFE0F ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Wichtig:"), " Gesamtgewichtung sollte 100% ergeben")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "\u{1F9F9} Cache & Fehlerbehebung"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-paragraph" }, "Wenn die Seite merkw\xFCrdig aussieht oder Einstellungen nicht \xFCbernommen werden, hilft oft das Leeren des lokalen Caches."), /* @__PURE__ */ react_global_default.createElement("ol", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Backup erstellen:"), " Gehe zu ", /* @__PURE__ */ react_global_default.createElement("em", null, "Einstellungen \u2192 Datenverwaltung"), ' und klicke "Backup speichern (JSON)".'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Cache l\xF6schen:"), " In ", /* @__PURE__ */ react_global_default.createElement("em", null, "Einstellungen \u2192 Datenverwaltung"), ' klicke auf "\u{1F9F9} Cache l\xF6schen". Dies entfernt lokale Einstellungen und Daten (LocalStorage).'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Seite neu laden:"), " Nach dem Leeren wird die Seite automatisch neu geladen. Lade anschlie\xDFend ggf. dein JSON-Backup wieder.")), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--blue" }, "\u2139\uFE0F ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Hinweis:"), " Wenn Probleme weiter bestehen, l\xF6sche die Site-Daten \xFCber die Browser-Einstellungen (Einstellungen \u2192 Datenschutz \u2192 Websitedaten l\xF6schen) oder versuche den Browser-Cache zu leeren.")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u{1F3A8} Farbliche Markierung"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-paragraph" }, "Der Gesamtdurchschnitt kann automatisch eingef\xE4rbt werden:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, "In ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Einstellungen"), ' \u2192 "Farbliche Markierung" aktivieren'), /* @__PURE__ */ react_global_default.createElement("li", null, "Notenbereiche definieren (z.B. bis 1.5 = Gr\xFCn)"), /* @__PURE__ */ react_global_default.createElement("li", null, "Farben individuell anpassen"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "\u{1F4CA} Berechnung verstehen"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "So wird der Durchschnitt berechnet:"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-formula" }, "1. ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Pro Kategorie:"), /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Durchschnitt aller Tests in dieser Kategorie", /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Beispiel: (Test1: 2.0 + Test2: 3.0) / 2 = 2.5", /* @__PURE__ */ react_global_default.createElement("br", null), /* @__PURE__ */ react_global_default.createElement("br", null), "2. ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Gesamtdurchschnitt:"), /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Gewichteter Durchschnitt aller Kategorien", /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Beispiel: (Schriftlich: 2.5 \xD7 60%) + (M\xFCndlich: 1.5 \xD7 40%)", /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0= 1.5 + 0.6 = 2.1"), customShortcuts.length > 0 && /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--green" }, "\u2713 ", /* @__PURE__ */ react_global_default.createElement("strong", null, "K\xFCrzel (", customShortcuts.map((s) => `"${s.shortcut}"`).join(", "), ")"), " werden automatisch ignoriert und flie\xDFen nicht in die Berechnung ein")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "\u{1F4BE} Daten & Sicherheit"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Lokale Speicherung:"), " Alle Daten bleiben in deinem Browser"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Keine Cloud f\xFCr Klassendaten:"), " Noten, Namen und Bemerkungen werden nicht ins Internet hochgeladen"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Automatisches Speichern:"), " Jede \xC4nderung wird sofort gespeichert"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Browser-abh\xE4ngig:"), " Daten nur in diesem Browser verf\xFCgbar"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Excel-Export:"), " F\xFCr offizielle Dokumentation (sch\xF6ne Formatierung)"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "JSON-Backup:"), " Zum Sichern und Wiederherstellen aller Daten")), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--blue" }, "\u{1F4A1} ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Tipp:"), " Regelm\xE4\xDFig JSON-Backup erstellen! Damit kannst du:", /* @__PURE__ */ react_global_default.createElement("ul", null, /* @__PURE__ */ react_global_default.createElement("li", null, "Daten auf einem anderen Computer \xF6ffnen"), /* @__PURE__ */ react_global_default.createElement("li", null, "Mehrere Klassen verwalten (exportieren, zur\xFCcksetzen, neue laden)"), /* @__PURE__ */ react_global_default.createElement("li", null, "Versehentliches L\xF6schen r\xFCckg\xE4ngig machen"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--red" }, "\u26A0\uFE0F ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Achtung:"), " Browser-Daten l\xF6schen = Notendaten weg! Immer Backup haben!")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "\u2753 H\xE4ufige Fragen"), /* @__PURE__ */ react_global_default.createElement("div", { className: "help-faq" }, /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Kann ich mehrere Klassen verwalten?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Ja! Exportiere die aktuelle Klasse als JSON-Backup, setze die Daten zur\xFCck, lege eine neue Klasse an. Zum Wechseln einfach das entsprechende Backup laden."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Was ist der Unterschied zwischen Excel und JSON Export?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Excel:"), " Sch\xF6n formatiert f\xFCr Ausdrucke und offizielle Dokumentation.", /* @__PURE__ */ react_global_default.createElement("br", null), /* @__PURE__ */ react_global_default.createElement("strong", null, "JSON:"), " Vollst\xE4ndiges Backup mit allen Einstellungen - kann wieder importiert werden."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Kann ich die Daten auf einem anderen Computer nutzen?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Ja! JSON-Backup exportieren, auf den anderen Computer \xFCbertragen (USB, E-Mail, Cloud), dort die Seite \xF6ffnen und Backup laden."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Was passiert, wenn ich eine Kategorie l\xF6sche?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Alle Noten in dieser Kategorie gehen verloren. Vorher Backup erstellen!"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Wie viele Tests kann ich pro Kategorie haben?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Unbegrenzt! Die Tabelle scrollt automatisch horizontal."))))
    )), /* @__PURE__ */ react_global_default.createElement("footer", { className: "app-footer" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "app-footer-title" }, /* @__PURE__ */ react_global_default.createElement("strong", { className: "app-footer-highlight" }, "\u{1F512} 100% Privat & Sicher"), " - Alle Daten bleiben lokal in deinem Browser"), /* @__PURE__ */ react_global_default.createElement("div", { className: "app-footer-links" }, /* @__PURE__ */ react_global_default.createElement("a", { href: "datenschutz.html" }, "Datenschutz"), /* @__PURE__ */ react_global_default.createElement("span", null, "|"), /* @__PURE__ */ react_global_default.createElement("a", { href: "impressum.html" }, "Impressum"), /* @__PURE__ */ react_global_default.createElement("span", null, "|"), /* @__PURE__ */ react_global_default.createElement("a", { href: "support.html" }, "Fehler melden"), /* @__PURE__ */ react_global_default.createElement("span", null, "|"), /* @__PURE__ */ react_global_default.createElement("a", { href: "https://github.com/phismith91/notenschluss", target: "_blank", rel: "noopener noreferrer" }, "GitHub")), /* @__PURE__ */ react_global_default.createElement("div", null, "Made with \u2764\uFE0F for teachers |", /* @__PURE__ */ react_global_default.createElement(
      "a",
      {
        href: "https://buymeacoffee.com/philsmith91",
        target: "_blank",
        rel: "noopener noreferrer",
        className: "app-footer-support"
      },
      "Support this project \u2615"
    ))), appDialog.open && /* @__PURE__ */ react_global_default.createElement(
      "div",
      {
        className: "app-dialog-backdrop",
        role: "presentation",
        onClick: () => closeDialog(appDialog.type === "alert" ? true : appDialog.type === "prompt" ? null : false)
      },
      /* @__PURE__ */ react_global_default.createElement(
        "div",
        {
          className: "app-dialog",
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": "app-dialog-title",
          onClick: (event) => event.stopPropagation()
        },
        /* @__PURE__ */ react_global_default.createElement("h3", { id: "app-dialog-title" }, appDialog.title),
        /* @__PURE__ */ react_global_default.createElement("p", { style: { whiteSpace: "pre-line" } }, appDialog.message),
        appDialog.type === "prompt" && /* @__PURE__ */ react_global_default.createElement(
          "input",
          {
            className: "app-dialog-input",
            type: "text",
            value: appDialog.inputValue,
            onChange: (event) => setAppDialog((prev) => ({ ...prev, inputValue: event.target.value })),
            placeholder: appDialog.inputPlaceholder,
            autoFocus: true,
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                closeDialog(appDialog.inputValue.trim());
              }
            }
          }
        ),
        /* @__PURE__ */ react_global_default.createElement("div", { className: "app-dialog-actions" }, appDialog.type !== "alert" && /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: () => closeDialog(appDialog.type === "prompt" ? null : false) }, appDialog.cancelLabel), /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            className: appDialog.danger ? "btn btn-danger" : "btn btn-primary",
            onClick: () => closeDialog(appDialog.type === "prompt" ? appDialog.inputValue.trim() : true)
          },
          appDialog.confirmLabel
        ))
      )
    ), passwordModal.show && /* @__PURE__ */ react_global_default.createElement("div", { style: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0,0,0,0.6)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999
    } }, /* @__PURE__ */ react_global_default.createElement("div", { style: {
      background: darkMode ? "#2c3e50" : "white",
      color: darkMode ? "#ecf0f1" : "#2c3e50",
      padding: "30px",
      borderRadius: "8px",
      minWidth: "400px",
      maxWidth: "500px",
      boxShadow: "0 4px 20px rgba(0,0,0,0.3)"
    } }, /* @__PURE__ */ react_global_default.createElement("h3", { style: { marginTop: 0, marginBottom: "20px" } }, passwordModal.mode === "export" ? "\u{1F510} Backup verschl\xFCsseln" : "\u{1F513} Backup entschl\xFCsseln"), /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "15px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "5px", fontWeight: "600" } }, "Passwort ", passwordModal.mode === "export" ? "(mind. 6 Zeichen)" : "", ":"), /* @__PURE__ */ react_global_default.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        type: passwordModal.showPassword ? "text" : "password",
        value: passwordModal.password,
        onChange: (e) => setPasswordModal({ ...passwordModal, password: e.target.value }),
        style: {
          width: "100%",
          padding: "10px",
          paddingRight: "45px",
          fontSize: "14px",
          border: darkMode ? "1px solid #34495e" : "1px solid #ddd",
          borderRadius: "4px",
          background: darkMode ? "#34495e" : "white",
          color: darkMode ? "#ecf0f1" : "#2c3e50",
          boxSizing: "border-box"
        },
        autoFocus: true,
        onKeyPress: (e) => {
          if (e.key === "Enter") {
            if (passwordModal.mode === "export") {
              if (passwordModal.password === passwordModal.confirmPassword) {
                performEncryptedExport();
              }
            } else {
              performEncryptedImport();
            }
          }
        }
      }
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: () => setPasswordModal({ ...passwordModal, showPassword: !passwordModal.showPassword }),
        style: {
          position: "absolute",
          right: "8px",
          top: "50%",
          transform: "translateY(-50%)",
          background: "none",
          border: "none",
          cursor: "pointer",
          fontSize: "18px",
          padding: "5px"
        },
        title: passwordModal.showPassword ? "Passwort verbergen" : "Passwort anzeigen"
      },
      passwordModal.showPassword ? "\u{1F648}" : "\u{1F441}\uFE0F"
    ))), passwordModal.mode === "export" && /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "20px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "5px", fontWeight: "600" } }, "Passwort best\xE4tigen:"), /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        type: passwordModal.showPassword ? "text" : "password",
        value: passwordModal.confirmPassword,
        onChange: (e) => setPasswordModal({ ...passwordModal, confirmPassword: e.target.value }),
        style: {
          width: "100%",
          padding: "10px",
          fontSize: "14px",
          border: darkMode ? "1px solid #34495e" : "1px solid #ddd",
          borderRadius: "4px",
          background: darkMode ? "#34495e" : "white",
          color: darkMode ? "#ecf0f1" : "#2c3e50",
          boxSizing: "border-box"
        },
        onKeyPress: (e) => {
          if (e.key === "Enter" && passwordModal.password === passwordModal.confirmPassword) {
            performEncryptedExport();
          }
        }
      }
    )), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", gap: "10px", justifyContent: "flex-end" } }, /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        className: "btn btn-secondary",
        onClick: () => setPasswordModal({ ...passwordModal, show: false })
      },
      "Abbrechen"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        className: "btn btn-primary",
        onClick: passwordModal.mode === "export" ? performEncryptedExport : performEncryptedImport,
        style: { background: "#d95b00", borderColor: "#d95b00", color: "#fff" }
      },
      passwordModal.mode === "export" ? "\u{1F510} Verschl\xFCsseln & Speichern" : "\u{1F513} Entschl\xFCsseln & Laden"
    )))), showAddAssignmentModal && /* @__PURE__ */ react_global_default.createElement("div", { style: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0,0,0,0.6)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1e4
    } }, /* @__PURE__ */ react_global_default.createElement("div", { style: {
      background: darkMode ? "#222" : "white",
      color: darkMode ? "#fff" : "#2c3e50",
      padding: "20px",
      borderRadius: "8px",
      minWidth: "320px",
      maxWidth: "520px",
      boxShadow: "0 6px 30px rgba(0,0,0,0.4)"
    }, role: "dialog", "aria-modal": "true", "aria-label": "Test hinzuf\xFCgen" }, /* @__PURE__ */ react_global_default.createElement("h3", { style: { marginTop: 0, marginBottom: "10px" } }, "\u2795 Test/Arbeit hinzuf\xFCgen"), /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "10px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "6px", fontWeight: 600 } }, "Kategorie"), /* @__PURE__ */ react_global_default.createElement("select", { value: modalAssignmentCategoryId || "", onChange: (e) => setModalAssignmentCategoryId(parseInt(e.target.value, 10)), style: { width: "100%", padding: "8px", borderRadius: "4px", border: darkMode ? "1px solid #444" : "1px solid #ddd", background: darkMode ? "#2a2a2a" : "white", color: darkMode ? "#fff" : "#2c3e50" } }, /* @__PURE__ */ react_global_default.createElement("option", { value: "", disabled: true }, "-- Kategorie w\xE4hlen --"), data.categories.map((c) => /* @__PURE__ */ react_global_default.createElement("option", { key: c.id, value: c.id }, c.name, " (", c.weight, "%)")))), /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "15px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "6px", fontWeight: 600 } }, "Name des Tests/der Arbeit"), /* @__PURE__ */ react_global_default.createElement("input", { value: modalAssignmentName, onChange: (e) => setModalAssignmentName(e.target.value), placeholder: "z.B. Klausur 2", onKeyPress: (e) => {
      if (e.key === "Enter") confirmAddAssignmentModal();
    }, style: { width: "100%", padding: "8px", borderRadius: "4px", border: darkMode ? "1px solid #444" : "1px solid #ddd", background: darkMode ? "#2a2a2a" : "white", color: darkMode ? "#fff" : "#2c3e50" }, autoFocus: true })), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", justifyContent: "flex-end", gap: "10px" } }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: closeAddAssignmentModal }, "Abbrechen"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary", onClick: confirmAddAssignmentModal }, "Hinzuf\xFCgen")))));
  }
  if (typeof window !== "undefined" && document.getElementById("root")) {
    const root = react_dom_client_global_default.createRoot(document.getElementById("root"));
    root.render(react_global_default.createElement(NotenManager));
  }
  var app_default = NotenManager;
})();
//# sourceMappingURL=app.js.map
