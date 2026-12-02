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
    if (value === null || value === void 0)
      return null;
    const raw = String(value).trim();
    if (raw === "")
      return null;
    const shortcut = customShortcuts.find((s) => s.shortcut && s.shortcut.toLowerCase() === raw.toLowerCase());
    if (shortcut)
      return shortcut.shortcut.toLowerCase();
    const normalized = raw.replace(",", ".");
    if (normalized === "." || /[.,]$/.test(raw) || /[.,]\d*0$/.test(raw))
      return raw;
    const num = parseFloat(normalized);
    if (!isNaN(num))
      return num;
    return raw;
  }
  function computeCategoryAverage(grades) {
    if (!Array.isArray(grades))
      return null;
    const nums = grades.map((g) => g && typeof g === "object" && "grade" in g ? g.grade : g).map((v) => typeof v === "number" ? v : parseFloat(String(v || "").replace(",", "."))).filter((v) => !Number.isNaN(v));
    if (nums.length === 0)
      return null;
    return nums.reduce((sum, n) => sum + n, 0) / nums.length;
  }
  function formatGrade(value, digits = 2) {
    return value === null || value === void 0 ? "-" : value.toFixed(digits).replace(".", ",");
  }
  function isBackup(data) {
    return Boolean(data && typeof data.classInfo === "object" && data.classInfo && Array.isArray(data.categories) && data.categories.every((c) => c && Array.isArray(c.assignments)) && Array.isArray(data.students) && data.students.every((s) => s && typeof s.name === "string" && Array.isArray(s.grades)));
  }

  // src/scales.js
  var range = (max, color, label) => ({ max, color, label });
  var RED = "#b3261e";
  var ORANGE = "#a34f00";
  var OCHRE = "#7a6000";
  var LEAF = "#46721f";
  var GREEN = "#23672b";
  var inRange = (v, lo, hi) => v >= lo && v < hi;
  var scale = (s) => ({
    ...s,
    best: (list) => (s.higherIsBetter ? Math.max : Math.min)(...list),
    worst: (list) => (s.higherIsBetter ? Math.min : Math.max)(...list)
  });
  var SCALES = {
    de6: scale({
      label: "Noten 1\u20136 (1 ist am besten)",
      min: 1,
      max: 6,
      higherIsBetter: false,
      defaultTarget: "2,0",
      failing: (v) => v >= 4.5,
      excellent: (v) => v <= 2,
      failingLabel: "Gef\xE4hrdet (ab 4,5)",
      excellentLabel: "Sehr gut (bis 2,0)",
      buckets: [["1", 0, 1.5], ["2", 1.5, 2.5], ["3", 2.5, 3.5], ["4", 3.5, 4.5], ["5", 4.5, 5.5], ["6", 5.5, Infinity]],
      ranges: [range(1.5, GREEN, "Sehr gut"), range(2.5, LEAF, "Gut"), range(3.5, OCHRE, "Befriedigend"), range(4.5, ORANGE, "Ausreichend"), range(6, RED, "Mangelhaft")]
    }),
    punkte: scale({
      label: "Notenpunkte 0\u201315 (Oberstufe)",
      min: 0,
      max: 15,
      higherIsBetter: true,
      defaultTarget: "11",
      failing: (v) => v < 5,
      excellent: (v) => v >= 13,
      failingLabel: "Gef\xE4hrdet (unter 5)",
      excellentLabel: "Sehr gut (ab 13)",
      buckets: [["15\u201313", 12.5, Infinity], ["12\u201310", 9.5, 12.5], ["9\u20137", 6.5, 9.5], ["6\u20134", 3.5, 6.5], ["3\u20131", 0.5, 3.5], ["0", -Infinity, 0.5]],
      ranges: [range(4.49, RED, "Nicht ausreichend"), range(6.99, ORANGE, "Ausreichend"), range(9.99, OCHRE, "Befriedigend"), range(12.99, LEAF, "Gut"), range(15, GREEN, "Sehr gut")]
    }),
    ch6: scale({
      label: "Schweiz 1\u20136 (6 ist am besten)",
      min: 1,
      max: 6,
      higherIsBetter: true,
      defaultTarget: "5,0",
      failing: (v) => v < 4,
      excellent: (v) => v >= 5.5,
      failingLabel: "Ungen\xFCgend (unter 4)",
      excellentLabel: "Sehr gut (ab 5,5)",
      buckets: [["6", 5.5, Infinity], ["5", 4.5, 5.5], ["4", 3.5, 4.5], ["3", 2.5, 3.5], ["2", 1.5, 2.5], ["1", -Infinity, 1.5]],
      ranges: [range(3.99, RED, "Ungen\xFCgend"), range(4.49, ORANGE, "Gen\xFCgend"), range(4.99, OCHRE, "Befriedigend"), range(5.49, LEAF, "Gut"), range(6, GREEN, "Sehr gut")]
    })
  };
  var getScale = (data) => SCALES[data.scale] || SCALES.de6;
  var distribution = (averages, s) => s.buckets.map(([label, lo, hi]) => [label, averages.filter((v) => inRange(v, lo, hi)).length]);
  function targetGrade(grades, target, s) {
    const required = target * (grades.length + 1) - grades.reduce((sum, g) => sum + g, 0);
    if (required >= s.min && required <= s.max)
      return { required, status: "possible" };
    const tooGood = s.higherIsBetter ? required > s.max : required < s.min;
    return { required, status: tooGood ? "unreachable" : "any" };
  }

  // src/classes.js
  var STORE_KEY = "notenschluss_classes";
  var OLD_KEY = "notenmanager_data";
  var saveStore = (storage, store) => storage.setItem(STORE_KEY, JSON.stringify(store));
  var nextId = (classes) => String(Math.max(0, ...Object.keys(classes).map(Number)) + 1);
  function loadStore(storage, createEmpty) {
    const stored = storage.getItem(STORE_KEY);
    if (stored)
      return JSON.parse(stored);
    const old = storage.getItem(OLD_KEY);
    const store = { activeId: "1", classes: { 1: old ? JSON.parse(old) : createEmpty() } };
    saveStore(storage, store);
    return store;
  }
  function addClass(store, data) {
    const id = nextId(store.classes);
    return { activeId: id, classes: { ...store.classes, [id]: data } };
  }
  function removeClass(store, id, createEmpty) {
    const classes = { ...store.classes };
    delete classes[id];
    const left = Object.keys(classes);
    if (!left.length)
      return { activeId: "1", classes: { 1: createEmpty() } };
    return { activeId: id === store.activeId ? left[0] : store.activeId, classes };
  }

  // src/crypto.js
  var FORMAT = "notenschluss-v2";
  var ITERATIONS = 6e5;
  var toBase64 = (bytes) => {
    let text = "";
    for (const b of bytes)
      text += String.fromCharCode(b);
    return btoa(text);
  };
  var fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  async function deriveKey(password, salt, iterations) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) {
      throw new Error("Verschl\xFCsselung braucht eine sichere Verbindung (https oder localhost).");
    }
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }
  async function encryptBackup(data, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, ITERATIONS);
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(data)));
    return JSON.stringify({
      format: FORMAT,
      iterations: ITERATIONS,
      salt: toBase64(salt),
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(cipher))
    });
  }
  async function decryptBackup(text, password, legacy) {
    if (text.trim().startsWith("{")) {
      const box = JSON.parse(text);
      if (box.format !== FORMAT || box.iterations > 5e6)
        throw new Error("Unbekanntes Backup-Format");
      const key = await deriveKey(password, fromBase64(box.salt), box.iterations);
      const plain2 = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(box.iv) }, key, fromBase64(box.data));
      return JSON.parse(new TextDecoder().decode(plain2));
    }
    const plain = legacy.AES.decrypt(text.trim(), password).toString(legacy.enc.Utf8);
    if (!plain)
      throw new Error("Falsches Passwort oder besch\xE4digte Datei");
    return JSON.parse(plain);
  }

  // src/app.jsx
  var emptyClass = () => ({
    classInfo: { name: "", subject: "", year: "", teacher: "" },
    categories: [
      { id: 1, name: "Schriftlich", weight: 60, assignments: [{ id: 1, name: "Schriftlich 1", notes: "" }] },
      { id: 2, name: "M\xFCndlich", weight: 40, assignments: [{ id: 1, name: "Note 1", notes: "" }] }
    ],
    students: [],
    scale: "de6",
    roundingMode: "standard",
    // standard, up, down, none
    colorGrading: { enabled: false, ranges: SCALES.de6.ranges.map((r) => ({ ...r })) }
  });
  var classLabel = (c) => [c.classInfo.name || "Neue Klasse", c.classInfo.subject].filter(Boolean).join(", ");
  function NotenManager({ initialData, classId, classes, onSave, onSwitchClass, onAddClass, onRemoveClass }) {
    const [data, setData] = useState(initialData);
    const scale2 = getScale(data);
    const [activeTab, setActiveTab] = useState("students");
    const [newStudentName, setNewStudentName] = useState("");
    const [showHelp, setShowHelp] = useState(false);
    const [sortMode, setSortMode] = useState("name");
    const [sortOrder, setSortOrder] = useState("asc");
    const [filterText, setFilterText] = useState("");
    const [filterMode, setFilterMode] = useState("none");
    const [showGradeCalculator, setShowGradeCalculator] = useState(false);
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
      if (resolver)
        resolver(result);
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
      onSave(data);
      if (historyIndex === -1 || JSON.stringify(data) !== JSON.stringify(history[historyIndex])) {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(JSON.parse(JSON.stringify(data)));
        if (newHistory.length > 50)
          newHistory.shift();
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
      localStorage.setItem("notenmanager_shortcuts", JSON.stringify(customShortcuts));
    }, [customShortcuts]);
    useEffect(() => {
      if (!appDialog.open)
        return void 0;
      const handleEscape = (event) => {
        if (event.key !== "Escape")
          return;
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
          if (cat.id !== categoryId)
            return cat;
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
          if (cat.id !== categoryId)
            return cat;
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
      if (typeof gradeValue !== "string")
        return false;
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
          if (cat.id !== categoryId)
            return cat;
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
          if (cat.id !== categoryId)
            return cat;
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
      if (!confirmed)
        return;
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
      if (!newStudentName.trim())
        return;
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
      if (!confirmed)
        return;
      setData((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id)
      }));
    };
    const updateGrade = (studentId, categoryId, assignmentId, value) => {
      setData((prev) => ({
        ...prev,
        students: prev.students.map((student) => {
          if (student.id !== studentId)
            return student;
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
      if (totalWeight === 0)
        return null;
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
      if (usedWeight === 0)
        return null;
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
      if (!data.colorGrading.enabled || average === null)
        return null;
      for (const range2 of data.colorGrading.ranges) {
        if (average <= range2.max) {
          return range2.color;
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
          return avg !== null && scale2.failing(avg);
        });
      } else if (filterMode === "excellent") {
        students = students.filter((s) => {
          const avg = calculateAverage(s);
          return avg !== null && scale2.excellent(avg);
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
          const avgA = calculateAverage(a) ?? 999;
          const avgB = calculateAverage(b) ?? 999;
          const comparison = avgA - avgB;
          return sortOrder === "asc" ? comparison : -comparison;
        });
      }
      return students;
    };
    const getClassStatistics = () => {
      const averages = data.students.map((s) => calculateAverage(s)).filter((avg) => avg !== null);
      if (averages.length === 0)
        return null;
      const sum = averages.reduce((acc, avg) => acc + avg, 0);
      const classAverage = sum / averages.length;
      const best = scale2.best(averages);
      const worst = scale2.worst(averages);
      const gradeDistribution = distribution(averages, scale2);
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
              const num = computeCategoryAverage([grade.grade]);
              if (isShortcut(grade.grade)) {
                row.push(getShortcutLabel(grade.grade));
              } else {
                row.push(num === null ? grade.grade : num);
                categoryGrades.push(grade.grade);
              }
            } else {
              row.push("");
            }
          });
          const catAvg = computeCategoryAverage(categoryGrades);
          row.push(catAvg === null ? "" : parseFloat(catAvg.toFixed(2)));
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
      const range2 = XLSX.utils.decode_range(ws["!ref"]);
      for (let R = range2.s.r; R <= range2.e.r; ++R) {
        for (let C = range2.s.c; C <= range2.e.c; ++C) {
          const cell_address = XLSX.utils.encode_cell({ r: R, c: C });
          if (!ws[cell_address])
            continue;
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
                horizontal: C === 0 ? "left" : C === range2.e.c ? "left" : "center",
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
      if (password.length < 8) {
        await showAlertDialog("Passwort zu kurz", "Bitte verwende ein Passwort mit mindestens 8 Zeichen.");
        return;
      }
      if (password !== confirmPassword) {
        await showAlertDialog("Passw\xF6rter stimmen nicht \xFCberein", "Bitte pr\xFCfe beide Eingabefelder und versuche es erneut.");
        return;
      }
      try {
        const encrypted = await encryptBackup(data, password);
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
    const takeBackup = async (imported) => {
      if (!isBackup(imported)) {
        await showAlertDialog("Ung\xFCltiges Dateiformat", "Die gew\xE4hlte Datei enth\xE4lt kein g\xFCltiges Notenschluss-Backup.");
        return;
      }
      const base = emptyClass();
      const next = { ...base, ...imported, classInfo: { ...base.classInfo, ...imported.classInfo } };
      if (data.students.length > 0) {
        onAddClass(next);
      } else {
        setData(next);
        await showAlertDialog("Backup geladen", "Die Klasse wurde geladen.");
      }
    };
    const importEncryptedBackup = (file) => {
      setPasswordModal({ show: true, mode: "import", password: "", confirmPassword: "", showPassword: false, file });
    };
    const performEncryptedImport = async () => {
      const { password, file } = passwordModal;
      if (!file) {
        await showAlertDialog("Keine Datei ausgew\xE4hlt", "Bitte w\xE4hle zuerst eine verschl\xFCsselte Backup-Datei aus.");
        return;
      }
      const reader = new FileReader();
      reader.onload = async (e) => {
        let imported;
        try {
          imported = await decryptBackup(e.target.result, password, window.CryptoJS);
        } catch (error) {
          await showAlertDialog("Fehler beim Entschl\xFCsseln", "Das Passwort ist falsch oder die Datei ist besch\xE4digt.");
          return;
        }
        setPasswordModal((prev) => ({ ...prev, show: false, password: "" }));
        await takeBackup(imported);
      };
      reader.readAsText(file);
    };
    const importFromJSON = (file) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        let imported;
        try {
          imported = JSON.parse(e.target.result);
        } catch (error) {
          await showAlertDialog("Fehler beim Importieren", error.message);
          return;
        }
        await takeBackup(imported);
      };
      reader.readAsText(file);
    };
    const deleteClass = async () => {
      const confirmed = await showConfirmDialog(
        "Diese Klasse l\xF6schen",
        `\u201E${classLabel(data)}\u201C wird mit allen Sch\xFClern und Noten gel\xF6scht. Das kann nicht r\xFCckg\xE4ngig gemacht werden.`,
        { confirmLabel: "Klasse l\xF6schen", danger: true }
      );
      if (!confirmed)
        return;
      localStorage.removeItem("notenmanager_data");
      onRemoveClass(classId);
    };
    const clearCache = async () => {
      const confirmed = await showConfirmDialog(
        "Cache l\xF6schen",
        "Dadurch werden alle Klassen und Einstellungen aus diesem Browser entfernt. Speichere vorher von jeder Klasse ein Backup.",
        { confirmLabel: "Cache l\xF6schen", danger: true }
      );
      if (!confirmed)
        return;
      const keys = Object.keys(localStorage);
      keys.forEach((k) => {
        if (k.startsWith("notenmanager") || k.startsWith("notenschluss")) {
          localStorage.removeItem(k);
        }
      });
      await showAlertDialog("Cache geleert", "Die Seite wird jetzt neu geladen.");
      window.location.reload();
    };
    const applyTemplate = async (templateName) => {
      const templates = {
        grundschule: {
          categories: [
            { id: 1, name: "Schriftlich", weight: 50, assignments: [{ id: 1, name: "Arbeit 1" }] },
            { id: 2, name: "M\xFCndlich", weight: 30, assignments: [{ id: 1, name: "Mitarbeit" }] },
            { id: 3, name: "Sonstiges", weight: 20, assignments: [{ id: 1, name: "Heft" }] }
          ],
          roundingMode: "standard"
        },
        gymnasium: {
          categories: [
            { id: 1, name: "Klausuren", weight: 50, assignments: [{ id: 1, name: "Klausur 1" }] },
            { id: 2, name: "M\xFCndlich", weight: 50, assignments: [{ id: 1, name: "Mitarbeit" }] }
          ],
          roundingMode: "standard"
        },
        sport: {
          categories: [
            { id: 1, name: "Praxis", weight: 70, assignments: [{ id: 1, name: "\xDCbung 1" }] },
            { id: 2, name: "Theorie", weight: 30, assignments: [{ id: 1, name: "Test 1" }] }
          ],
          roundingMode: "standard"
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
            colorGrading: { enabled: true, ranges: scale2.ranges.map((r) => ({ ...r })) }
          }));
        }
      }
    };
    const countAbsences = (studentId) => {
      const student = data.students.find((s) => s.id === studentId);
      if (!student)
        return 0;
      return student.grades.filter((g) => isShortcut(g.grade)).length;
    };
    const changeScale = async (id) => {
      if (data.students.some((s) => s.grades.length > 0)) {
        const ok = await showConfirmDialog("Notensystem wechseln", "Bereits eingetragene Noten werden nicht umgerechnet. Die Farbbereiche werden zur\xFCckgesetzt.", { confirmLabel: "Wechseln" });
        if (!ok)
          return;
      }
      setData((prev) => ({ ...prev, scale: id, colorGrading: { ...prev.colorGrading, ranges: SCALES[id].ranges.map((r) => ({ ...r })) } }));
    };
    const showTargetGrade = async (student) => {
      const current = calculateAverage(student);
      if (current === null) {
        await showAlertDialog("Noch keine Noten vorhanden", `F\xFCr ${student.name} gibt es noch keine bewerteten Leistungen.`);
        return;
      }
      const category = data.categories[0];
      const input = await showPromptDialog(
        "Zielnote berechnen",
        `Aktueller Durchschnitt von ${student.name}: ${formatGrade(current)}

Welchen Durchschnitt soll \u201E${category.name}\u201C erreichen?`,
        { confirmLabel: "Berechnen", defaultValue: scale2.defaultTarget }
      );
      if (!input)
        return;
      const target = parseFloat(input.replace(",", "."));
      if (isNaN(target) || target < scale2.min || target > scale2.max) {
        await showAlertDialog("Ung\xFCltige Zielnote", `Bitte gib einen Wert zwischen ${scale2.min} und ${scale2.max} ein.`);
        return;
      }
      const grades = student.grades.filter((g) => g.categoryId === category.id && !isShortcut(g.grade)).map((g) => computeCategoryAverage([g.grade])).filter((g) => g !== null);
      const { required, status } = targetGrade(grades, target, scale2);
      const text = {
        possible: `N\xF6tig im n\xE4chsten Test in \u201E${category.name}\u201C: ${formatGrade(required)}`,
        unreachable: "Mit nur einem weiteren Test ist das Ziel nicht erreichbar.",
        any: "Das Ziel wird mit jeder Note im n\xE4chsten Test erreicht."
      }[status];
      await showAlertDialog("Zielnote", `${student.name}, Ziel ${formatGrade(target)}

${text}`, { confirmLabel: "Schlie\xDFen" });
    };
    return /* @__PURE__ */ react_global_default.createElement("div", { className: "container" }, /* @__PURE__ */ react_global_default.createElement("header", null, /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", flexWrap: "wrap", gap: "20px" } }, /* @__PURE__ */ react_global_default.createElement("div", null, /* @__PURE__ */ react_global_default.createElement("h1", null, "Notenschluss"), (data.classInfo.name || data.classInfo.subject || data.classInfo.year) && /* @__PURE__ */ react_global_default.createElement("div", { style: { fontSize: "16px", color: "#4a4a4a", marginTop: "5px", marginBottom: "10px" } }, /* @__PURE__ */ react_global_default.createElement("strong", null, data.classInfo.name || "Klasse"), data.classInfo.subject && ` | ${data.classInfo.subject}`, data.classInfo.year && ` | ${data.classInfo.year}`, data.classInfo.teacher && /* @__PURE__ */ react_global_default.createElement("span", { style: { marginLeft: "10px", fontSize: "14px", color: "#888" } }, "(", data.classInfo.teacher, ")")), /* @__PURE__ */ react_global_default.createElement("p", { className: "privacy-line" }, "Namen und Noten bleiben in diesem Browser. Sie sind dort nicht verschl\xFCsselt, sperre also dein Ger\xE4t.")), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: undo,
        disabled: historyIndex <= 0,
        className: "btn btn-secondary",
        style: { padding: "8px 12px", opacity: historyIndex <= 0 ? 0.5 : 1 },
        title: "R\xFCckg\xE4ngig (Ctrl+Z)"
      },
      "R\xFCckg\xE4ngig"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: redo,
        disabled: historyIndex >= history.length - 1,
        className: "btn btn-secondary",
        style: { padding: "8px 12px", opacity: historyIndex >= history.length - 1 ? 0.5 : 1 },
        title: "Wiederholen (Ctrl+Y)"
      },
      "Wiederholen"
    ), /* @__PURE__ */ react_global_default.createElement(
      "button",
      {
        onClick: () => {
          setDarkMode(!darkMode);
        },
        className: "btn btn-secondary",
        style: { padding: "8px 12px", fontSize: "16px" },
        title: darkMode ? "Hell-Modus" : "Dunkel-Modus"
      },
      darkMode ? "Hell" : "Dunkel"
    ))), /* @__PURE__ */ react_global_default.createElement("div", { className: "class-bar" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "class-switch" }, "Klasse"), /* @__PURE__ */ react_global_default.createElement("select", { id: "class-switch", value: classId, onChange: (e) => onSwitchClass(e.target.value) }, Object.entries(classes).map(([id, c]) => /* @__PURE__ */ react_global_default.createElement("option", { key: id, value: id }, classLabel(id === classId ? data : c)))), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: () => onAddClass(emptyClass()) }, "Neue Klasse")), /* @__PURE__ */ react_global_default.createElement("div", { className: "header-section" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "class-name" }, "Klassenname"), /* @__PURE__ */ react_global_default.createElement(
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
      "Statistiken"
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
      "Anleitung"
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
          onKeyDown: (e) => e.key === "Enter" && addStudent(),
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
      )), /* @__PURE__ */ react_global_default.createElement("div", { className: "action-buttons", style: { marginBottom: "20px" } }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: () => openAddAssignmentModal(), disabled: data.categories.length === 0 }, "Test hinzuf\xFCgen"), /* @__PURE__ */ react_global_default.createElement(
        "button",
        {
          className: "btn btn-secondary",
          onClick: exportToExcel,
          "aria-label": "Notenliste als Excel-Datei exportieren",
          disabled: data.students.length === 0
        },
        "Excel exportieren"
      ), /* @__PURE__ */ react_global_default.createElement("details", { className: "data-menu" }, /* @__PURE__ */ react_global_default.createElement("summary", { className: "btn btn-secondary" }, "Backup"), /* @__PURE__ */ react_global_default.createElement("div", { className: "data-menu-list", onClick: (e) => {
        if (e.target.tagName === "BUTTON")
          e.currentTarget.parentElement.open = false;
      } }, /* @__PURE__ */ react_global_default.createElement("button", { onClick: exportEncryptedBackup }, "Speichern mit Passwort"), /* @__PURE__ */ react_global_default.createElement("button", { onClick: exportToJSON, "aria-label": "Backup als JSON-Datei speichern" }, "Speichern ohne Passwort"), /* @__PURE__ */ react_global_default.createElement("label", null, "Backup laden", /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "file",
          accept: ".enc,.json",
          className: "visually-hidden",
          onChange: (e) => {
            const file = e.target.files[0];
            if (!file)
              return;
            (file.name.endsWith(".json") ? importFromJSON : importEncryptedBackup)(file);
            e.target.value = "";
            e.target.closest("details").open = false;
          }
        }
      ))))), data.students.length === 0 ? /* @__PURE__ */ react_global_default.createElement("div", { className: "empty-state" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Noch keine Sch\xFCler"), /* @__PURE__ */ react_global_default.createElement("p", null, "F\xFCge den ersten Sch\xFCler hinzu, um zu starten.")) : /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, null, /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px", flexWrap: "wrap", gap: "15px" } }, /* @__PURE__ */ react_global_default.createElement("div", { className: "student-count" }, getSortedStudents().length, " / ", data.students.length, " Sch\xFCler", filterText || filterMode !== "none" ? " (gefiltert)" : "", (() => {
        const stats = getClassStatistics();
        return stats && /* @__PURE__ */ react_global_default.createElement("span", { style: { marginLeft: "15px", color: "#4a4a4a", fontSize: "13px" } }, "| Klassendurchschnitt: ", /* @__PURE__ */ react_global_default.createElement("strong", null, formatGrade(stats.classAverage)), "| Beste: ", /* @__PURE__ */ react_global_default.createElement("strong", null, formatGrade(stats.best)), "| Schlechteste: ", /* @__PURE__ */ react_global_default.createElement("strong", null, formatGrade(stats.worst)));
      })()), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          placeholder: "Sch\xFCler suchen",
          "aria-label": "Sch\xFCler suchen",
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
        /* @__PURE__ */ react_global_default.createElement("option", { value: "failing" }, scale2.failingLabel),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "excellent" }, scale2.excellentLabel),
        /* @__PURE__ */ react_global_default.createElement("option", { value: "absences" }, "Ab 3 Fehlstunden")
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
        "Drucken"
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
        "Statistiken drucken"
      ))), /* @__PURE__ */ react_global_default.createElement("div", { className: "table-wrapper", role: "region", "aria-label": "Notentabelle" }, /* @__PURE__ */ react_global_default.createElement("table", { className: "students-table", role: "table", "aria-label": "Sch\xFClernoten" }, /* @__PURE__ */ react_global_default.createElement("thead", null, /* @__PURE__ */ react_global_default.createElement("tr", { role: "row" }, /* @__PURE__ */ react_global_default.createElement("th", { style: { position: "sticky", left: 0, background: "#f8f9fa", zIndex: 10 } }, "Name"), data.categories.map((cat) => /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, { key: cat.id }, cat.assignments.map((assignment) => /* @__PURE__ */ react_global_default.createElement(
        "th",
        {
          key: `${cat.id}-${assignment.id}`,
          title: assignment.notes || "",
          style: { cursor: assignment.notes ? "help" : "default" }
        },
        assignment.name,
        assignment.notes && /* @__PURE__ */ react_global_default.createElement("span", { style: { marginLeft: "4px", fontSize: "12px" } }, "(Notiz)"),
        /* @__PURE__ */ react_global_default.createElement("br", null),
        /* @__PURE__ */ react_global_default.createElement("small", { style: { color: "#7f8c8d" } }, "(", cat.name, ")")
      )), /* @__PURE__ */ react_global_default.createElement("th", { style: { background: "#e8f5e9", fontWeight: "bold" } }, cat.name, " \xD8", /* @__PURE__ */ react_global_default.createElement("br", null), /* @__PURE__ */ react_global_default.createElement("small", null, "(", cat.weight, "%)")))), /* @__PURE__ */ react_global_default.createElement("th", { style: { background: "#fff3e0", fontWeight: "bold" } }, "Gesamt \xD8"), /* @__PURE__ */ react_global_default.createElement("th", { style: { background: "#ffebee" } }, "Fehlstunden"), /* @__PURE__ */ react_global_default.createElement("th", null, "Bemerkungen"), /* @__PURE__ */ react_global_default.createElement("th", null, "Aktionen"))), /* @__PURE__ */ react_global_default.createElement("tbody", null, getSortedStudents().map((student) => {
        const overallAverage = calculateAverage(student);
        const gradeColor = getGradeColor(overallAverage);
        return /* @__PURE__ */ react_global_default.createElement("tr", { key: student.id }, /* @__PURE__ */ react_global_default.createElement("td", { style: { position: "sticky", left: 0, background: "white", fontWeight: "500", zIndex: 5 } }, student.name), data.categories.map((cat) => {
          const categoryGrades = student.grades.filter((g) => g.categoryId === cat.id && !isShortcut(g.grade)).map((g) => g.grade);
          const categoryAvg = computeCategoryAverage(categoryGrades);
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
                value: grade ? String(grade.grade).replace(".", ",") : "",
                onChange: (e) => updateGrade(student.id, cat.id, assignment.id, e.target.value),
                placeholder: "-",
                title: `Note (z.B. 2,5 oder 2.5)${customShortcuts.length > 0 ? " oder K\xFCrzel: " + customShortcuts.map((s) => `"${s.shortcut}"=${s.description || s.label || s.shortcut}`).join(", ") : ""}`
              }
            ));
          }), /* @__PURE__ */ react_global_default.createElement("td", { style: { background: "#f1f8f4", fontWeight: "600" } }, formatGrade(categoryAvg)));
        }), /* @__PURE__ */ react_global_default.createElement(
          "td",
          {
            className: "average-cell",
            style: {
              background: gradeColor || "#fff8e1",
              color: gradeColor ? "white" : "inherit",
              fontWeight: "bold"
            }
          },
          formatGrade(overallAverage)
        ), /* @__PURE__ */ react_global_default.createElement("td", { style: { textAlign: "center", background: "#ffebee", fontWeight: "600", color: "#c62828" } }, countAbsences(student.id) || "-"), /* @__PURE__ */ react_global_default.createElement("td", null, /* @__PURE__ */ react_global_default.createElement(
          "input",
          {
            type: "text",
            className: "notes-input",
            value: student.notes || "",
            "aria-label": `Bemerkung zu ${student.name}`,
            onChange: (e) => updateNotes(student.id, e.target.value),
            placeholder: "Bemerkungen..."
          }
        )), /* @__PURE__ */ react_global_default.createElement("td", { style: { whiteSpace: "nowrap" } }, /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            className: "btn btn-secondary",
            onClick: () => showTargetGrade(student),
            disabled: data.categories.length === 0,
            style: { padding: "5px 10px", fontSize: "12px", marginRight: "5px" }
          },
          "Zielnote"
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
          return /* @__PURE__ */ react_global_default.createElement("div", { className: "empty-state" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Noch keine Statistiken verf\xFCgbar"), /* @__PURE__ */ react_global_default.createElement("p", null, "Trage Noten ein, um Statistiken zu sehen."));
        }
        return /* @__PURE__ */ react_global_default.createElement(react_global_default.Fragment, null, /* @__PURE__ */ react_global_default.createElement("h2", { className: "stats-title" }, "Klassen\xFCbersicht"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-grid" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--avg" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Klassendurchschnitt"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, formatGrade(stats.classAverage))), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--best" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Beste Note"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, formatGrade(stats.best))), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--worst" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Schlechteste Note"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, formatGrade(stats.worst))), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-card stats-card--count" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Sch\xFCler"), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-metric" }, stats.studentsWithGrades, "/", stats.totalStudents), /* @__PURE__ */ react_global_default.createElement("div", { className: "stats-caption" }, "mit Noten"))), /* @__PURE__ */ react_global_default.createElement("h2", { className: "stats-title" }, "Notenspiegel"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-list" }, stats.gradeDistribution.map(([label, count], i) => {
          const percentage = count / stats.studentsWithGrades * 100;
          const color = ["#23672b", "#46721f", "#7a6000", "#a34f00", "#b3261e", "#8c1d18"][i];
          return /* @__PURE__ */ react_global_default.createElement("div", { key: label }, /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-head" }, /* @__PURE__ */ react_global_default.createElement("span", null, /* @__PURE__ */ react_global_default.createElement("strong", null, data.scale === "punkte" ? `${label} Punkte` : `Note ${label}`)), /* @__PURE__ */ react_global_default.createElement("span", null, count, " Sch\xFCler (", formatGrade(percentage, 1), " %)")), /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-track" }, /* @__PURE__ */ react_global_default.createElement("div", { style: { width: `${percentage}%`, background: color, minWidth: count > 0 ? "34px" : "0" } }, /* @__PURE__ */ react_global_default.createElement("div", { className: "grade-distribution-fill", style: { background: color, width: "100%" } }, count > 0 && count))));
        }))), /* @__PURE__ */ react_global_default.createElement("div", { className: "action-buttons" }, /* @__PURE__ */ react_global_default.createElement(
          "button",
          {
            onClick: () => window.print(),
            className: "btn btn-primary",
            "aria-label": "Statistiken drucken"
          },
          "Statistiken drucken"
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
      activeTab === "settings" && /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-grid" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Noten-Shortcuts"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-muted-text" }, 'Definiere K\xFCrzel f\xFCr besondere Eintr\xE4ge (z.B. "k" f\xFCr krank). Diese werden nicht in den Durchschnitt eingerechnet.'), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-box-row" }, customShortcuts.map((shortcut, index) => /* @__PURE__ */ react_global_default.createElement("div", { key: index, className: "shortcut-row settings-box-row" }, /* @__PURE__ */ react_global_default.createElement(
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
      )), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Vorlagen"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-muted-text" }, "W\xE4hle eine Vorlage f\xFCr dein Fach (ersetzt nur Kategorien, Sch\xFCler bleiben erhalten):"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-flex-row" }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-compact-btn", onClick: () => applyTemplate("grundschule") }, "Grundschule"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-compact-btn", onClick: () => applyTemplate("gymnasium") }, "Gymnasium"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary settings-compact-btn", onClick: () => applyTemplate("sport") }, "Sport"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Notensystem"), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group" }, /* @__PURE__ */ react_global_default.createElement("label", { htmlFor: "scale" }, "System dieser Klasse"), /* @__PURE__ */ react_global_default.createElement("select", { id: "scale", value: data.scale || "de6", onChange: (e) => changeScale(e.target.value) }, Object.entries(SCALES).map(([id, s]) => /* @__PURE__ */ react_global_default.createElement("option", { key: id, value: id }, s.label))))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Notenkategorien & Gewichtung"), /* @__PURE__ */ react_global_default.createElement("div", { className: "category-list" }, data.categories.map((cat) => /* @__PURE__ */ react_global_default.createElement("div", { key: cat.id, className: "settings-box" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "category-item settings-box-row" }, /* @__PURE__ */ react_global_default.createElement(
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
          placeholder: "Notizen (z.B. Thema: Bruchrechnung, Schwierigkeit: mittel)",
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
        return /* @__PURE__ */ react_global_default.createElement("p", { className: `settings-weight-status ${isCorrect ? "settings-weight-status--ok" : "settings-weight-status--warn"}` }, "Gesamtgewichtung: ", totalWeight, "%", !isCorrect && " (Sollte 100% sein!)");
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
      )), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-note" }, "Standard: 2,514 \u2192 2,51", /* @__PURE__ */ react_global_default.createElement("br", null), "Aufrunden: 2,511 \u2192 2,52", /* @__PURE__ */ react_global_default.createElement("br", null), "Abrunden: 2,519 \u2192 2,51", /* @__PURE__ */ react_global_default.createElement("br", null), "Keine: 2,5123 \u2192 2,512")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Farbliche Markierung"), /* @__PURE__ */ react_global_default.createElement("div", { className: "input-group settings-box-row" }, /* @__PURE__ */ react_global_default.createElement("label", { className: "settings-color-toggle" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "checkbox",
          checked: data.colorGrading.enabled,
          onChange: (e) => setData((prev) => ({
            ...prev,
            colorGrading: { ...prev.colorGrading, enabled: e.target.checked }
          }))
        }
      ), "Durchschnittsnoten farblich markieren")), data.colorGrading.enabled && /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-color-grid" }, data.colorGrading.ranges.map((range2, index) => /* @__PURE__ */ react_global_default.createElement("div", { key: index, className: "settings-color-row" }, /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "color",
          value: range2.color,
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
      ), /* @__PURE__ */ react_global_default.createElement("span", { className: "settings-color-max" }, "bis ", range2.max), /* @__PURE__ */ react_global_default.createElement(
        "input",
        {
          type: "text",
          value: range2.label,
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
      ))))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Datenverwaltung"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-muted-text" }, "Alle Klassen werden in diesem Browser gespeichert. Browserdaten l\xF6schen hei\xDFt Noten weg, speichere deshalb regelm\xE4\xDFig ein Backup."), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-flex-row" }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-danger", onClick: deleteClass }, "Diese Klasse l\xF6schen"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: () => clearCache(), title: "L\xF6scht alle Einstellungen und Daten aus dem LocalStorage (Backup vorher erstellen)" }, "Alle Klassen l\xF6schen"))))
    ), /* @__PURE__ */ react_global_default.createElement(
      "section",
      {
        id: "help-panel",
        role: "tabpanel",
        "aria-labelledby": "tab-help",
        hidden: activeTab !== "help",
        style: { display: activeTab === "help" ? "block" : "none" }
      },
      activeTab === "help" && /* @__PURE__ */ react_global_default.createElement("div", { className: "help-page" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card help-card--privacy" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Datenschutz & Privatsph\xE4re"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-privacy-intro" }, "Als Lehrkraft arbeitest du mit sensiblen Sch\xFClerdaten. Deshalb bleiben Klassen-, Noten- und Bemerkungsdaten vollst\xE4ndig lokal auf diesem Ger\xE4t."), /* @__PURE__ */ react_global_default.createElement("div", { className: "help-privacy-box" }, /* @__PURE__ */ react_global_default.createElement("h3", { className: "help-privacy-title" }, "Was diese App NICHT tut:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, "Keine Cloud-Speicherung f\xFCr Klassen-, Noten- oder Sch\xFClerdaten"), /* @__PURE__ */ react_global_default.createElement("li", null, "Kein Server und keine Datenbank f\xFCr deine Klassendaten"), /* @__PURE__ */ react_global_default.createElement("li", null, "Keine Analyse-Skripte in der Notentabelle"), /* @__PURE__ */ react_global_default.createElement("li", null, "Keine Registrierung oder Login erforderlich")), /* @__PURE__ */ react_global_default.createElement("h3", { className: "help-privacy-title" }, "Wo deine Daten gespeichert werden:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "LocalStorage deines Browsers:"), " unverschl\xFCsselt auf diesem Ger\xE4t. Sperre deinen Bildschirm"), /* @__PURE__ */ react_global_default.createElement("li", null, "Wer dein Ger\xE4t und Browserprofil nutzen kann, kann die Daten lesen"), /* @__PURE__ */ react_global_default.createElement("li", null, "Daten bleiben auch bei geschlossenem Browser erhalten"), /* @__PURE__ */ react_global_default.createElement("li", null, "Bei Export: Dateien werden lokal auf deinem Computer gespeichert"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--orange" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Hinweis zur Website-Statistik:"), " Die Info-Seiten von notenschluss.de z\xE4hlen Seitenaufrufe anonym. Diese App-Seite l\xE4dt kein Analyse-Skript.")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Schnellstart"), /* @__PURE__ */ react_global_default.createElement("ol", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Klasseninformationen"), " oben eingeben (Name, Fach, Schuljahr)"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Kategorien anpassen"), ' im Tab "Einstellungen" \u2192 Tests/Arbeiten hinzuf\xFCgen'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Sch\xFCler hinzuf\xFCgen"), " \xFCber das Eingabefeld"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Noten eintragen"), " in der Tabelle"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Backup speichern"), " \xFCber das Men\xFC \u201EBackup\u201C"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Exportieren"), " als Excel-Datei f\xFCr Dokumentation"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Noten eintragen"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Zahlen:"), " z. B. 1 oder 2,5 (Notensystem unter \u201EEinstellungen\u201C)"), customShortcuts.length > 0 && /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "K\xFCrzel:"), " ", customShortcuts.map((s) => `"${s.shortcut}" f\xFCr ${s.description || s.label || s.shortcut}`).join(", "), " (wird nicht in Durchschnitt eingerechnet)"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Leer lassen:"), " Noch keine Leistung erbracht"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Pfeiltasten:"), " Werte mit \u2191 \u2193 anpassen")), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--blue" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Tipp:"), " Mit Tab-Taste zwischen Feldern wechseln f\xFCr schnellere Eingabe")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Kategorien & Tests einrichten"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-paragraph" }, "Im Tab ", /* @__PURE__ */ react_global_default.createElement("strong", null, '"Einstellungen"'), " kannst du:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Kategorien erstellen:"), ' z.B. "Schriftlich", "M\xFCndlich", "Praktisch"'), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Gewichtung festlegen:"), " Wie viel Prozent jede Kategorie z\xE4hlt"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Tests hinzuf\xFCgen:"), " Innerhalb jeder Kategorie beliebig viele Tests/Arbeiten"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Umbenennen:"), ' Tests sinnvoll benennen (z.B. "Klassenarbeit 1", "Vokabeltest")')), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--orange" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Wichtig:"), " Gesamtgewichtung sollte 100% ergeben")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Farbliche Markierung"), /* @__PURE__ */ react_global_default.createElement("p", { className: "settings-paragraph" }, "Der Gesamtdurchschnitt kann automatisch eingef\xE4rbt werden:"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, "In ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Einstellungen"), ' \u2192 "Farbliche Markierung" aktivieren'), /* @__PURE__ */ react_global_default.createElement("li", null, "Notenbereiche definieren (z. B. bis 1,5 = Gr\xFCn)"), /* @__PURE__ */ react_global_default.createElement("li", null, "Farben individuell anpassen"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h2", null, "Berechnung verstehen"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "So wird der Durchschnitt berechnet:"), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-formula" }, "1. ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Pro Kategorie:"), /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Durchschnitt aller Tests in dieser Kategorie", /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Beispiel: (Test 1: 2,0 + Test 2: 3,0) / 2 = 2,5", /* @__PURE__ */ react_global_default.createElement("br", null), /* @__PURE__ */ react_global_default.createElement("br", null), "2. ", /* @__PURE__ */ react_global_default.createElement("strong", null, "Gesamtdurchschnitt:"), /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Gewichteter Durchschnitt aller Kategorien", /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0Beispiel: (Schriftlich: 2,5 \xD7 60 %) + (M\xFCndlich: 1,5 \xD7 40 %)", /* @__PURE__ */ react_global_default.createElement("br", null), "\xA0\xA0\xA0= 1,5 + 0,6 = 2,1"), customShortcuts.length > 0 && /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--green" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "K\xFCrzel (", customShortcuts.map((s) => `"${s.shortcut}"`).join(", "), ")"), " werden automatisch ignoriert und flie\xDFen nicht in die Berechnung ein")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "Daten & Sicherheit"), /* @__PURE__ */ react_global_default.createElement("ul", { className: "settings-list" }, /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Lokale Speicherung:"), " Alle Daten bleiben in deinem Browser"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Keine Cloud f\xFCr Klassendaten:"), " Noten, Namen und Bemerkungen werden nicht ins Internet hochgeladen"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Automatisches Speichern:"), " Jede \xC4nderung wird sofort gespeichert"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Browser-abh\xE4ngig:"), " Daten nur in diesem Browser verf\xFCgbar"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "Excel-Export:"), " F\xFCr Ausdruck und Dokumentation"), /* @__PURE__ */ react_global_default.createElement("li", null, /* @__PURE__ */ react_global_default.createElement("strong", null, "JSON-Backup:"), " Zum Sichern und Wiederherstellen aller Daten")), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--blue" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Tipp:"), " Regelm\xE4\xDFig JSON-Backup erstellen! Damit kannst du:", /* @__PURE__ */ react_global_default.createElement("ul", null, /* @__PURE__ */ react_global_default.createElement("li", null, "Daten auf einem anderen Computer \xF6ffnen"), /* @__PURE__ */ react_global_default.createElement("li", null, "Eine Klasse auf ein anderes Ger\xE4t mitnehmen"), /* @__PURE__ */ react_global_default.createElement("li", null, "Versehentliches L\xF6schen r\xFCckg\xE4ngig machen"))), /* @__PURE__ */ react_global_default.createElement("div", { className: "info-note info-note--red" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Achtung:"), " Browser-Daten l\xF6schen = Notendaten weg! Immer Backup haben!")), /* @__PURE__ */ react_global_default.createElement("div", { className: "settings-card" }, /* @__PURE__ */ react_global_default.createElement("h3", null, "H\xE4ufige Fragen"), /* @__PURE__ */ react_global_default.createElement("div", { className: "help-faq" }, /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Kann ich mehrere Klassen verwalten?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Ja. Lege oben mit \u201ENeue Klasse\u201C eine weitere an und wechsle \xFCber die Auswahl \u201EKlasse\u201C."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Was ist der Unterschied zwischen Excel und JSON Export?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, /* @__PURE__ */ react_global_default.createElement("strong", null, "Excel:"), " Tabelle zum Drucken und Weiterverarbeiten.", /* @__PURE__ */ react_global_default.createElement("br", null), /* @__PURE__ */ react_global_default.createElement("strong", null, "JSON:"), " Backup der Klasse mit ihren Einstellungen, kann wieder geladen werden."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Kann ich die Daten auf einem anderen Computer nutzen?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Ja. Speichere ein Backup mit Passwort, \xFCbertrage die Datei und lade sie dort. Beachte, welche \xDCbertragungswege deine Schule erlaubt."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Was passiert, wenn ich eine Kategorie l\xF6sche?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "Alle Noten in dieser Kategorie gehen verloren. Speichere vorher ein Backup."), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-question" }, "Wie viele Tests kann ich pro Kategorie haben?"), /* @__PURE__ */ react_global_default.createElement("p", { className: "help-faq-answer" }, "So viele du brauchst. Die Tabelle scrollt seitlich."))))
    )), /* @__PURE__ */ react_global_default.createElement("footer", { className: "app-footer" }, /* @__PURE__ */ react_global_default.createElement("div", { className: "app-footer-title" }, "Noten bleiben in diesem Browser"), /* @__PURE__ */ react_global_default.createElement("div", { className: "app-footer-links" }, /* @__PURE__ */ react_global_default.createElement("a", { href: "datenschutz.html" }, "Datenschutz"), /* @__PURE__ */ react_global_default.createElement("span", null, "|"), /* @__PURE__ */ react_global_default.createElement("a", { href: "impressum.html" }, "Impressum"), /* @__PURE__ */ react_global_default.createElement("span", null, "|"), /* @__PURE__ */ react_global_default.createElement("a", { href: "support.html" }, "Fehler melden"), /* @__PURE__ */ react_global_default.createElement("span", null, "|"), /* @__PURE__ */ react_global_default.createElement("a", { href: "https://github.com/phismith91/notenschluss", target: "_blank", rel: "noopener noreferrer" }, "GitHub")), /* @__PURE__ */ react_global_default.createElement("div", null, /* @__PURE__ */ react_global_default.createElement("a", { href: "https://buymeacoffee.com/philsmith91", target: "_blank", rel: "noopener noreferrer", className: "app-footer-support" }, "Projekt unterst\xFCtzen"))), appDialog.open && /* @__PURE__ */ react_global_default.createElement(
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
      width: "min(400px, 94vw)",
      maxWidth: "500px",
      boxShadow: "0 4px 20px rgba(0,0,0,0.3)"
    } }, /* @__PURE__ */ react_global_default.createElement("h3", { style: { marginTop: 0, marginBottom: "20px" } }, passwordModal.mode === "export" ? "Backup verschl\xFCsseln" : "Backup entschl\xFCsseln"), /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "15px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "5px", fontWeight: "600" } }, "Passwort ", passwordModal.mode === "export" ? "(mind. 8 Zeichen)" : "", ":"), /* @__PURE__ */ react_global_default.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ react_global_default.createElement(
      "input",
      {
        type: passwordModal.showPassword ? "text" : "password",
        value: passwordModal.password,
        onChange: (e) => setPasswordModal({ ...passwordModal, password: e.target.value }),
        style: {
          width: "100%",
          padding: "10px",
          paddingRight: "70px",
          fontSize: "14px",
          border: darkMode ? "1px solid #34495e" : "1px solid #ddd",
          borderRadius: "4px",
          background: darkMode ? "#34495e" : "white",
          color: darkMode ? "#ecf0f1" : "#2c3e50",
          boxSizing: "border-box"
        },
        autoFocus: true,
        onKeyDown: (e) => {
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
          fontSize: "12px",
          padding: "5px"
        },
        title: passwordModal.showPassword ? "Passwort verbergen" : "Passwort anzeigen"
      },
      passwordModal.showPassword ? "Aus" : "Zeigen"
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
        onKeyDown: (e) => {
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
        onClick: passwordModal.mode === "export" ? performEncryptedExport : performEncryptedImport
      },
      passwordModal.mode === "export" ? "Verschl\xFCsseln & Speichern" : "Entschl\xFCsseln & Laden"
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
      width: "min(360px, 94vw)",
      maxWidth: "520px",
      boxShadow: "0 6px 30px rgba(0,0,0,0.4)"
    }, role: "dialog", "aria-modal": "true", "aria-label": "Test hinzuf\xFCgen" }, /* @__PURE__ */ react_global_default.createElement("h3", { style: { marginTop: 0, marginBottom: "10px" } }, "Test/Arbeit hinzuf\xFCgen"), /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "10px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "6px", fontWeight: 600 } }, "Kategorie"), /* @__PURE__ */ react_global_default.createElement("select", { value: modalAssignmentCategoryId || "", onChange: (e) => setModalAssignmentCategoryId(parseInt(e.target.value, 10)), style: { width: "100%", padding: "8px", borderRadius: "4px", border: darkMode ? "1px solid #444" : "1px solid #ddd", background: darkMode ? "#2a2a2a" : "white", color: darkMode ? "#fff" : "#2c3e50" } }, /* @__PURE__ */ react_global_default.createElement("option", { value: "", disabled: true }, "-- Kategorie w\xE4hlen --"), data.categories.map((c) => /* @__PURE__ */ react_global_default.createElement("option", { key: c.id, value: c.id }, c.name, " (", c.weight, "%)")))), /* @__PURE__ */ react_global_default.createElement("div", { style: { marginBottom: "15px" } }, /* @__PURE__ */ react_global_default.createElement("label", { style: { display: "block", marginBottom: "6px", fontWeight: 600 } }, "Name des Tests/der Arbeit"), /* @__PURE__ */ react_global_default.createElement("input", { value: modalAssignmentName, onChange: (e) => setModalAssignmentName(e.target.value), placeholder: "z.B. Klausur 2", onKeyDown: (e) => {
      if (e.key === "Enter")
        confirmAddAssignmentModal();
    }, style: { width: "100%", padding: "8px", borderRadius: "4px", border: darkMode ? "1px solid #444" : "1px solid #ddd", background: darkMode ? "#2a2a2a" : "white", color: darkMode ? "#fff" : "#2c3e50" }, autoFocus: true })), /* @__PURE__ */ react_global_default.createElement("div", { style: { display: "flex", justifyContent: "flex-end", gap: "10px" } }, /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-secondary", onClick: closeAddAssignmentModal }, "Abbrechen"), /* @__PURE__ */ react_global_default.createElement("button", { className: "btn btn-primary", onClick: confirmAddAssignmentModal }, "Hinzuf\xFCgen")))));
  }
  function App() {
    const [store, setStore] = useState(() => loadStore(localStorage, emptyClass));
    useEffect(() => saveStore(localStorage, store), [store]);
    const id = store.activeId;
    return /* @__PURE__ */ react_global_default.createElement(
      NotenManager,
      {
        key: id,
        classId: id,
        classes: store.classes,
        initialData: store.classes[id],
        onSave: (data) => setStore((s) => s.classes[id] === data ? s : { ...s, classes: { ...s.classes, [id]: data } }),
        onSwitchClass: (next) => setStore((s) => ({ ...s, activeId: next })),
        onAddClass: (data) => setStore((s) => addClass(s, data)),
        onRemoveClass: (gone) => setStore((s) => removeClass(s, gone, emptyClass))
      }
    );
  }
  if (typeof window !== "undefined" && document.getElementById("root")) {
    const root = react_dom_client_global_default.createRoot(document.getElementById("root"));
    root.render(react_global_default.createElement(App));
  }
  var app_default = App;
})();
//# sourceMappingURL=app.js.map
