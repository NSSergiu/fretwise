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

// Degrees past 7 (9, 11) are the 2nd and 4th an octave up; semitones stay under 12.
function spell(root, degrees) {
  const letterIndex = LETTERS.indexOf(root[0]);
  const rootPc = (MAJOR[letterIndex] + count(root, '♯') - count(root, '♭') + 12) % 12;
  return degrees.map((degree) => {
    const step = (Number(degree.match(/\d+/)[0]) - 1) % 7;
    const semitones = (MAJOR[step] + count(degree, '♯') - count(degree, '♭') + 12) % 12;
    const pc = (rootPc + semitones) % 12;
    const index = (letterIndex + step) % 7;
    const shift = ((pc - MAJOR[index] + 18) % 12) - 6;
    const name = LETTERS[index] + (shift > 0 ? '♯' : '♭').repeat(Math.abs(shift));
    return { pc, name, degree, semitones };
  });
}

// 'both' picks the root spelling that needs the fewest signs.
function spellRoot(root, degrees, accidentals) {
  if (accidentals === 'sharps') return spell(SHARPS[root], degrees);
  if (accidentals === 'flats') return spell(FLATS[root], degrees);
  const signs = (notes) => notes.reduce((sum, { name }) => sum + name.length - 1, 0);
  return [USUAL[root], SHARPS[root], FLATS[root]]
    .map((name) => spell(name, degrees))
    .reduce((best, notes) => (signs(notes) < signs(best) ? notes : best));
}

// The notes of a scale, root first.
export const scaleNotes = (root, scale, accidentals = 'both') => spellRoot(root, SCALES[scale].split(' '), accidentals);

// The gaps between neighbouring notes, ending back on the root.
export function scaleSteps(scale) {
  const semitones = spell('C', SCALES[scale].split(' ')).map((note) => note.semitones);
  return semitones.map((from, i) => ['H', 'W', 'W+H'][(semitones[i + 1] ?? 12) - from - 1]);
}

// Chords are written like scales; 9 and 11 are the 2nd and 4th an octave up.
// A list, not an object, so that '5', '6' and '7' keep their place.
export const CHORD_GROUPS = {
  Triads: [['maj', '1 3 5'], ['m', '1 ♭3 5'], ['5', '1 5'], ['sus2', '1 2 5'], ['sus4', '1 4 5'], ['dim', '1 ♭3 ♭5'], ['aug', '1 3 ♯5']],
  Sixths: [['6', '1 3 5 6'], ['m6', '1 ♭3 5 6'], ['6add9', '1 3 5 6 9']],
  Sevenths: [['7', '1 3 5 ♭7'], ['maj7', '1 3 5 7'], ['m7', '1 ♭3 5 ♭7'], ['m7♭5', '1 ♭3 ♭5 ♭7'], ['dim7', '1 ♭3 ♭5 ♭♭7'], ['7sus4', '1 4 5 ♭7']],
  'More sevenths': [['mMaj7', '1 ♭3 5 7'], ['dimMaj7', '1 ♭3 ♭5 7'], ['augMaj7', '1 3 ♯5 7'], ['7♭5', '1 3 ♭5 ♭7'], ['7♯5', '1 3 ♯5 ♭7']],
  'Ninths & adds': [['add9', '1 3 5 9'], ['madd9', '1 ♭3 5 9'], ['9', '1 3 5 ♭7 9'], ['maj9', '1 3 5 7 9'], ['m9', '1 ♭3 5 ♭7 9'], ['mMaj9', '1 ♭3 5 7 9']],
  Elevenths: [['11', '1 3 5 ♭7 9 11'], ['maj11', '1 3 5 7 9 11'], ['m11', '1 ♭3 5 ♭7 9 11']],
};
export const CHORDS = Object.values(CHORD_GROUPS).flat();
const FORMULAS = Object.fromEntries(CHORDS);

// One chord on a root, ready for chordShapes: its name, type and spelled tones.
// Every chord on a root shares the root's name, the one its major triad spells best.
export function chordNotes(root, type, accidentals = 'both') {
  const tones = spell(spellRoot(root, ['1', '3', '5'], accidentals)[0].name, FORMULAS[type].split(' '));
  return { name: `${tones[0].name}${type === 'maj' ? '' : type}`, type, tones };
}

