// Grading scales. Colour ranges are ascending by `max`; the first match wins.
const range = (max, color, label) => ({ max, color, label });
const RED = '#b3261e', ORANGE = '#a34f00', OCHRE = '#7a6000', LEAF = '#46721f', GREEN = '#23672b';
const inRange = (v, lo, hi) => v >= lo && v < hi;

const scale = (s) => ({
  ...s,
  best: (list) => (s.higherIsBetter ? Math.max : Math.min)(...list),
  worst: (list) => (s.higherIsBetter ? Math.min : Math.max)(...list)
});

export const SCALES = {
  de6: scale({
    label: 'Noten 1–6 (1 ist am besten)', min: 1, max: 6, higherIsBetter: false, defaultTarget: '2,0',
    failing: v => v >= 4.5, excellent: v => v <= 2,
    failingLabel: 'Gefährdet (ab 4,5)', excellentLabel: 'Sehr gut (bis 2,0)',
    buckets: [['1', 0, 1.5], ['2', 1.5, 2.5], ['3', 2.5, 3.5], ['4', 3.5, 4.5], ['5', 4.5, 5.5], ['6', 5.5, Infinity]],
    ranges: [range(1.5, GREEN, 'Sehr gut'), range(2.5, LEAF, 'Gut'), range(3.5, OCHRE, 'Befriedigend'), range(4.5, ORANGE, 'Ausreichend'), range(6, RED, 'Mangelhaft')]
  }),
  punkte: scale({
    label: 'Notenpunkte 0–15 (Oberstufe)', min: 0, max: 15, higherIsBetter: true, defaultTarget: '11',
    failing: v => v < 5, excellent: v => v >= 13,
    failingLabel: 'Gefährdet (unter 5)', excellentLabel: 'Sehr gut (ab 13)',
    buckets: [['15–13', 12.5, Infinity], ['12–10', 9.5, 12.5], ['9–7', 6.5, 9.5], ['6–4', 3.5, 6.5], ['3–1', 0.5, 3.5], ['0', -Infinity, 0.5]],
    ranges: [range(4.99, RED, 'Nicht ausreichend'), range(6.99, ORANGE, 'Ausreichend'), range(9.99, OCHRE, 'Befriedigend'), range(12.99, LEAF, 'Gut'), range(15, GREEN, 'Sehr gut')]
  }),
  ch6: scale({
    label: 'Schweiz 1–6 (6 ist am besten)', min: 1, max: 6, higherIsBetter: true, defaultTarget: '5,0',
    failing: v => v < 4, excellent: v => v >= 5.5,
    failingLabel: 'Ungenügend (unter 4)', excellentLabel: 'Sehr gut (ab 5,5)',
    buckets: [['6', 5.5, Infinity], ['5', 4.5, 5.5], ['4', 3.5, 4.5], ['3', 2.5, 3.5], ['2', 1.5, 2.5], ['1', -Infinity, 1.5]],
    ranges: [range(3.99, RED, 'Ungenügend'), range(4.49, ORANGE, 'Genügend'), range(4.99, OCHRE, 'Befriedigend'), range(5.49, LEAF, 'Gut'), range(6, GREEN, 'Sehr gut')]
  })
};

export const getScale = (data) => SCALES[data.scale] || SCALES.de6;

export const distribution = (averages, s) =>
  s.buckets.map(([label, lo, hi]) => [label, averages.filter(v => inRange(v, lo, hi)).length]);

// Grade needed in the next test so that the category average reaches `target`.
export function targetGrade(grades, target, s) {
  const required = target * (grades.length + 1) - grades.reduce((sum, g) => sum + g, 0);
  if (required >= s.min && required <= s.max) return { required, status: 'possible' };
  const tooGood = s.higherIsBetter ? required > s.max : required < s.min;
  return { required, status: tooGood ? 'unreachable' : 'any' };
}
