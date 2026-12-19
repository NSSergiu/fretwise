import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerFind, answerName, newRound, stillValid, noteOf, positions, record } from '../js/game.js';
import { sanitize } from '../js/storage.js';
import { INSTRUMENTS } from '../js/theory.js';

const tuning = INSTRUMENTS.guitar6.tunings.Standard;

const settings = { mode: 'find', tuning, strings: [0], from: 0, to: 12 };

test('positions stay inside the chosen strings and frets', () => {
  const list = positions({ strings: [1, 3], from: 2, to: 4 });
  assert.equal(list.length, 6);
  assert.ok(list.every((p) => [1, 3].includes(p.string) && p.fret >= 2 && p.fret <= 4));
});

test('find round wants the note on the asked string', () => {
  const two = { mode: 'find', tuning, strings: [0, 1], from: 0, to: 24 };
  const round = newRound(two, undefined, () => 0); // E on the low E string
  assert.equal(round.position.string, 0);
  assert.equal(answerFind(round, 1, 7), 'wrong'); // right note, wrong string
  assert.equal(answerFind(round, 0, 1), 'wrong');
  assert.equal(answerFind(round, 0, 12), 'done'); // an octave up counts
  assert.equal(round.mistakes, 2);
});

test('next round differs from the previous one unless there is no choice', () => {
  const first = newRound(settings, undefined, () => 0);
  assert.notEqual(newRound(settings, first, () => 0).note, first.note);
  const single = { mode: 'name', tuning, strings: [0], from: 3, to: 3 };
  const only = newRound(single);
  assert.equal(newRound(single, only).note, noteOf(tuning, 0, 3));
});

test('score and streak', () => {
  const stats = { score: 0, streak: 0, best: 0 };
  const clean = newRound(settings, undefined, () => 0);
  record(stats, answerName(clean, clean.note), clean);
  assert.deepEqual(stats, { score: 1, streak: 1, best: 1 });
  const messy = newRound(settings, undefined, () => 0);
  record(stats, answerName(messy, (messy.note + 1) % 12), messy);
  record(stats, answerName(messy, messy.note), messy);
  assert.deepEqual(stats, { score: 2, streak: 0, best: 1 });
});

test('bad saved data falls back to safe settings', () => {
  const { settings: s, stats } = sanitize({
    settings: { mode: 'x', wood: 'maple', extended: false, strings: [9], from: 20, to: 3 },
    stats: { score: -1, best: 'lots' },
  });
  assert.deepEqual(s.strings, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([s.mode, s.from, s.to], ['find', 0, 3]);
  assert.deepEqual(stats, { score: 0, streak: 0, best: 0 });
  assert.deepEqual(sanitize(null), sanitize());
  assert.equal(sanitize({ settings: { volume: 0 } }).settings.volume, 0);
  assert.equal(sanitize({ settings: { volume: 500 } }).settings.volume, 80);
  assert.equal(sanitize().settings.to, 24);
  assert.equal(sanitize({ settings: { extended: false, wood: 'maple', to: 22 } }).settings.to, 12);
  assert.equal(sanitize({ settings: { extended: true, to: 22 } }).settings.to, 24); // old save
  assert.equal(sanitize({ settings: { wood: 'ebony', to: 5 } }).settings.to, 5);
  assert.equal(sanitize({ settings: { wood: 'pine', markers: 'x' } }).settings.wood, 'rosewood');
  const chords = sanitize({ settings: { chords: { root: 4, type: 'm7', labels: 'degrees', colors: { 3: 'blue', 12: 'red' }, to: 7 } } }).settings.chords;
  assert.deepEqual([chords.root, chords.type, chords.labels, chords.colors, chords.to], [4, 'm7', 'degrees', { 3: 'blue' }, 7]);
  assert.deepEqual([sanitize({ settings: { chords: { type: 'x', root: 12 } } }).settings.chords.type, sanitize().settings.chords.root], ['maj', 0]);
});

test('a round follows the chosen tuning', () => {
  const dropD = INSTRUMENTS.guitar6.tunings['Drop D'];
  const round = newRound({ ...settings, tuning: dropD }, undefined, () => 0);
  assert.equal(round.note, 2); // the open low string is now D
  assert.equal(answerFind(round, 0, 12), 'done');
});

test('saved instrument, tuning and strings are checked', () => {
  const bass = sanitize({ settings: { instrument: 'bass4', tuning: [26, 33, 38, 43], strings: [3, 5] } }).settings;
  assert.deepEqual([bass.instrument, bass.tuning, bass.strings], ['bass4', [26, 33, 38, 43], [3]]);
  const bad = sanitize({ settings: { instrument: 'guitar8', tuning: [1, 2, 3] } }).settings;
  assert.deepEqual(bad.tuning, INSTRUMENTS.guitar8.tunings.Standard);
  assert.equal(bad.strings.length, 8);
  const old = sanitize({ settings: { wood: 'ebony', strings: [0, 5] } }).settings;
  assert.deepEqual([old.instrument, old.tuning, old.strings], ['guitar6', tuning, [0, 5]]);
});

test('a question stays unless the new settings rule it out', () => {
  const round = newRound(settings, undefined, () => 0); // string 0, fret 0
  assert.ok(stillValid(round, { ...settings, tuning: [...tuning], to: 24 }));
  assert.ok(!stillValid(round, { ...settings, from: 1 }));
  assert.ok(!stillValid(round, { ...settings, strings: [1] }));
  assert.ok(!stillValid(round, { ...settings, tuning: INSTRUMENTS.guitar6.tunings['Drop D'] }));
});

test('the scales page keeps its own strings and frets', () => {
  const { settings } = sanitize({ settings: { strings: [0], scales: { root: 9, scale: 'Dorian', labels: 'degrees', from: 3, to: 7 } } });
  assert.deepEqual(settings.strings, [0]);
  assert.deepEqual(settings.scales, { root: 9, scale: 'Dorian', labels: 'degrees', colors: { 0: 'red' }, strings: [0, 1, 2, 3, 4, 5], from: 3, to: 7 });
  const bad = sanitize({ settings: { scales: { root: 40, scale: 'Nope', labels: 1, strings: [99] } } }).settings.scales;
  assert.deepEqual(bad, { root: 0, scale: 'Major', labels: 'notes', colors: { 0: 'red' }, strings: [0, 1, 2, 3, 4, 5], from: 0, to: 24 });
});

test('only real intervals keep a highlight colour', () => {
  const colors = (saved) => sanitize({ settings: { scales: { colors: saved } } }).settings.scales.colors;
  assert.deepEqual(colors({ 7: 'blue', 12: 'red', 3: 'beige', x: 'red', 4: 'toString' }), { 7: 'blue' });
  assert.deepEqual(colors({}), {}); // every highlight cleared stays cleared
});
