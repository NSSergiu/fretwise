import { STRING_NAMES } from './theory.js';

const WIDTH = 1100;
const ROW = 52;
const BOARD = ROW * 6;
const LABEL = 44; // string on/off buttons
const NUT = 96; // open strings are played between LABEL and here
const END = WIDTH - 10;
const LETTERS = ['E', 'A', 'D', 'G', 'B', 'e'];
const THICKNESS = [5, 4.2, 3.4, 2.6, 2, 1.5];
const MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21];

function el(name, attrs = {}, parent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
}

function gradient(defs, id, stops, vertical) {
  const node = el('linearGradient', { id, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 }, defs);
  stops.forEach(([offset, color]) => el('stop', { offset, 'stop-color': color }, node));
}

export function createFretboard(container, { strings, from, to, max, leftHanded, interactive, onPick, onToggle }) {
  const x = (value) => (leftHanded ? WIDTH - value : value);
  // Real fret spacing: each fret is 2^(1/12) closer to the previous one.
  const length = (fret) => 1 - 2 ** (-fret / 12);
  const fretX = (fret) => NUT + ((END - NUT) * length(fret)) / length(max);
  const cellLeft = (fret) => (fret === 0 ? LABEL : fretX(fret - 1));
  const cellWidth = (fret) => (fret === 0 ? NUT - LABEL : fretX(fret) - fretX(fret - 1));
  const cx = (fret) => x(cellLeft(fret) + cellWidth(fret) / 2);
  const cy = (string) => (5 - string) * ROW + ROW / 2; // low E at the bottom
  const rect = (left, width, attrs, parent) =>
    el('rect', { x: leftHanded ? WIDTH - left - width : left, width, ...attrs }, parent);

  const svg = el('svg', {
    viewBox: `0 0 ${WIDTH} ${BOARD + 34}`,
    role: 'group',
    'aria-label': 'Guitar fretboard. Low E is the bottom string.',
  });
  // Keeps frets tappable; a long neck scrolls instead of shrinking.
  svg.style.minWidth = max > 12 ? '1280px' : '940px';

  const defs = el('defs', {}, svg);
  gradient(defs, 'wood', [[0, '#2a1811'], [0.5, '#4a2d1f'], [1, '#2a1811']], true);
  gradient(defs, 'nickel', [[0, '#6f7076'], [0.45, '#f4f4f6'], [1, '#85868c']]);
  gradient(defs, 'bone', [[0, '#cfc4a8'], [0.5, '#fbf6e8'], [1, '#bfb294']]);
  gradient(defs, 'bronze', [[0, '#e8cfa0'], [1, '#8a6a3c']], true);
  gradient(defs, 'steel', [[0, '#f2f2f4'], [1, '#8d8e95']], true);
  gradient(defs, 'pearl', [[0, '#ffffff'], [0.55, '#d9d6cd'], [1, '#eef1f4']]);
  const grain = el('filter', { id: 'grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.006 0.3', numOctaves: 3, seed: 7 }, grain);
  el('feColorMatrix', { values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 -0.2' }, grain);

  const neck = { y: 0, height: BOARD };
  rect(NUT, WIDTH - NUT, { ...neck, fill: 'url(#wood)' }, svg);
  rect(NUT, WIDTH - NUT, { ...neck, filter: 'url(#grain)' }, svg);
  for (let fret = 1; fret <= max; fret++) {
    rect(fretX(fret), 3, { ...neck, class: 'shadow' }, svg);
    rect(fretX(fret) - 2.5, 5, { ...neck, fill: 'url(#nickel)' }, svg);
  }
  rect(NUT - 9, 11, { ...neck, fill: 'url(#bone)', rx: 2 }, svg);
  for (const y of [0, BOARD - 4]) rect(NUT, WIDTH - NUT, { y, height: 4, class: 'binding' }, svg);

  for (let string = 0; string < 6; string++) {
    const height = THICKNESS[string];
    const top = cy(string) - height / 2;
    rect(LABEL, WIDTH - LABEL, { y: top + 4, height, class: 'shadow' }, svg);
    rect(LABEL, WIDTH - LABEL, { y: top, height, fill: `url(#${string < 4 ? 'bronze' : 'steel'})` }, svg);
    if (string < 4) {
      el('line', { x1: x(LABEL), x2: x(WIDTH), y1: cy(string), y2: cy(string), class: 'winding', 'stroke-width': height }, svg);
    }
  }
  for (let fret = 0; fret <= max; fret++) {
    const marker = MARKERS.includes(fret) ? ' marker' : '';
    el('text', { x: cx(fret), y: BOARD + 24, class: `fret-number${marker}` }, svg).textContent = fret;
  }

  function onActivate(node, action) {
    node.addEventListener('click', action);
    node.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      action();
    });
  }

  const toggles = [];
  const cells = new Map();
  let current;
  for (let string = 5; string >= 0; string--) {
    const on = strings.includes(string);
    const toggle = el('g', {
      class: 'toggle', role: 'checkbox', tabindex: 0,
      'aria-checked': on, 'aria-label': `Practise the ${STRING_NAMES[string]} string`,
    }, svg);
    rect(0, LABEL, { y: cy(string) - ROW / 2, height: ROW, class: 'hit' }, toggle);
    el('circle', { cx: x(LABEL / 2), cy: cy(string), r: 18 }, toggle);
    el('text', { x: x(LABEL / 2), y: cy(string) }, toggle).textContent = LETTERS[string];
    onActivate(toggle, () => onToggle(string));
    toggles[string] = toggle;

    for (let fret = 0; fret <= max; fret++) {
      const active = on && fret >= from && fret <= to;
      const group = el('g', { class: `cell${active ? '' : ' off'}${fret === 0 ? ' open' : ''}` }, svg);
      rect(cellLeft(fret), cellWidth(fret), { y: cy(string) - ROW / 2, height: ROW, class: 'hit' }, group);
      const dot = el('g', { class: 'dot' }, group);
      el('circle', { cx: cx(fret), cy: cy(string), r: Math.min(17, cellWidth(fret) / 2 - 1) }, dot);
      const text = el('text', { x: cx(fret), y: cy(string) }, dot);
      cells.set(`${string}:${fret}`, { group, text, active, string, fret });

      if (!active || !interactive) continue;
      group.setAttribute('role', 'button');
      group.setAttribute('aria-label', `${STRING_NAMES[string]} string, fret ${fret}`);
      group.setAttribute('tabindex', current ? '-1' : '0');
      current ??= group;
      onActivate(group, () => {
        focusable(group);
        onPick(string, fret);
      });
      group.addEventListener('keydown', (event) => move(event, string, fret));
    }
  }

  for (const fret of MARKERS.filter((f) => f <= max)) {
    const r = Math.min(10, cellWidth(fret) / 3.5);
    for (const y of fret === 12 ? [ROW * 2, ROW * 4] : [BOARD / 2]) {
      el('circle', { cx: cx(fret), cy: y, r, class: 'inlay' }, svg);
    }
  }
  // One tab stop for all the frets; arrow keys move between them.
  function focusable(group) {
    current.setAttribute('tabindex', '-1');
    group.setAttribute('tabindex', '0');
    current = group;
  }

  function move(event, string, fret) {
    const right = leftHanded ? -1 : 1;
    const step = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, right], ArrowLeft: [0, -right] }[event.key];
    if (!step) return;
    event.preventDefault();
    // Skip over strings that are switched off.
    for (let s = string + step[0], f = fret + step[1]; cells.has(`${s}:${f}`); s += step[0], f += step[1]) {
      const next = cells.get(`${s}:${f}`);
      if (!next.active) continue;
      focusable(next.group);
      next.group.focus();
      return;
    }
  }

  // Keep the scroll position on redraws, but start a new neck at the nut.
  const shape = `${max}${leftHanded}`;
  const scroll = container.scrollLeft;
  const same = container.dataset.shape === shape;
  container.dataset.shape = shape;
  container.replaceChildren(svg);
  container.scrollLeft = same ? scroll : leftHanded ? container.scrollWidth : 0;

  function mark(string, fret, kind, label) {
    const { group, text } = cells.get(`${string}:${fret}`);
    group.classList.remove('correct', 'wrong', 'target');
    if (kind) {
      group.getBoundingClientRect(); // restart the animation on a repeated mark
      group.classList.add(kind);
    }
    text.textContent = label ?? '';
  }

  return {
    mark,
    clear: () => cells.forEach(({ group, string, fret }) => {
      group.classList.remove('asked');
      mark(string, fret);
    }),
    highlight: (string) => cells.forEach((cell) => cell.group.classList.toggle('asked', cell.string === string)),
    focusToggle: (string) => toggles[string].focus(),
  };
}
