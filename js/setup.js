// The "Set up your neck" settings, shared by every page with a fretboard.
import {
  INSTRUMENTS, LONG_NECK, SHORT_NECK, noteName, pitchName, pitchRange, tuningName,
} from './theory.js';
import { PALETTE, STORAGE_KEY, save } from './storage.js';

export const maxFret = (settings) => (settings.extended ? LONG_NECK : SHORT_NECK);

// Turns a string on or off in this page's view, keeping at least one on. False when refused.
export function toggleString(state, view, string) {
  const on = view.strings.includes(string);
  if (on && view.strings.length === 1) {
    const feedback = document.querySelector('#feedback');
    feedback.textContent = 'Keep at least one string on';
    feedback.className = '';
    return false;
  }
  view.strings = on ? view.strings.filter((s) => s !== string) : [...view.strings, string].sort();
  save(state);
  return true;
}

// Coming back with the Back button would show, and then save, settings another page has since changed.
addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
// Same for another tab saving: this page's next save would undo that tab's changes.
addEventListener('storage', (event) => { if (event.key === STORAGE_KEY) location.reload(); });

const markup = (title, frets) => `
<h2>Set up your neck</h2>
<form id="options" aria-label="Neck settings">
  <h3>${title}</h3>
  <fieldset class="range"><legend>Instrument</legend>
    <select name="instrument" aria-label="Instrument">
      <option value="guitar6">6-string guitar</option>
      <option value="guitar7">7-string guitar</option>
      <option value="guitar8">8-string guitar</option>
      <option value="bass4">4-string bass</option>
      <option value="bass5">5-string bass</option>
    </select>
  </fieldset>
  <fieldset class="range"><legend>Tuning</legend>
    <select name="tuning" aria-label="Tuning preset"></select>
    <div id="string-pitches"></div>
  </fieldset>
  <fieldset class="range"><legend>${frets}</legend>
  <select name="from" aria-label="From fret"></select> to <select name="to" aria-label="To fret"></select>
</fieldset>
  <fieldset class="segmented"><legend>Note names</legend>
  <label><input type="radio" name="accidentals" value="both"><span>Both</span></label>
  <label><input type="radio" name="accidentals" value="sharps"><span>Sharps ♯</span></label>
  <label><input type="radio" name="accidentals" value="flats"><span>Flats ♭</span></label>
</fieldset>
  <h3>How it looks</h3>
  <fieldset class="segmented"><legend>Hand</legend>
  <label><input type="radio" name="hand" value="right"><span>Right</span></label>
  <label><input type="radio" name="hand" value="left"><span>Left</span></label>
</fieldset>
  <fieldset class="segmented"><legend>Neck length</legend>
  <label><input type="radio" name="neck" value="12"><span>12 frets</span></label>
  <label><input type="radio" name="neck" value="24"><span>24 frets</span></label>
</fieldset>
  <fieldset class="segmented"><legend>Fretboard wood</legend>
  <label><input type="radio" name="wood" value="rosewood"><span>Rosewood</span></label>
  <label><input type="radio" name="wood" value="ebony"><span>Ebony</span></label>
  <label><input type="radio" name="wood" value="maple"><span>Maple</span></label>
</fieldset>
  <fieldset class="segmented"><legend>Fret markers</legend>
  <label><input type="radio" name="markers" value="dots"><span>Dots</span></label>
  <label><input type="radio" name="markers" value="trapezoid"><span>Trapezoids</span></label>
</fieldset>
</form>`;

