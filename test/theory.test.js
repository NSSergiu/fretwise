import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  INSTRUMENTS, LONG_NECK, noteAt, noteName, pitchRange, sampleName, stringLetter, stringName, tuningName,
  SCALES, scaleNotes, scaleSteps, CHORDS, chordNotes, chordShapes, numerals, scaleChords,
} from '../js/theory.js';

const STANDARD = INSTRUMENTS.guitar6.tunings.Standard;

test('notes on the fretboard wrap around after B', () => {
  assert.equal(noteName(noteAt(STANDARD[0], 3)), 'G');
  assert.equal(noteName(noteAt(STANDARD[4], 1)), 'C');
  for (const open of STANDARD) assert.equal(noteAt(open, 12), open % 12);
});

test('standard tuning is E A D G B E', () => {
  assert.deepEqual(STANDARD.map((pitch) => noteName(pitch % 12)), ['E', 'A', 'D', 'G', 'B', 'E']);
});

test('sharps, flats and both', () => {
  assert.equal(noteName(1, 'sharps'), 'C♯');
  assert.equal(noteName(1, 'flats'), 'D♭');
  assert.equal(noteName(1, 'both'), 'C♯/D♭');
  assert.equal(noteName(0, 'both'), 'C');
});

test('every note any tuning can reach has its recording, at the right pitch', () => {
  assert.equal(sampleName('guitar', 40), 'guitar/E2');
  assert.equal(sampleName('guitar', 49), 'guitar/Db3');
  assert.equal(sampleName('bass', 23), 'bass/B0');
  for (const [instrument, { family, tunings }] of Object.entries(INSTRUMENTS)) {
    for (let string = 0; string < tunings.Standard.length; string++) {
      const [low, high] = pitchRange(instrument, string);
      for (let pitch = low; pitch <= high + LONG_NECK; pitch++) {
        const file = new URL(`../sounds/${sampleName(family, pitch)}.mp3`, import.meta.url);
        assert.ok(existsSync(file), file.pathname);
      }
    }
  }
});

test('presets are within reach of hand tuning and are recognised by name', () => {
  for (const [instrument, { tunings }] of Object.entries(INSTRUMENTS)) {
    for (const [preset, tuning] of Object.entries(tunings)) {
      assert.equal(tuningName(instrument, tuning), preset);
      tuning.forEach((pitch, string) => {
        const [low, high] = pitchRange(instrument, string);
        assert.ok(pitch >= low && pitch <= high, `${instrument} ${preset} string ${string}`);
      });
    }
  }
  assert.equal(tuningName('guitar6', [41, 45, 50, 55, 59, 64]), 'Custom');
});

test('string names follow the tuning', () => {
  const names = (tuning) => tuning.map((_, i) => stringName(tuning, i));
  assert.deepEqual(names(STANDARD), ['Low E', 'A', 'D', 'G', 'B', 'High E']);
  assert.deepEqual(names(INSTRUMENTS.guitar6.tunings.DADGAD), ['Low D', 'Low A', 'D (string 4)', 'G', 'High A', 'High D']);
  assert.deepEqual(STANDARD.map((_, i) => stringLetter(STANDARD, i)), ['E', 'A', 'D', 'G', 'B', 'e']);
  assert.equal(stringName([39], 0), 'E♭');
  assert.equal(stringName([39], 0, 'sharps'), 'D♯');
});

const names = (root, scale, accidentals) => scaleNotes(root, scale, accidentals).map((n) => n.name).join(' ');

test('scales are spelled with one letter per degree', () => {
  assert.equal(names(9, 'Major'), 'A B C♯ D E F♯ G♯');
  assert.equal(names(5, 'Major'), 'F G A B♭ C D E');
  assert.equal(names(8, 'Natural Minor', 'sharps'), 'G♯ A♯ B C♯ D♯ E F♯');
  assert.equal(names(8, 'Harmonic Minor', 'sharps'), 'G♯ A♯ B C♯ D♯ E F♯♯');
  assert.equal(names(1, 'Major'), 'D♭ E♭ F G♭ A♭ B♭ C'); // fewer signs than C♯
  assert.equal(names(1, 'Natural Minor'), 'C♯ D♯ E F♯ G♯ A B');
});

test('every scale climbs from its root within one octave', () => {
  for (const scale of Object.keys(SCALES)) {
    const semitones = scaleNotes(0, scale).map((n) => n.semitones);
    assert.equal(semitones[0], 0, scale);
    assert.ok(semitones.every((s, i) => i === 0 || s > semitones[i - 1]) && semitones.at(-1) < 12, scale);
    assert.ok(scaleSteps(scale).every(Boolean), scale);
  }
  assert.equal(scaleSteps('Major').join(' '), 'W W H W W W H');
  assert.equal(scaleSteps('Minor Pentatonic').join(' '), 'W+H W W W+H W');
});

const chordsOf = (root, scale) => scaleChords(scaleNotes(root, scale)).flatMap((group) => group.chords);
const chord = (name) => chordsOf(0, 'Chromatic').find((c) => c.name === name);
const FULL = { strings: [0, 1, 2, 3, 4, 5], from: 0, to: 24 };
const text = (shape) => shape.map((fret) => fret ?? 'x').join(' ');

