import { INSTRUMENTS, noteName, sampleName, stringName } from './theory.js';
import { answerFind, answerName, newRound, noteOf, record, stillValid } from './game.js';
import { createFretboard } from './fretboard.js';
import { load, save } from './storage.js';
import { playEffect, playSample, setVolume } from './sound.js';
import { createSetup, maxFret } from './setup.js';

const state = load();
const { settings, stats } = state;
const $ = (selector) => document.querySelector(selector);
let board;
let round;
let timer;
let locked = false;

const name = (pc) => noteName(pc, settings.accidentals);
const family = () => INSTRUMENTS[settings.instrument].family;
const onString = (string) => `${stringName(settings.tuning, string, settings.accidentals)} string`;

function say(text, kind = '') {
  $('#feedback').textContent = text;
  $('#feedback').className = kind;
}

async function playNote() {
  const { string, fret } = round.position;
  const played = await playSample(sampleName(family(), settings.tuning[string] + fret));
  if (!played) say('Could not load the sound. Check your connection.', 'bad');
}

function showStats() {
  for (const [id, value] of Object.entries(stats)) $(`#${id}`).textContent = value;
}

// Words the question and lights its string on the current board.
function ask() {
  const find = settings.mode === 'find';
  $('#prompt').textContent = find
    ? `Find ${name(round.note)} on the ${onString(round.position.string)}`
    : 'Which note is this?';
  if (find) board.highlight(round.position.string);
}

function next() {
  clearTimeout(timer);
  locked = false;
  round = newRound(settings, round);
  board.clear();
  say('');
  for (const button of $('#answers').children) button.className = '';
  const { string, fret } = round.position;
  if (settings.mode === 'name') {
    board.mark(string, fret, 'target', '?');
    say(`${onString(string)}, fret ${fret}`);
  }
  ask();
  playNote();
}

function finish(message) {
  locked = true;
  say(message, 'good');
  timer = setTimeout(next, 1200);
}

function pickCell(string, fret) {
  if (locked || settings.mode !== 'find') return;
  const result = answerFind(round, string, fret);
  record(stats, result, round);
  playEffect(result === 'done');
  const note = noteOf(settings.tuning, string, fret);
  if (result === 'wrong') {
    board.mark(string, fret, 'wrong', '✕');
    const where = `on the ${onString(string)}`;
    say(`✕ Incorrect. That is ${name(note)}${note === round.note ? ', but' : ''} ${where}`, 'bad');
  } else {
    board.mark(string, fret, 'correct', '✓');
    finish(`✓ Correct! ${name(note)}, fret ${fret}`);
  }
  showStats();
  save(state);
}

function pickNote(pc, button) {
  if (locked) return;
  const result = answerName(round, pc);
  record(stats, result, round);
  playEffect(result === 'done');
  if (result === 'done') {
    button.className = 'correct';
    const { string, fret } = round.position;
    board.mark(string, fret, 'correct', '✓');
    finish(`✓ Correct! It is ${name(pc)}`);
  } else {
    button.className = 'wrong';
    say(`✕ Incorrect. Not ${name(pc)}, try again`, 'bad');
  }
  showStats();
  save(state);
}

function toggleString(string) {
  const on = settings.strings.includes(string);
  if (on && settings.strings.length === 1) return say('Keep at least one string on');
  settings.strings = on
    ? settings.strings.filter((s) => s !== string)
    : [...settings.strings, string].sort();
  save(state);
  apply();
  board.focusToggle(string);
}

// Redraws everything that depends on the settings. The note stays unless the change rules it out.
function apply() {
  const marks = board?.marks() ?? [];
  board = createFretboard($('#board'), {
    ...settings,
    family: family(),
    max: maxFret(settings),
    interactive: settings.mode === 'find',
    onPick: pickCell,
    onToggle: toggleString,
  });
  $('#answers').hidden = settings.mode !== 'name';
  [...$('#answers').children].forEach((button, pc) => { button.textContent = name(pc); });
  if (!round || !stillValid(round, settings)) return next();
  for (const { string, fret, kind, label } of marks) {
    if (fret <= maxFret(settings)) board.mark(string, fret, kind, label);
  }
  ask();
}

$('#answers').append(...Array.from({ length: 12 }, (_, pc) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.addEventListener('click', () => pickNote(pc, button));
  return button;
}));
$('#replay').addEventListener('click', playNote);
$('#volume').addEventListener('input', (event) => {
  settings.volume = Number(event.target.value);
  setVolume(settings.volume);
  save(state);
});

$('#modes').addEventListener('change', (event) => {
  settings.mode = event.target.value;
  round = undefined; // the other mode asks a different kind of question
  save(state);
  apply();
});

$('#volume').value = settings.volume;
setVolume(settings.volume);
createSetup({ state, view: settings, title: 'What you practise', frets: 'Practise frets', onChange: apply });
$(`input[name="mode"][value="${settings.mode}"]`).checked = true;
showStats();
apply();