// `view` holds this page's own strings and fret range.
export function createSetup({ state, view, title, frets, onChange }) {
  const { settings } = state;
  const views = [settings, settings.scales, settings.chords];
  document.querySelector('.setup').insertAdjacentHTML('afterbegin', markup(title, frets));
  const form = document.querySelector('#options');
  const $ = (selector) => form.querySelector(selector);
  let customTuning = false; // chosen in the list, even while the strings still match a preset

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
        option.text = `${noteName(pitch % 12, settings.accidentals).split('/')[0]}${pitchName(pitch).at(-1)}`;
      }
      select.value = settings.tuning[string];
    });
  }

  function fillForm() {
    fillTuning();
    for (const select of [form.from, form.to]) {
      if (select.length === maxFret(settings) + 1) continue; // rebuilding would drop keyboard focus
      select.replaceChildren(...Array.from({ length: maxFret(settings) + 1 }, (_, fret) => new Option(fret, fret)));
    }
    form.from.value = view.from;
    form.to.value = view.to;
    form.accidentals.value = settings.accidentals;
    form.neck.value = maxFret(settings);
    form.wood.value = settings.wood;
    form.markers.value = settings.markers;
    form.hand.value = settings.leftHanded ? 'left' : 'right';
  }

  form.addEventListener('change', (event) => {
    const { target } = event;
    if (target.name === 'instrument') {
      customTuning = false;
      settings.instrument = target.value;
      settings.tuning = [...INSTRUMENTS[target.value].tunings.Standard];
      for (const each of views) each.strings = [...settings.tuning.keys()];
    } else if (target.name === 'tuning') {
      customTuning = target.value === 'Custom';
      if (!customTuning) settings.tuning = [...INSTRUMENTS[settings.instrument].tunings[target.value]];
    } else if (target.dataset.string) {
      settings.tuning = settings.tuning.with(Number(target.dataset.string), Number(target.value));
    }
    // Moving one end of the range past the other drags the other along.
    if (Number(form.from.value) > Number(form.to.value)) {
      (target === form.from ? form.to : form.from).value = target.value;
    }
    view.from = Number(form.from.value);
    view.to = Number(form.to.value);
    settings.accidentals = form.accidentals.value;
    settings.wood = form.wood.value;
    settings.markers = form.markers.value;
    settings.leftHanded = form.hand.value === 'left';
    if (target.name === 'neck') {
      const before = maxFret(settings);
      settings.extended = Number(form.neck.value) === LONG_NECK;
      const max = maxFret(settings);
      for (const each of views) {
        each.to = each.to === before ? max : Math.min(each.to, max);
        each.from = Math.min(each.from, each.to);
      }
    }
    fillForm();
    save(state);
    onChange();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  fillForm();
}

const INTERVALS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

// "Highlight intervals", added to the neck settings. Returns show(notes), which names each chip
// as `notes` spell it; dashed ones are not among them.
export function createHighlights({ state, view, what, onChange }) {
  let brush = 'blue'; // the palette colour the next tapped interval gets
  const form = document.querySelector('#options');
  form.insertAdjacentHTML('beforeend', `
  <h3>Highlight intervals</h3>
  <p class="hint">Pick a colour, then tap intervals to paint or clear them.</p>
  <fieldset id="palette"><legend class="sr-only">Colour</legend>${Object.entries(PALETTE).map(([color, value]) =>
    `<input type="radio" name="brush" value="${color}" aria-label="${color}" style="background: ${value}">`).join('')}</fieldset>
  <div id="intervals" role="group" aria-label="Intervals">${'<button type="button"></button>'.repeat(12)}</div>`);
  const chips = [...form.querySelector('#intervals').children];
  form.querySelector(`input[name="brush"][value="${brush}"]`).checked = true;
  form.querySelector('#palette').addEventListener('change', ({ target }) => { brush = target.value; });
  chips.forEach((chip, interval) => chip.addEventListener('click', () => {
    if (view.colors[interval] === brush) delete view.colors[interval];
    else view.colors[interval] = brush;
    save(state);
    onChange();
  }));
  return (notes) => chips.forEach((chip, interval) => {
    const note = notes.find((n) => n.semitones === interval);
    const color = view.colors[interval];
    chip.textContent = note?.degree ?? INTERVALS[interval];
    chip.classList.toggle('absent', !note);
    chip.setAttribute('aria-pressed', Boolean(color));
    chip.setAttribute('aria-label', `${chip.textContent}${color ? `, ${color}` : ''}${note ? '' : `, not in this ${what}`}`);
    chip.style.background = PALETTE[color] ?? '';
  });
}
