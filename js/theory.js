// Notes are pitch classes 0-11 (C = 0); sharp/flat is only how they are written.
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// Low E to high E.
export const STANDARD_TUNING = [4, 9, 2, 7, 11, 4];
export const STRING_NAMES = ['Low E', 'A', 'D', 'G', 'B', 'High E'];
// The same open strings as MIDI numbers, which also say the octave.
const OPEN_PITCHES = [40, 45, 50, 55, 59, 64];
export const SHORT_NECK = 12;
export const LONG_NECK = 24;

export const noteAt = (openNote, fret) => (openNote + fret) % 12;

export function noteName(pc, accidentals = 'both') {
  if (accidentals === 'sharps') return SHARPS[pc];
  if (accidentals === 'flats') return FLATS[pc];
  return SHARPS[pc] === FLATS[pc] ? SHARPS[pc] : `${SHARPS[pc]}/${FLATS[pc]}`;
}

// The recording in sounds/ for a fretboard position, e.g. 'Db3'.
export function sampleName(string, fret) {
  const pitch = OPEN_PITCHES[string] + fret;
  return `${FLATS[pitch % 12].replace('♭', 'b')}${Math.floor(pitch / 12) - 1}`;
}
