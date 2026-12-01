// seasons.js — the four-season calendar and the palette each season paints.
// A year is 32 days: 8 days of Spring, Summer, Autumn and Winter in turn.
// The calendar strip on screen shows every day so the player can plan
// plantings around the season each crop loves.

export const DAYS_PER_SEASON = 8;
export const TOTAL_DAYS = 32;

export const SEASONS = [
  {
    name: 'Spring',
    sky: '#a9d6ea',
    grass: '#7ec850',
    grassDark: '#5da83c',
    soil: '#8a5a32',
    soilWet: '#5f3c1e',
    accent: '#ff9ecf',
    leaf: '#58b368',
  },
  {
    name: 'Summer',
    sky: '#8fd0ff',
    grass: '#5fb53a',
    grassDark: '#47942c',
    soil: '#7a4a28',
    soilWet: '#54301a',
    accent: '#ffd23e',
    leaf: '#3f9e3f',
  },
  {
    name: 'Autumn',
    sky: '#eec98f',
    grass: '#c98f3d',
    grassDark: '#a8732c',
    soil: '#6e4426',
    soilWet: '#4c2c15',
    accent: '#ff7a2f',
    leaf: '#d97b2b',
  },
  {
    name: 'Winter',
    sky: '#dfe8f2',
    grass: '#b9c4a8',
    grassDark: '#98a486',
    soil: '#5d4630',
    soilWet: '#41301f',
    accent: '#9fd8ff',
    leaf: '#7ba05b',
  },
];

/** Season index (0-3) for a 1-based day number. */
export function seasonIndexOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** The season object for a 1-based day number. */
export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

/** Day number inside its season (1-8). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Short label for the calendar strip, e.g. "Summer · Day 4/8". */
export function seasonLabel(day) {
  const s = seasonOfDay(day);
  return `${s.name} · Day ${dayInSeason(day)}/${DAYS_PER_SEASON}`;
}

/** True on the last day of the whole year (Winter day 8). */
export function isLastDay(day) {
  return day >= TOTAL_DAYS;
}
