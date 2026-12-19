import { CHORDS, INSTRUMENTS, LONG_NECK, SCALES, SHORT_NECK, pitchRange } from './theory.js';

export const STORAGE_KEY = 'guitar-theory';

// Highlight colours, all light enough for dark text.
export const PALETTE = {
  red: '#e2483d', orange: '#f08a3c', gold: '#e8b64c', green: '#8fca5a',
  teal: '#5cc9b0', blue: '#7fb2f0', purple: '#b9a0f0', pink: '#f59ac1',
};

// Saved data may be old or hand-edited, so every field is checked.
export function sanitize(data) {
  const s = data?.settings ?? {};
  const t = data?.stats ?? {};
  const pick = (value, allowed) => (allowed.includes(value) ? value : allowed[0]);
  const int = (value, max, fallback) =>
    Number.isInteger(value) && value >= 0 && value <= max ? value : fallback;
  const instrument = pick(s.instrument, Object.keys(INSTRUMENTS));
  const standard = INSTRUMENTS[instrument].tunings.Standard;
  const tuned = Array.isArray(s.tuning) && s.tuning.length === standard.length && s.tuning.every((pitch, i) => {
    const [low, high] = pitchRange(instrument, i);
    return Number.isInteger(pitch) && pitch >= low && pitch <= high;
  });
  const all = [...standard.keys()];
  const extended = s.extended !== false; // 24 frets unless 12 was chosen
  const max = extended ? LONG_NECK : SHORT_NECK;
  // Which strings and frets are shown; each page with a fretboard has its own.
  const view = (saved, savedTo) => {
    const strings = Array.isArray(saved.strings) ? all.filter((n) => saved.strings.includes(n)) : [];
    const from = int(saved.from, max, 0);
    const to = int(savedTo, max, max);
    return { strings: strings.length ? strings : all, from: Math.min(from, to), to: Math.max(from, to) };
  };
  const scales = s.scales ?? {};
  const chords = s.chords ?? {};
  // Semitones above the root, each with a colour. Only the root is coloured to begin with.
  const colors = (saved) => Object.fromEntries(Object.entries(saved ?? { 0: 'red' })
    .filter(([interval, color]) => /^(\d|1[01])$/.test(interval) && Object.hasOwn(PALETTE, color)));
  return {
    settings: {
      mode: pick(s.mode, ['find', 'name']),
      instrument,
      tuning: [...(tuned ? s.tuning : standard)],
      accidentals: pick(s.accidentals, ['both', 'sharps', 'flats']),
      leftHanded: s.leftHanded === true,
      extended,
      wood: pick(s.wood, ['rosewood', 'ebony', 'maple']),
      markers: pick(s.markers, ['dots', 'trapezoid']),
      volume: int(s.volume, 100, 80),
      ...view(s, s.wood ? s.to : max),
      scales: {
        root: int(scales.root, 11, 0),
        scale: pick(scales.scale, Object.keys(SCALES)),
        labels: pick(scales.labels, ['notes', 'degrees']),
        colors: colors(scales.colors),
        ...view(scales, scales.to),
      },
      chords: {
        root: int(chords.root, 11, 0),
        type: pick(chords.type, CHORDS.map(([type]) => type)),
        labels: pick(chords.labels, ['notes', 'degrees']),
        colors: colors(chords.colors),
        ...view(chords, chords.to),
      },
    },
    stats: {
      score: int(t.score, Number.MAX_SAFE_INTEGER, 0),
      streak: int(t.streak, Number.MAX_SAFE_INTEGER, 0),
      best: int(t.best, Number.MAX_SAFE_INTEGER, 0),
    },
  };
}

// Storage can be blocked (private mode, site settings); the game still works without it.
export function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return sanitize();
  }
}

export function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}
