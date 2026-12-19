// Notes are pitch classes 0-11 (C = 0); sharp/flat is only how they are written.
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// Open strings are MIDI numbers (middle C = 60), lowest string first.
const down = (tuning) => tuning.map((pitch) => pitch - 1);
const drop = ([lowest, ...rest]) => [lowest - 2, ...rest];
const tunings = (standard, dropName) => ({ Standard: standard, 'Half step down': down(standard), [dropName]: drop(standard) });
const SIX = [40, 45, 50, 55, 59, 64];

export const INSTRUMENTS = {
  guitar6: {
    family: 'guitar',
    tunings: {
      ...tunings(SIX, 'Drop D'),
      'Drop C': [36, 43, 48, 53, 57, 62],
      DADGAD: [38, 45, 50, 55, 57, 62],
      'Open G': [38, 43, 50, 55, 59, 62],
      'Open D': [38, 45, 50, 54, 57, 62],
    },
  },
  guitar7: { family: 'guitar', tunings: tunings([35, ...SIX], 'Drop A') },
  guitar8: { family: 'guitar', tunings: tunings([30, 35, ...SIX], 'Drop E') },
  bass4: { family: 'bass', tunings: tunings([28, 33, 38, 43], 'Drop D') },
  bass5: { family: 'bass', tunings: tunings([23, 28, 33, 38, 43], 'Drop A') },
};
export const SHORT_NECK = 12;
export const LONG_NECK = 24;
const TUNE_DOWN = 7;
const TUNE_UP = 5;
const LOWEST_PITCH = 21; // A0, the lowest recording

// The lowest and highest pitch one string may be tuned to by hand.
export function pitchRange(instrument, string) {
  const standard = INSTRUMENTS[instrument].tunings.Standard[string];
  return [Math.max(LOWEST_PITCH, standard - TUNE_DOWN), standard + TUNE_UP];
}

export function tuningName(instrument, tuning) {
  const match = Object.entries(INSTRUMENTS[instrument].tunings).find(([, t]) => `${t}` === `${tuning}`);
  return match ? match[0] : 'Custom';
}

export const noteAt = (openNote, fret) => (openNote + fret) % 12;

export function noteName(pc, accidentals = 'both') {
  if (accidentals === 'sharps') return SHARPS[pc];
  if (accidentals === 'flats') return FLATS[pc];
  return SHARPS[pc] === FLATS[pc] ? SHARPS[pc] : `${SHARPS[pc]}/${FLATS[pc]}`;
}

// A string's name is short, so 'both' picks the usual spelling of each tuning note.
const USUAL = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const letter = (pitch, accidentals) =>
  accidentals === 'both' ? USUAL[pitch % 12] : noteName(pitch % 12, accidentals);

// The label on a string's button: the highest string is lower case when it repeats a note.
export function stringLetter(tuning, string, accidentals = 'both') {
  const name = letter(tuning[string], accidentals);
  const repeats = string === tuning.length - 1 && tuning.slice(0, -1).some((p) => p % 12 === tuning[string] % 12);
  return repeats ? name[0].toLowerCase() + name.slice(1) : name;
}

// 'G', 'Low E', 'High E', or 'D (string 3)' when three strings share a note.
export function stringName(tuning, string, accidentals = 'both') {
  const name = letter(tuning[string], accidentals);
  const same = tuning.flatMap((p, i) => (p % 12 === tuning[string] % 12 ? [i] : []));
  if (same.length === 1) return name;
  if (string === same[0]) return `Low ${name}`;
  if (string === same.at(-1)) return `High ${name}`;
  return `${name} (string ${tuning.length - string})`;
}

// A pitch with its octave, e.g. 'Db3', which is also the recording's file name.
export const pitchName = (pitch) => `${FLATS[pitch % 12].replace('♭', 'b')}${Math.floor(pitch / 12) - 1}`;

export const sampleName = (family, pitch) => `${family}/${pitchName(pitch)}`;

// Scales are written as degrees of the major scale, which also fixes how each note is spelled.
export const SCALE_GROUPS = {
  'Major and minor': {
    Major: '1 2 3 4 5 6 7',
    'Natural Minor': '1 2 ♭3 4 5 ♭6 ♭7',
    'Harmonic Minor': '1 2 ♭3 4 5 ♭6 7',
    'Melodic Minor': '1 2 ♭3 4 5 6 7',
  },
  Modes: {
    Dorian: '1 2 ♭3 4 5 6 ♭7',
    Phrygian: '1 ♭2 ♭3 4 5 ♭6 ♭7',
    Lydian: '1 2 3 ♯4 5 6 7',
    Mixolydian: '1 2 3 4 5 6 ♭7',
    Locrian: '1 ♭2 ♭3 4 ♭5 ♭6 ♭7',
    'Phrygian Dominant': '1 ♭2 3 4 5 ♭6 ♭7',
  },
  'Pentatonic and blues': {
    'Major Pentatonic': '1 2 3 5 6',
    'Minor Pentatonic': '1 ♭3 4 5 ♭7',
    'Major Blues': '1 2 ♭3 3 5 6',
    'Minor Blues': '1 ♭3 4 ♭5 5 ♭7',
  },
  Other: {
    'Hungarian Minor': '1 2 ♭3 ♯4 5 ♭6 7',
    'Whole Tone': '1 2 3 ♯4 ♯5 ♭7',
    'Diminished (W-H)': '1 2 ♭3 4 ♭5 ♭6 6 7',
    'Diminished (H-W)': '1 ♭2 ♭3 3 ♯4 5 6 ♭7',
    Augmented: '1 ♭3 3 5 ♯5 7',
    Chromatic: '1 ♭2 2 ♭3 3 4 ♭5 5 ♭6 6 ♭7 7',
  },
};
export const SCALES = Object.assign({}, ...Object.values(SCALE_GROUPS));

const LETTERS = 'CDEFGAB';
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const count = (text, sign) => text.split(sign).length - 1;

function spell(root, scale) {
  const letterIndex = LETTERS.indexOf(root[0]);
  const rootPc = (MAJOR[letterIndex] + count(root, '♯') - count(root, '♭') + 12) % 12;
  return SCALES[scale].split(' ').map((degree) => {
    const step = Number(degree.at(-1)) - 1;
    const semitones = MAJOR[step] + count(degree, '♯') - count(degree, '♭');
    const pc = (rootPc + semitones) % 12;
    const index = (letterIndex + step) % 7;
    const shift = ((pc - MAJOR[index] + 18) % 12) - 6;
    const name = LETTERS[index] + (shift > 0 ? '♯' : '♭').repeat(Math.abs(shift));
    return { pc, name, degree, semitones };
  });
}

// The notes of a scale, root first. 'both' picks the key spelling that needs the fewest signs.
export function scaleNotes(root, scale, accidentals = 'both') {
  if (accidentals === 'sharps') return spell(SHARPS[root], scale);
  if (accidentals === 'flats') return spell(FLATS[root], scale);
  const signs = (notes) => notes.reduce((sum, { name }) => sum + name.length - 1, 0);
  return [USUAL[root], SHARPS[root], FLATS[root]]
    .map((name) => spell(name, scale))
    .reduce((best, notes) => (signs(notes) < signs(best) ? notes : best));
}

// The gaps between neighbouring notes, ending back on the root.
export function scaleSteps(scale) {
  const semitones = spell('C', scale).map((note) => note.semitones);
  return semitones.map((from, i) => ['H', 'W', 'W+H'][(semitones[i + 1] ?? 12) - from - 1]);
}
