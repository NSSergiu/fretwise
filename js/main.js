import {
  INSTRUMENTS, LONG_NECK, SHORT_NECK, noteName, pitchName, pitchRange, sampleName, stringName, tuningName,
} from './theory.js';
import { answerFind, answerName, newRound, noteOf, record } from './game.js';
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

const name = (pc) => noteName(pc, settings.accidentals);
const family = () => INSTRUMENTS[settings.instrument].family;
const onString = (string) => `${stringName(settings.tuning, string, settings.accidentals)} string`;

function say(text, kind = '') {
  $('#feedback').textContent = text;
  $('#feedback').className = kind;
}

function playNote() {
  const { string, fret } = round.position;
  playSample(sampleName(family(), settings.tuning[string] + fret));
}

function showStats() {
  for (const [id, value] of Object.entries(stats)) $(`#${id}`).textContent = value;
}

function next() {
  clearTimeout(timer);
  locked = false;
  round = newRound(settings, round);
  board.clear();
  say('');
  for (const button of $('#answers').children) button.className = '';
  const { string, fret } = round.position;
  if (settings.mode === 'find') {
    $('#prompt').textContent = `Find ${name(round.note)} on the ${onString(string)}`;
    board.highlight(string);
  } else {
    $('#prompt').textContent = 'Which note is this?';
    board.mark(string, fret, 'target', '?');
    say(`${onString(string)}, fret ${fret}`);
  }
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

// Redraws everything that depends on the settings.
function apply() {
  board = createFretboard($('#board'), {
    ...settings,
    family: family(),
    max: maxFret(),
    interactive: settings.mode === 'find',
    onPick: pickCell,
    onToggle: toggleString,
  });
  $('#answers').hidden = settings.mode !== 'name';
  $('#answers').replaceChildren(...Array.from({ length: 12 }, (_, pc) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name(pc);
    button.addEventListener('click', () => pickNote(pc, button));
    return button;
  }));
  round = undefined;
  next();
}

// The tuning lists depend on the instrument, so they are only rebuilt when it changes (keeps focus).
function fillTuning() {
  const box = $('#string-pitches');
  if (box.dataset.instrument !== settings.instrument) {
    box.dataset.instrument = settings.instrument;
    const custom = new Option('Custom');
    custom.disabled = true;
    form.tuning.replaceChildren(...Object.keys(INSTRUMENTS[settings.instrument].tunings).map((t) => new Option(t)), custom);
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
  form.tuning.value = tuningName(settings.instrument, settings.tuning);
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

$('#replay').addEventListener('click', playNote);
$('#volume').addEventListener('input', (event) => {
  settings.volume = Number(event.target.value);
  setVolume(settings.volume);
  save(state);
});

form.addEventListener('change', (event) => {
  const { target } = event;
  if (target.name === 'instrument') {
    settings.instrument = target.value;
    settings.tuning = [...INSTRUMENTS[target.value].tunings.Standard];
    settings.strings = [...settings.tuning.keys()];
  } else if (target.name === 'tuning') {
    settings.tuning = [...INSTRUMENTS[settings.instrument].tunings[target.value]];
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
  save(state);
  apply();
});

$('#volume').value = settings.volume;
setVolume(settings.volume);
fillForm();
showStats();
apply();
