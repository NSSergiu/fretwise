import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LONG_NECK, STANDARD_TUNING, noteAt, noteName, sampleName } from '../js/theory.js';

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

test('every fretboard position has its recording, at the right pitch', () => {
  assert.equal(sampleName(0, 0), 'E2');
  assert.equal(sampleName(5, 24), 'E6');
  assert.equal(sampleName(1, 4), 'Db3');
  assert.equal(sampleName(4, 1), 'C4');
  for (let string = 0; string < 6; string++) {
    for (let fret = 0; fret <= LONG_NECK; fret++) {
      const file = new URL(`../sounds/${sampleName(string, fret)}.mp3`, import.meta.url);
      assert.ok(existsSync(file), file.pathname);
    }
  }
});
