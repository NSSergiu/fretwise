import {
  INSTRUMENTS, SCALE_GROUPS, chordShapes, noteAt, noteName, numerals, scaleChords, scaleNotes, scaleSteps,
} from './theory.js';
import { createFretboard } from './fretboard.js';
import { PALETTE, load, save } from './storage.js';
import { createSetup, maxFret } from './setup.js';

const state = load();
const { settings } = state;
const view = settings.scales;
const $ = (selector) => document.querySelector(selector);
const INTERVALS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
let brush = 'blue'; // the palette colour the next tapped interval gets
let board;
let picked = null; // the chord on the neck, as 'pitch:type'; null shows the whole scale
let shape = 0; // which of its shapes
let shapeCount = 0;
// How a picked chord shows: one 'shape', its notes all over the neck ('chord'), or picked out of the 'scale'.
let neckView = 'shape';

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

// A chip per interval, named as this scale spells it; dashed ones are not in the scale.
function showIntervals(notes) {
  [...$('#intervals').children].forEach((chip, interval) => {
    const note = notes.find((n) => n.semitones === interval);
    const color = view.colors[interval];
    chip.textContent = note?.degree ?? INTERVALS[interval];
    chip.classList.toggle('absent', !note);
    chip.setAttribute('aria-pressed', Boolean(color));
    chip.setAttribute('aria-label', `${chip.textContent}${color ? `, ${color}` : ''}${note ? '' : ', not in this scale'}`);
    chip.style.background = PALETTE[color] ?? '';
  });
}

const keyOf = (chord) => `${chord.tones[0].pc}:${chord.type}`;

// A column of buttons per scale note; only rebuilt when the chords change, so focus stays put.
function listChords(groups, roman) {
  const list = $('#chords');
  const listed = groups.map(({ root, chords }, i) => `${roman[i]}:${root.name}:${chords.map((c) => c.name)}`).join(';');
  if (list.dataset.listed !== listed) {
    list.dataset.listed = listed;
    list.innerHTML = groups.map(({ root, chords }, i) => `<section><h3><span class="numeral">${roman[i]}</span> ${root.name}</h3>${chords.map((chord) =>
      `<button type="button" data-chord="${keyOf(chord)}">${chord.name}</button>`).join('') || '<p>None</p>'}</section>`).join('');
  }
  for (const button of list.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.dataset.chord === picked);
  }
}

// Fills the bar above the neck and returns what to mark: the picked shape, or nothing.
function showChord(chord, notes, roman) {
  $('#chordbar').hidden = !chord;
  if (!chord) return null;
  $('#chord-numeral').textContent = roman;
  const shapes = chordShapes(settings.tuning, chord, view);
  shapeCount = shapes.length;
  shape = Math.min(shape, Math.max(0, shapeCount - 1));
  const frets = shapes[shape] ?? [];
  $('#chord-name').textContent = chord.name;
  $('#chord-notes').textContent = chord.tones.map((tone) => notes.find((n) => n.pc === tone.pc).name).join(' ');
  $('#shape-count').textContent = shapeCount ? `Shape ${shape + 1} of ${shapeCount}` : 'No shapes';
  $('#shape-frets').textContent = frets.map((fret) => fret ?? 'x').join(' ');
  $('#prev').disabled = $('#next').disabled = shapeCount < 2;
  $('.shapes').hidden = neckView !== 'shape';
  if (neckView !== 'shape') return null;
  if (!shapeCount) $('#feedback').textContent = 'No shape fits these strings and frets';
  return frets;
}