// Every chord built on a note of the scale that uses only its notes. Enharmonics count.
export function scaleChords(notes) {
  const inScale = new Set(notes.map((note) => note.pc));
  return notes.map((root) => ({
    root,
    chords: CHORDS.map(([type, formula]) => ({
      name: `${root.name}${type === 'maj' ? '' : type}`,
      type,
      tones: formula.split(' ').map((degree) => {
        const number = Number(degree.match(/\d+/)[0]);
        const semitones = MAJOR[(number - 1) % 7] + count(degree, '♯') - count(degree, '♭');
        return { pc: (root.pc + semitones) % 12, degree };
      }),
    })).filter((chord) => chord.tones.every((tone) => inScale.has(tone.pc))),
  }));
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

// A roman numeral per scale note, cased by its triad: upper major, lower minor, ° diminished, + augmented.
// Seven-note scales stack the scale's own thirds; others take the first triad that fits,
// or failing that just the third that is there.
export function numerals(notes) {
  const has = new Set(notes.map((note) => note.pc));
  return notes.map((note, i) => {
    const up = (pc) => (pc - note.pc + 12) % 12;
    const fits = ([third, fifth]) => has.has((note.pc + third) % 12) && has.has((note.pc + fifth) % 12);
    const [third, fifth] = notes.length === 7
      ? [up(notes[(i + 2) % 7].pc), up(notes[(i + 4) % 7].pc)]
      : [[4, 7], [3, 7], [3, 6], [4, 8]].find(fits) ?? [has.has((note.pc + 3) % 12) && !has.has((note.pc + 4) % 12) ? 3 : 4, 7];
    const number = ROMAN[Number(note.degree.at(-1)) - 1];
    const quality = third === 3 ? { 6: '°' } : { 8: '+' };
    return note.degree.slice(0, -1) + (third === 3 ? number.toLowerCase() : number) + (quality[fifth] ?? '');
  });
}

const REACH = 3; // frets between the lowest and highest fretted note

// One finger per note, except that the lowest fret can be barred below no open string.
function playable(frets) {
  const fretted = frets.filter((fret) => fret > 0);
  if (fretted.length <= 4) return true;
  const low = Math.min(...fretted);
  return fretted.filter((fret) => fret > low).length <= 3 && !frets.slice(frets.indexOf(low)).includes(0);
}

// Ways to hold a chord: a fret per string, lowest string first, null where it is not played.
// One shape per place the root can be played in the bass, ordered up the neck.
export function chordShapes(tuning, { type, tones }, { strings, from, to }) {
  const root = tones[0].pc;
  // Chords of five notes or more may leave out the 5th.
  const needed = tones.filter((tone) => tones.length < 5 || tone.degree !== '5').map((tone) => tone.pc);
  const most = type === '5' ? 3 : tuning.length;
  const sounds = new Set(tones.map((tone) => tone.pc));
  const best = new Map(); // "string:fret" of the bass note -> its best shape
  const rank = (frets) => [
    -frets.filter((fret) => fret !== null).length,
    frets.reduce((sum, fret) => sum + (fret ?? 0), 0),
  ];
  const better = (a, b) => !b || (rank(a)[0] - rank(b)[0] || rank(a)[1] - rank(b)[1]) < 0;

  for (let start = Math.max(1, from); start <= Math.max(1, to); start++) {
    const window = [];
    if (from === 0) window.push(0);
    for (let fret = start; fret <= Math.min(to, start + REACH); fret++) window.push(fret);
    const choices = tuning.map((open, string) =>
      (strings.includes(string) ? window.filter((fret) => sounds.has(noteAt(open, fret))) : []));

    // Adds neighbouring strings above the bass one, keeping every chord that is complete.
    const grow = (frets, bass, key) => {
      const played = frets.filter((fret) => fret !== null);
      const pcs = frets.flatMap((fret, string) => (fret === null ? [] : [noteAt(tuning[string], fret)]));
      const lowest = Math.min(...frets.flatMap((fret, string) => (fret === null ? [] : [tuning[string] + fret])));
      if (needed.every((pc) => pcs.includes(pc)) && lowest === tuning[bass] + frets[bass] && playable(frets)) {
        const shape = tuning.map((_, string) => frets[string] ?? null);
        if (better(shape, best.get(key))) best.set(key, shape);
      }
      const string = frets.length;
      if (played.length === most || string === tuning.length) return;
      for (const fret of choices[string]) grow([...frets, fret], bass, key);
    };

    choices.forEach((frets, bass) => {
      for (const fret of frets) {
        if (noteAt(tuning[bass], fret) !== root) continue;
        grow([...Array(bass).fill(null), fret], bass, `${bass}:${fret}`);
      }
    });
  }
  // By the lowest fretted note, then the highest, so the open shape comes before its stretched cousins.
  const reach = (pick, frets) => pick(...frets.filter((fret) => fret > 0));
  const unique = new Map([...best.values()].map((frets) => [`${frets}`, frets]));
  return [...unique.values()].sort((a, b) => reach(Math.min, a) - reach(Math.min, b)
    || reach(Math.max, a) - reach(Math.max, b));
}
