// Lightweight helpers for grade parsing and aggregation
export function parseGradeInput(value, customShortcuts = []) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (raw === '') return null;

  // Shortcuts (e.g., 'k') — return the shortcut string lowercased
  const shortcut = customShortcuts.find(s => s.shortcut && s.shortcut.toLowerCase() === raw.toLowerCase());
  if (shortcut) return shortcut.shortcut.toLowerCase();

  const normalized = raw.replace(',', '.');

  // Keep in-progress input as typed: "2," and "2,0" (on the way to "2,05")
  if (normalized === '.' || /[.,]$/.test(raw) || /[.,]\d*0$/.test(raw)) return raw;

  const num = parseFloat(normalized);
  if (!isNaN(num)) return num;

  // Otherwise return raw string so UI can show/correct it
  return raw;
}

export function computeCategoryAverage(grades) {
  if (!Array.isArray(grades)) return null;

  const nums = grades
    .map(g => (g && typeof g === 'object' && 'grade' in g ? g.grade : g))
    .map(v => (typeof v === 'number' ? v : parseFloat(String(v || '').replace(',', '.'))))
    .filter(v => !Number.isNaN(v));

  if (nums.length === 0) return null;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

export function formatGrade(value, digits = 2) {
  return value === null || value === undefined ? '-' : value.toFixed(digits).replace('.', ',');
}

export function isBackup(data) {
  return Boolean(data && typeof data.classInfo === 'object' && data.classInfo
    && Array.isArray(data.categories) && data.categories.every(c => c && Array.isArray(c.assignments))
    && Array.isArray(data.students) && data.students.every(s => s && typeof s.name === 'string' && Array.isArray(s.grades)));
}
