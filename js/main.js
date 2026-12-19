import {
  INSTRUMENTS, LONG_NECK, SHORT_NECK, noteName, pitchName, pitchRange, sampleName, stringName, tuningName,
} from './theory.js';
import { answerFind, answerName, newRound, noteOf, record, stillValid } from './game.js';
import { createFretboard } from './fretboard.js';
import { load, save } from './storage.js';
import { playEffect, playSample, setVolume } from './sound.js';

const state = load();
const { settings, stats } = state;
const $ = (selector) => document.querySelector(selector);
const form = $('#options');
let board;
let round;
let timer;
let locked = false;
let customTuning = false; // chosen in the list, even while the strings still match a preset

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

const maxFret = () => (settings.extended ? LONG_NECK : SHORT_NECK);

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
    max: maxFret(),
    interactive: settings.mode === 'find',
    onPick: pickCell,
    onToggle: toggleString,
  });
  $('#answers').hidden = settings.mode !== 'name';
  [...$('#answers').children].forEach((button, pc) => { button.textContent = name(pc); });
  if (!round || !stillValid(round, settings)) return next();
  for (const { string, fret, kind, label } of marks) {
    if (fret <= maxFret()) board.mark(string, fret, kind, label);
  }
  ask();
}

// The tuning lists depend on the instrument, so they are only rebuilt when it changes (keeps focus).
function fillTuning() {
  const box = $('#string-pitches');
  if (box.dataset.instrument !== settings.instrument) {
    box.dataset.instrument = settings.instrument;
    box.style.setProperty('--cols', Math.ceil(settings.tuning.length / 2)); // always two rows
    const presets = Object.keys(INSTRUMENTS[settings.instrument].tunings);
    form.tuning.replaceChildren(...[...presets, 'Custom'].map((t) => new Option(t)));
    box.replaceChildren(...settings.tuning.map((_, string) => {
      const select = document.createElement('select');
      select.dataset.string = string;
      select.setAttribute('aria-label', `Note of string ${settings.tuning.length - string}`);
      const [low, high] = pitchRange(settings.instrument, string);
      for (let pitch = low; pitch <= high; pitch++) select.append(new Option('', pitch));
      return select;
    }));
  }
  form.instrument.value = settings.instrument;
  const custom = customTuning || tuningName(settings.instrument, settings.tuning) === 'Custom';
  form.tuning.value = custom ? 'Custom' : tuningName(settings.instrument, settings.tuning);
  box.hidden = !custom;
  [...box.children].forEach((select, string) => {
    for (const option of select.options) {
      const pitch = Number(option.value);
      option.text = `${name(pitch % 12).split('/')[0]}${pitchName(pitch).at(-1)}`;
    }
    select.value = settings.tuning[string];
  });
}

function fillForm() {
  fillTuning();
  for (const select of [form.from, form.to]) {
    if (select.length === maxFret() + 1) continue; // rebuilding would drop keyboard focus
    select.replaceChildren(...Array.from({ length: maxFret() + 1 }, (_, fret) => new Option(fret, fret)));
  }
  form.from.value = settings.from;
  form.to.value = settings.to;
  form.accidentals.value = settings.accidentals;
  form.neck.value = maxFret();
  form.wood.value = settings.wood;
  form.markers.value = settings.markers;
  form.hand.value = settings.leftHanded ? 'left' : 'right';
  $(`input[name="mode"][value="${settings.mode}"]`).checked = true;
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

form.addEventListener('change', (event) => {
  const { target } = event;
  if (target.name === 'instrument') {
    customTuning = false;
    settings.instrument = target.value;
    settings.tuning = [...INSTRUMENTS[target.value].tunings.Standard];
    settings.strings = [...settings.tuning.keys()];
  } else if (target.name === 'tuning') {
    customTuning = target.value === 'Custom';
    if (!customTuning) settings.tuning = [...INSTRUMENTS[settings.instrument].tunings[target.value]];
  } else if (target.dataset.string) {
    settings.tuning = settings.tuning.with(Number(target.dataset.string), Number(target.value));
  }
  // Moving one end of the range past the other drags the other along.
  if (Number(form.from.value) > Number(form.to.value)) {
    (event.target === form.from ? form.to : form.from).value = event.target.value;
  }
  settings.from = Number(form.from.value);
  settings.to = Number(form.to.value);
  settings.accidentals = form.accidentals.value;
  settings.wood = form.wood.value;
  settings.markers = form.markers.value;
  settings.leftHanded = form.hand.value === 'left';
  if (event.target.name === 'neck') {
    const wasFull = settings.to === maxFret();
    settings.extended = Number(form.neck.value) === LONG_NECK;
    settings.to = wasFull ? maxFret() : Math.min(settings.to, maxFret());
    settings.from = Math.min(settings.from, settings.to);
  }
  fillForm();
  save(state);
  apply();
});
form.addEventListener('submit', (event) => event.preventDefault());

$('#modes').addEventListener('change', (event) => {
  settings.mode = event.target.value;
  round = undefined; // the other mode asks a different kind of question
  save(state);
  apply();
});

$('#volume').value = settings.volume;
setVolume(settings.volume);
fillForm();
showStats();
apply();
