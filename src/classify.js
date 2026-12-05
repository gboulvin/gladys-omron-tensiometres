// Blood pressure categories of the 2018 ESC/ESH guidelines (office values, mmHg).
// The category is the highest of the systolic and the diastolic one.

const LEVELS = ['optimal', 'normal', 'high_normal', 'grade1', 'grade2', 'grade3'];

// Upper bounds (exclusive) of the first five levels; above is grade 3.
const SYSTOLIC_BOUNDS = [120, 130, 140, 160, 180];
const DIASTOLIC_BOUNDS = [80, 85, 90, 100, 110];

function levelOf(value, bounds) {
  const index = bounds.findIndex((bound) => value < bound);
  return index === -1 ? bounds.length : index;
}

/** @returns {string} one of `optimal`, `normal`, `high_normal`, `grade1`, `grade2`, `grade3` */
export function classify(systolic, diastolic) {
  return LEVELS[Math.max(levelOf(systolic, SYSTOLIC_BOUNDS), levelOf(diastolic, DIASTOLIC_BOUNDS))];
}

/** Hypertension: 140/90 mmHg or above. */
export function isHigh(systolic, diastolic) {
  return systolic >= 140 || diastolic >= 90;
}

export const LEVEL_LABELS = {
  optimal: { en: 'Optimal', fr: 'Optimale', de: 'Optimal', es: 'Óptima' },
  normal: { en: 'Normal', fr: 'Normale', de: 'Normal', es: 'Normal' },
  high_normal: {
    en: 'High-normal',
    fr: 'Normale haute',
    de: 'Hochnormal',
    es: 'Normal alta',
  },
  grade1: {
    en: 'Grade 1 hypertension',
    fr: 'Hypertension de grade 1',
    de: 'Hypertonie Grad 1',
    es: 'Hipertensión de grado 1',
  },
  grade2: {
    en: 'Grade 2 hypertension',
    fr: 'Hypertension de grade 2',
    de: 'Hypertonie Grad 2',
    es: 'Hipertensión de grado 2',
  },
  grade3: {
    en: 'Grade 3 hypertension',
    fr: 'Hypertension de grade 3',
    de: 'Hypertonie Grad 3',
    es: 'Hipertensión de grado 3',
  },
};
