import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  INSTRUMENTS, LONG_NECK, noteAt, noteName, pitchRange, sampleName, stringLetter, stringName, tuningName,
  SCALES, scaleNotes, scaleSteps,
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
