import {
  CHORD_GROUPS, INSTRUMENTS, chordNotes, chordShapes, noteAt, noteName,
} from './theory.js';
import { createFretboard } from './fretboard.js';
import { PALETTE, load, save } from './storage.js';
import { createHighlights, createSetup, maxFret } from './setup.js';

const state = load();
const { settings } = state;
const view = settings.chords;
const $ = (selector) => document.querySelector(selector);
let board;
let shape = 0; // which of the chord's shapes
let shapeCount = 0;
let neckView = 'shape'; // one playable 'shape', or the chord's notes all over the neck ('chord')

function toggleString(string) {
  const on = view.strings.includes(string);
  if (on && view.strings.length === 1) {
    $('#feedback').textContent = 'Keep at least one string on';
    return;
  }
  view.strings = on ? view.strings.filter((s) => s !== string) : [...view.strings, string].sort();
  save(state);
  draw();
  board.focusToggle(string);
}

// A row of keys per chord family; only rebuilt when the names change, so focus stays put.
function listChords() {
  const list = $('#types');
  const groups = Object.entries(CHORD_GROUPS).map(([group, chords]) =>
    [group, chords.map(([type]) => chordNotes(view.root, type, settings.accidentals))]);
  const listed = groups.map(([, chords]) => chords.map((c) => c.name)).join(';');
  if (list.dataset.listed !== listed) {
    list.dataset.listed = listed;
    list.innerHTML = groups.map(([group, chords]) => `<section><h3>${group}</h3><div>${chords.map((chord) =>
      `<button type="button" data-chord="${chord.type}">${chord.name}</button>`).join('')}</div></section>`).join('');
  }
  $('#chords-title').textContent = `Chords on ${groups[0][1][0].name}`;
  for (const button of list.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.dataset.chord === view.type);
  }
}

function draw() {
  const chord = chordNotes(view.root, view.type, settings.accidentals);
  $('#title').textContent = chord.name;
  document.title = `${chord.name} chord: Guitar Theory`;
  $('#feedback').textContent = '';
  [...$('#keys').querySelectorAll('span')].forEach((span, pc) => { span.textContent = noteName(pc, settings.accidentals); });
  $('#chord-notes').textContent = chord.tones.map((tone) => tone.name).join(' ');
  $('#chord-degrees').textContent = chord.tones.map((tone) => tone.degree).join(' ');
  showIntervals(chord.tones);
  listChords();

  const shapes = chordShapes(settings.tuning, chord, view);
  shapeCount = shapes.length;
  shape = Math.min(shape, Math.max(0, shapeCount - 1));
  const frets = neckView === 'shape' ? shapes[shape] ?? [] : null;
  $('#shape-count').textContent = shapeCount ? `Shape ${shape + 1} of ${shapeCount}` : 'No shapes';
  $('#shape-frets').textContent = (shapes[shape] ?? []).map((fret) => fret ?? 'x').join(' ');
  // The whole neck has no shape to step through, so the arrows rest instead of the bar changing.
  $('#prev').disabled = $('#next').disabled = shapeCount < 2 || !frets;
  if (frets && !shapeCount) $('#feedback').textContent = 'No shape fits these strings and frets';

  board = createFretboard($('#board'), {
    ...settings,
    ...view,
    family: INSTRUMENTS[settings.instrument].family,
    max: maxFret(settings),
    interactive: false,
    toggleVerb: 'Show',
    onToggle: toggleString,
  });
  const byPitch = new Map(chord.tones.map((tone) => [tone.pc, tone]));
  for (const string of view.strings) {
    for (let fret = view.from; fret <= view.to; fret++) {
      const tone = byPitch.get(noteAt(settings.tuning[string], fret));
      if (!tone || (frets && frets[string] !== fret)) continue;
      const label = view.labels === 'degrees' ? tone.degree : tone.name;
      board.mark(string, fret, tone === chord.tones[0] ? 'root' : 'scale', label, PALETTE[view.colors[tone.semitones]]);
    }
  }
}

$('#keys').insertAdjacentHTML('beforeend', Array.from({ length: 12 }, (_, pc) =>
  `<label><input type="radio" name="root" value="${pc}"><span></span></label>`).join(''));
$(`input[name="root"][value="${view.root}"]`).checked = true;
$(`input[name="labels"][value="${view.labels}"]`).checked = true;

$('.stage').addEventListener('change', ({ target }) => {
  if (target.name === 'root') view.root = Number(target.value);
  else if (target.name === 'labels') view.labels = target.value;
  else if (target.name === 'neck-view') neckView = target.value;
  else return;
  if (target.name === 'root') shape = 0;
  save(state);
  draw();
});

$('#types').addEventListener('click', ({ target }) => {
  if (!target.dataset.chord) return;
  view.type = target.dataset.chord;
  shape = 0;
  save(state);
  draw();
  $('#chordbar').scrollIntoView();
});
for (const [id, step] of [['#prev', -1], ['#next', 1]]) {
  $(id).addEventListener('click', () => {
    shape = (shape + step + shapeCount) % shapeCount;
    draw();
  });
}

createSetup({ state, view, title: 'Your instrument', frets: 'Show frets', onChange: draw });
const showIntervals = createHighlights({ state, view, what: 'chord', onChange: draw });
draw();
