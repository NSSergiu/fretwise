// Game rules only, no DOM, so they can be tested.
import { noteAt } from './theory.js';

export const noteOf = (tuning, string, fret) => noteAt(tuning[string], fret);

export function positions({ strings, from, to }) {
  const list = [];
  for (const string of strings) {
    for (let fret = from; fret <= to; fret++) list.push({ string, fret });
  }
  return list;
}

// 'find' asks for a note on one string; 'name' asks what a marked position is.
export function newRound(settings, previous, random = Math.random) {
  const { tuning } = settings;
  const all = positions(settings);
  const fresh = all.filter((p) => {
    if (p.string !== previous?.position.string) return true;
    return settings.mode === 'find'
      ? noteOf(tuning, p.string, p.fret) !== previous.note
      : p.fret !== previous.position.fret;
  });
  const pool = fresh.length ? fresh : all;
  const position = pool[Math.floor(random() * pool.length)];
  return { note: noteOf(tuning, position.string, position.fret), position, tuning, mistakes: 0 };
}

// Whether the question can stay on screen after a settings change.
export function stillValid({ tuning, position }, settings) {
  return `${tuning}` === `${settings.tuning}` && settings.strings.includes(position.string)
    && position.fret >= settings.from && position.fret <= settings.to;
}

// Any fret on the asked string that gives the note counts (frets 12 apart repeat).
export function answerFind(round, string, fret) {
  if (string === round.position.string && noteOf(round.tuning, string, fret) === round.note) return 'done';
  round.mistakes++;
  return 'wrong';
}

export function answerName(round, pc) {
  if (pc === round.note) return 'done';
  round.mistakes++;
  return 'wrong';
}

export function record(stats, result, round) {
  if (result === 'wrong') stats.streak = 0;
  if (result === 'done') {
    stats.score++;
    if (!round.mistakes) stats.streak++;
    stats.best = Math.max(stats.best, stats.streak);
  }
}
