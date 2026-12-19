import { INSTRUMENTS, LONG_NECK, SHORT_NECK, pitchRange } from './theory.js';

const KEY = 'guitar-theory';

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
  const strings = Array.isArray(s.strings) ? all.filter((n) => s.strings.includes(n)) : [];
  const extended = s.extended !== false; // 24 frets unless 12 was chosen
  const max = extended ? LONG_NECK : SHORT_NECK;
  const from = int(s.from, max, 0);
  const to = s.wood ? int(s.to, max, max) : max;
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
      strings: strings.length ? strings : all,
      from: Math.min(from, to),
      to: Math.max(from, to),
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
    return sanitize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return sanitize();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}
