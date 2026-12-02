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

const isObject = v => Boolean(v) && typeof v === 'object';
const objects = list => Array.isArray(list) && list.every(isObject);

export function isBackup(data) {
  return Boolean(data && isObject(data.classInfo)
    && objects(data.categories) && data.categories.every(c => objects(c.assignments))
    && objects(data.students) && data.students.every(s => typeof s.name === 'string' && objects(s.grades))
    && (data.colorGrading === undefined || (isObject(data.colorGrading)
      && objects(data.colorGrading.ranges) && data.colorGrading.ranges.every(r => typeof r.color === 'string')))
    && (data.customShortcuts === undefined || objects(data.customShortcuts)));
}

// Black or white, whichever contrasts better with a #rrggbb background (WCAG luminance).
export function textOn(hex) {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (light + 0.05) / 0.05 > 1.05 / (light + 0.05) ? '#000000' : '#ffffff';
}
