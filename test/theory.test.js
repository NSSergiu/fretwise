import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STANDARD_TUNING, noteAt, noteName } from '../js/theory.js';

test('notes on the fretboard wrap around after B', () => {
  assert.equal(noteName(noteAt(STANDARD_TUNING[0], 3)), 'G');
  assert.equal(noteName(noteAt(STANDARD_TUNING[4], 1)), 'C');
  for (const open of STANDARD_TUNING) assert.equal(noteAt(open, 12), open);
});

test('standard tuning is E A D G B E', () => {
  assert.deepEqual(STANDARD_TUNING.map((pc) => noteName(pc)), ['E', 'A', 'D', 'G', 'B', 'E']);
});

test('sharps, flats and both', () => {
  assert.equal(noteName(1, 'sharps'), 'C♯');
  assert.equal(noteName(1, 'flats'), 'D♭');
  assert.equal(noteName(1, 'both'), 'C♯/D♭');
  assert.equal(noteName(0, 'both'), 'C');
});