test('only the chords made of scale notes are listed', () => {
  const names = chordsOf(9, 'Major').map((c) => c.name);
  for (const name of ['A', 'Bm', 'C♯m', 'D', 'E7', 'F♯m', 'G♯m7♭5', 'G♯dim']) assert.ok(names.includes(name), name);
  assert.deepEqual(names.slice(0, 3), ['A', 'A5', 'Asus2']); // the table's order, numbers included
  for (const name of ['Am', 'B', 'G♯', 'Amaj7♯5']) assert.ok(!names.includes(name), name);
  for (const scale of Object.keys(SCALES)) {
    const inScale = new Set(scaleNotes(3, scale).map((n) => n.pc));
    for (const c of chordsOf(3, scale)) assert.ok(c.tones.every((t) => inScale.has(t.pc)), `${scale} ${c.name}`);
  }
});

test('the usual open and barre shapes are found', () => {
  const shapes = (name) => chordShapes(STANDARD, chord(name), FULL).map(text);
  assert.equal(shapes('A')[0], 'x 0 2 2 2 0');
  assert.ok(shapes('C').includes('x 3 2 0 1 0'));
  assert.ok(shapes('G').includes('3 2 0 0 0 3'));
  assert.ok(shapes('F').includes('1 3 3 2 1 1'));
  assert.ok(shapes('E').includes('0 2 2 1 0 0'));
});

test('every shape can be held and sounds its chord from the root', () => {
  for (const [instrument, { tunings }] of Object.entries(INSTRUMENTS)) {
    const tuning = tunings.Standard;
    for (const view of [{ from: 0, to: 24 }, { from: 5, to: 9 }]) {
      const strings = [...tuning.keys()];
      for (const c of CHORDS.map(([type]) => chord(`C${type === 'maj' ? '' : type}`))) {
        for (const shape of chordShapes(tuning, c, { ...view, strings })) {
          const label = `${instrument} ${c.name} ${text(shape)}`;
          const played = shape.flatMap((fret, string) => (fret === null ? [] : [{ fret, string, pitch: tuning[string] + fret }]));
          assert.equal(played.at(-1).string - played[0].string, played.length - 1, label);
          assert.equal(Math.min(...played.map((p) => p.pitch)) % 12, c.tones[0].pc, label);
          assert.ok(played.every((p) => p.fret >= view.from && p.fret <= view.to && c.tones.some((t) => t.pc === p.pitch % 12)), label);
          const fretted = played.map((p) => p.fret).filter(Boolean);
          assert.ok(!fretted.length || Math.max(...fretted) - Math.min(...fretted) <= 3, label);
          const needed = c.tones.filter((t) => c.tones.length < 5 || t.degree !== '5');
          assert.ok(needed.every((t) => played.some((p) => p.pitch % 12 === t.pc)), label);
          if (c.type === '5') assert.ok(played.length <= 3, label);
        }
      }
    }
  }
});

test('switched-off strings are left alone', () => {
  const shapes = chordShapes(STANDARD, chord('A'), { ...FULL, strings: [2, 3, 4] });
  assert.ok(shapes.length);
  assert.ok(shapes.every((shape) => [0, 1, 5].every((s) => shape[s] === null)));
});

test('roman numerals follow each triad of the scale', () => {
  const roman = (root, scale) => numerals(scaleNotes(root, scale)).join(' ');
  assert.equal(roman(9, 'Major'), 'I ii iii IV V vi vii°');
  assert.equal(roman(9, 'Natural Minor'), 'i ii° ♭III iv v ♭VI ♭VII');
  assert.equal(roman(9, 'Harmonic Minor'), 'i ii° ♭III+ iv V ♭VI vii°');
  assert.equal(roman(0, 'Lydian'), 'I II iii ♯iv° V vi vii');
  assert.equal(roman(0, 'Minor Pentatonic'), 'i ♭III IV v ♭VII');
  assert.equal(roman(0, 'Whole Tone'), 'I+ II+ III+ ♯IV+ ♯V+ ♭VII+');
});

test('a chord on any root is spelled from its formula', () => {
  const names = (root, type, accidentals) => chordNotes(root, type, accidentals).tones.map((t) => t.name).join(' ');
  assert.equal(names(0, 'dim7'), 'C E♭ G♭ B♭♭');
  assert.equal(names(6, '7', 'sharps'), 'F♯ A♯ C♯ E');
  assert.equal(names(0, '11'), 'C E G B♭ D F');
  assert.deepEqual(chordNotes(0, '11').tones.map((t) => t.semitones), [0, 4, 7, 10, 2, 5]);
  assert.equal(chordNotes(10, 'm7').name, 'B♭m7');
  assert.equal(chordNotes(9, 'maj').name, 'A');
  assert.equal(chordNotes(10, 'dim').name, 'B♭dim'); // one root name per page
  for (const [type] of CHORDS) assert.ok(chordShapes(STANDARD, chordNotes(4, type), FULL).length, type);
});
