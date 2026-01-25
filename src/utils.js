// Lightweight helpers for grade parsing and aggregation
export function parseGradeInput(value, customShortcuts = []) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (raw === '') return null;

  // Shortcuts (e.g., 'k') — return the shortcut string lowercased
  const shortcut = customShortcuts.find(s => s.shortcut && s.shortcut.toLowerCase() === raw.toLowerCase());
  if (shortcut) return shortcut.shortcut.toLowerCase();

  const normalized = raw.replace(',', '.');

  // If user is typing a decimal separator (in-progress), keep the raw string
  if (normalized === '.' || raw.endsWith('.') || raw.endsWith(',')) return raw;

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
