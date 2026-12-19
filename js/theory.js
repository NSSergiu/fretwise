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
