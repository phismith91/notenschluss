import { describe, it, expect } from 'vitest';
import { parseGradeInput, computeCategoryAverage } from '../src/utils';

describe('parseGradeInput', () => {
  it('parses comma decimals to number', () => {
    expect(parseGradeInput('2,5')).toBe(2.5);
  });

  it('parses dot decimals to number', () => {
    expect(parseGradeInput('3.25')).toBe(3.25);
  });

  it('keeps in-progress decimal input (2.) as raw string', () => {
    expect(parseGradeInput('2.')).toBe('2.');
    expect(parseGradeInput('2,')).toBe('2,');
  });

  it('parses leading dot ( .5 ) as number', () => {
    expect(parseGradeInput('.5')).toBe(0.5);
  });

  it('recognizes shortcuts', () => {
    expect(parseGradeInput('k', [{ shortcut: 'k' }])).toBe('k');
    expect(parseGradeInput('K', [{ shortcut: 'k' }])).toBe('k');
  });

  it('returns raw string for invalid input', () => {
    expect(parseGradeInput('abc')).toBe('abc');
  });
});

describe('computeCategoryAverage', () => {
  it('computes average with number and string grades', () => {
    const grades = [{ grade: 2 }, { grade: '2,5' }, { grade: 'x' }];
    const avg = computeCategoryAverage(grades);
    expect(avg).toBeCloseTo((2 + 2.5) / 2, 6);
  });

  it('returns null when no numeric grades', () => {
    const grades = [{ grade: 'k' }, { grade: 'x' }, { grade: null }];
    expect(computeCategoryAverage(grades)).toBeNull();
  });

  it('accepts raw array of values', () => {
    expect(computeCategoryAverage([2, '2,0', 'bad'])).toBeCloseTo(2, 6);
  });
});
