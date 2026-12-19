import { INSTRUMENTS, SCALE_GROUPS, noteAt, noteName, scaleNotes, scaleSteps } from './theory.js';
import { createFretboard } from './fretboard.js';
import { load, save } from './storage.js';
import { createSetup, maxFret } from './setup.js';

const state = load();
const { settings } = state;
const view = settings.scales;
const $ = (selector) => document.querySelector(selector);
let board;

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

function draw() {
  const notes = scaleNotes(view.root, view.scale, settings.accidentals);
  const title = `${notes[0].name} ${view.scale}`;
  $('#title').textContent = title;
  document.title = `${title} scale: Guitar Theory`;
  $('#notes').textContent = notes.map((note) => note.name).join(' ');
  $('#steps').textContent = scaleSteps(view.scale).join(' ');
  $('#feedback').textContent = '';
  [...$('#keys').querySelectorAll('span')].forEach((span, pc) => { span.textContent = noteName(pc, settings.accidentals); });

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
      board.mark(string, fret, note.degree === '1' ? 'root' : 'scale', view.labels === 'degrees' ? note.degree : note.name);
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
  save(state);
  draw();
});

createSetup({ state, view, title: 'Your instrument', frets: 'Show frets', onChange: draw });
draw();
