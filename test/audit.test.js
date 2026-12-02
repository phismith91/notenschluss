// @vitest-environment node
// Requirements: docs/AUDIT_2026-12.md
import { describe, it, expect } from 'vitest';
import CryptoJS from 'crypto-js';
import { encryptBackup, decryptBackup } from '../src/crypto';
import { parseGradeInput, computeCategoryAverage, formatGrade, isBackup, textOn } from '../src/utils';
import { SCALES, getScale, distribution, targetGrade } from '../src/scales';
import { loadStore, addClass, removeClass, STORE_KEY } from '../src/classes';

const memory = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const backup = { classInfo: { name: '10a' }, categories: [], students: [{ name: 'Zoë' }] };

describe('R3 backup encryption', () => {
  it('round-trips with PBKDF2 + AES-GCM', async () => {
    const text = await encryptBackup(backup, 'richtig-lang');
    expect(JSON.parse(text).format).toBe('notenschluss-v2');
    expect(text).not.toContain('Zoë');
    expect(await decryptBackup(text, 'richtig-lang')).toEqual(backup);
  });
  it('rejects wrong password and tampered data', async () => {
    const text = await encryptBackup(backup, 'richtig-lang');
    await expect(decryptBackup(text, 'falsch-lang')).rejects.toThrow();
    const box = JSON.parse(text);
    box.data = (box.data[0] === 'A' ? 'B' : 'A') + box.data.slice(1);
    await expect(decryptBackup(JSON.stringify(box), 'richtig-lang')).rejects.toThrow();
  });
  it('still reads old CryptoJS backups', async () => {
    const old = CryptoJS.AES.encrypt(JSON.stringify(backup), 'alt123').toString();
    expect(await decryptBackup(old, 'alt123', CryptoJS)).toEqual(backup);
  });
});

describe('R4 grades', () => {
  it('lets 2,05 be typed', () => expect(parseGradeInput('2,0')).toBe('2,0'));
  it('averages in-progress strings as numbers', () => expect(computeCategoryAverage(['2,0', 3])).toBe(2.5));
  it('formats with decimal comma', () => {
    expect(formatGrade(1.6)).toBe('1,60');
    expect(formatGrade(null)).toBe('-');
  });
  it('validates backup shape', () => {
    expect(isBackup(backup)).toBe(false); // student without grades
    expect(isBackup({ classInfo: {}, categories: [], students: [{ name: 'a', grades: [] }] })).toBe(true);
    expect(isBackup(null)).toBe(false);
  });
  it('rejects damaged backups that would crash the app', () => {
    const ok = { classInfo: {}, categories: [], students: [{ name: 'a', grades: [] }] };
    expect(isBackup({ ...ok, students: [{ name: 'a', grades: [null] }] })).toBe(false);
    expect(isBackup({ ...ok, categories: [{ assignments: [null] }] })).toBe(false);
    expect(isBackup({ ...ok, colorGrading: { enabled: true } })).toBe(false);
    expect(isBackup({ ...ok, colorGrading: { enabled: true, ranges: [null] } })).toBe(false);
    expect(isBackup({ ...ok, colorGrading: { enabled: true, ranges: [{ max: 2, color: '#23672b', label: 'Gut' }] } })).toBe(true);
  });
});

describe('R5 grading scales', () => {
  it('defaults old data to German 1-6', () => expect(getScale({})).toBe(SCALES.de6));
  it('knows pass and fail per scale', () => {
    expect(SCALES.de6.failing(4.0)).toBe(false);
    expect(SCALES.de6.failing(4.5)).toBe(true);
    expect(SCALES.punkte.failing(4)).toBe(true);
    expect(SCALES.punkte.excellent(13)).toBe(true);
    expect(SCALES.ch6.failing(3.5)).toBe(true);
    expect(SCALES.ch6.excellent(5.8)).toBe(true);
  });
  it('colours every failing points average red', () => {
    const colour = v => SCALES.punkte.ranges.find(r => v <= r.max).label;
    expect(colour(4.99)).toBe('Nicht ausreichend');
    expect(colour(5)).toBe('Ausreichend');
  });
  it('picks best and worst by direction', () => {
    expect(SCALES.de6.best([3, 1])).toBe(1);
    expect(SCALES.punkte.best([3, 11])).toBe(11);
  });
  it('builds the distribution', () => {
    expect(distribution([4.0, 4.5], SCALES.de6)).toEqual([['1', 0], ['2', 0], ['3', 0], ['4', 1], ['5', 1], ['6', 0]]);
    expect(distribution([15, 0], SCALES.punkte)[0]).toEqual(['15–13', 1]);
  });
});

describe('R6 several classes', () => {
  const fresh = () => ({ classInfo: { name: '' }, categories: [], students: [] });
  it('migrates the single-class data without deleting it', () => {
    const s = memory({ notenmanager_data: JSON.stringify(backup) });
    const store = loadStore(s, fresh);
    expect(store.classes[store.activeId]).toEqual(backup);
    expect(s.getItem(STORE_KEY)).toContain('10a');
    expect(s.getItem('notenmanager_data')).toContain('10a');
  });
  it('adds and removes classes, never leaving zero', () => {
    let store = loadStore(memory(), fresh);
    const first = store.activeId;
    store = addClass(store, backup);
    expect(store.activeId).not.toBe(first);
    store = removeClass(store, store.activeId, fresh);
    expect(store.activeId).toBe(first);
    store = removeClass(store, first, fresh);
    expect(Object.keys(store.classes)).toHaveLength(1);
    // a new id, otherwise the app keeps showing (and re-saves) the deleted class
    expect(store.activeId).not.toBe(first);
  });
});

describe('R5 target grade', () => {
  it('reports an unreachable target instead of "already reached"', () => {
    expect(targetGrade([4, 4], 2, SCALES.de6)).toEqual({ required: -2, status: 'unreachable' });
    expect(targetGrade([2], 2.5, SCALES.de6)).toEqual({ required: 3, status: 'possible' });
    expect(targetGrade([14], 5, SCALES.punkte).status).toBe('any');
    expect(targetGrade([3, 3], 12, SCALES.punkte).status).toBe('unreachable');
  });
});

describe('R9 readable text on custom grade colours', () => {
  it('picks dark text on light colours and light text on dark ones', () => {
    expect(textOn('#ffc107')).toBe('#000000');
    expect(textOn('#4caf50')).toBe('#000000');
    expect(textOn('#23672b')).toBe('#ffffff');
    expect(textOn('#b3261e')).toBe('#ffffff');
  });
});