function draw() {
  const notes = scaleNotes(view.root, view.scale, settings.accidentals);
  const title = `${notes[0].name} ${view.scale}`;
  $('#title').textContent = title;
  document.title = `${title} scale: Guitar Theory`;
  $('#notes').textContent = notes.map((note) => note.name).join(' ');
  $('#steps').textContent = scaleSteps(view.scale).join(' ');
  $('#feedback').textContent = '';
  [...$('#keys').querySelectorAll('span')].forEach((span, pc) => { span.textContent = noteName(pc, settings.accidentals); });

  showIntervals(notes);
  const groups = scaleChords(notes);
  const roman = numerals(notes);
  listChords(groups, roman);
  const column = groups.findIndex((group) => group.chords.some((c) => keyOf(c) === picked));
  const chord = groups[column]?.chords.find((c) => keyOf(c) === picked);
  const frets = showChord(chord, notes, roman[column]);

  board = createFretboard($('#board'), {
    ...settings,
    ...view,
    family: INSTRUMENTS[settings.instrument].family,
    max: maxFret(settings),
    interactive: false,
    toggleVerb: 'Show',
    onToggle: toggleString,
  });
  const byPitch = new Map(notes.map((note) => [note.pc, note]));
  for (const string of view.strings) {
    for (let fret = view.from; fret <= view.to; fret++) {
      const note = byPitch.get(noteAt(settings.tuning[string], fret));
      if (!note) continue;
      // With a chord on the neck, the ring and the degrees count from the chord's root.
      const tone = chord?.tones.find((t) => t.pc === note.pc);
      if (chord && neckView !== 'scale' && (frets ? frets[string] !== fret : !tone)) continue;
      const faint = chord && !tone;
      // A faded note keeps its name but not a degree, which would clash with the chord's.
      const label = view.labels === 'degrees' ? (faint ? '' : (tone ?? note).degree) : note.name;
      const isRoot = tone ? tone === chord.tones[0] : !chord && !note.semitones;
      board.mark(string, fret, faint ? 'faint' : isRoot ? 'root' : 'scale', label, PALETTE[view.colors[note.semitones]]);
    }
  }
}

$('#keys').insertAdjacentHTML('beforeend', Array.from({ length: 12 }, (_, pc) =>
  `<label><input type="radio" name="root" value="${pc}"><span></span></label>`).join(''));
for (const [group, scales] of Object.entries(SCALE_GROUPS)) {
  const box = document.createElement('optgroup');
  box.label = group;
  box.append(...Object.keys(scales).map((scale) => new Option(scale)));
  $('#scale').append(box);
}
$(`input[name="root"][value="${view.root}"]`).checked = true;
$(`input[name="labels"][value="${view.labels}"]`).checked = true;
$('#scale').value = view.scale;

$('.stage').addEventListener('change', ({ target }) => {
  if (target.name === 'root') view.root = Number(target.value);
  else if (target.name === 'labels') view.labels = target.value;
  else if (target.id === 'scale') view.scale = target.value;
  else return;
  if (target.name !== 'labels') picked = null;
  save(state);
  draw();
});

$('#chords').addEventListener('click', ({ target }) => {
  if (!target.dataset.chord) return;
  picked = target.dataset.chord;
  shape = 0;
  draw();
  $('#chordbar').scrollIntoView();
});
for (const [id, step] of [['#prev', -1], ['#next', 1]]) {
  $(id).addEventListener('click', () => {
    shape = (shape + step + shapeCount) % shapeCount;
    draw();
  });
}
$('#neck-view').addEventListener('change', ({ target }) => {
  neckView = target.value;
  draw();
});
$('#show-scale').addEventListener('click', () => {
  const button = $(`#chords [data-chord="${picked}"]`);
  picked = null;
  draw();
  button?.focus({ preventScroll: true });
});

createSetup({ state, view, title: 'Your instrument', frets: 'Show frets', onChange: draw });
$('#options').insertAdjacentHTML('beforeend', `
  <h3>Highlight intervals</h3>
  <p class="hint">Pick a colour, then tap intervals to paint or clear them.</p>
  <fieldset id="palette"><legend class="sr-only">Colour</legend>${Object.entries(PALETTE).map(([color, value]) =>
    `<input type="radio" name="brush" value="${color}" aria-label="${color}" style="background: ${value}">`).join('')}</fieldset>
  <div id="intervals" role="group" aria-label="Intervals">${'<button type="button"></button>'.repeat(12)}</div>`);
$(`input[name="brush"][value="${brush}"]`).checked = true;
$('#palette').addEventListener('change', ({ target }) => { brush = target.value; });
[...$('#intervals').children].forEach((chip, interval) => chip.addEventListener('click', () => {
  if (view.colors[interval] === brush) delete view.colors[interval];
  else view.colors[interval] = brush;
  save(state);
  draw();
}));
draw();
