// Notes are recordings and the correct/wrong effects are generated; all go through one volume control.
let context;
let master;
let noteBus;
let gain = 1;
let current;
let latest = 0;
const buffers = new Map();
const NOTE_PEAK = 0.8;
const MAX_VOLUME = 0.35; // the loudest the slider goes, for notes and effects alike
const NOTE_HOLD = 0.4;
const NOTE_ATTACK = 0.02; // eases the note in, so it does not start with a click
const NOTE_LENGTH = 1.6; // the recordings run longer and end abruptly, so they are faded out before that

// The recordings are very quiet and uneven, so each is brought up to the same peak.
function normalise(buffer) {
  let peak = 0;
  for (const sample of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(sample));
  const level = context.createGain();
  level.gain.value = peak ? NOTE_PEAK / peak : 1;
  level.connect(noteBus);
  return { buffer, level };
}

function output() {
  if (!context) {
    // Keeps notes audible with an iPhone's silent switch on, as a plain <audio> element was.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = gain * MAX_VOLUME;
    master.connect(context.destination);
    // Small speakers crackle on the lowest bass rumble, so it is filtered off the notes.
    noteBus = context.createBiquadFilter();
    noteBus.type = 'highpass';
    noteBus.frequency.value = 45;
    noteBus.connect(master);
  }
  context.resume();
  return master;
}

// Loudness is heard roughly on a curve, so squaring makes the slider feel even.
export function setVolume(percent) {
  gain = (percent / 100) ** 2;
  if (master) master.gain.value = gain * MAX_VOLUME;
}

// Plays one note that dies away, fading whichever one is still ringing so it does not click.
function startNote(buffer, level) {
  const now = context.currentTime;
  if (current) {
    // Slow enough for the longest bass wave, so the cut itself is not heard.
    current.cut.gain.setTargetAtTime(0, now, 0.04);
    current.source.stop(now + 0.3);
  }
  const source = context.createBufferSource();
  const envelope = context.createGain();
  const cut = context.createGain();
  source.buffer = buffer;
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(1, now + NOTE_ATTACK);
  envelope.gain.setValueAtTime(1, now + NOTE_HOLD);
  envelope.gain.exponentialRampToValueAtTime(0.001, now + NOTE_LENGTH);
  source.connect(envelope).connect(cut).connect(level);
  source.start(now);
  source.stop(now + NOTE_LENGTH);
  current = { source, cut };
}

// Resolves to false when the recording cannot be loaded, so the page can say so.
export async function playSample(name) {
  // Browsers keep audio off until the first click or key press.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return true;
  output();
  const request = ++latest;
  try {
    if (!buffers.has(name)) {
      buffers.set(name, fetch(`sounds/${name}.mp3`)
        .then((response) => response.arrayBuffer())
        .then((data) => context.decodeAudioData(data))
        .then(normalise));
    }
    const { buffer, level } = await buffers.get(name);
    if (request !== latest) return true; // a newer note was asked for while this one loaded
    startNote(buffer, level);
    return true;
  } catch {
    buffers.delete(name); // try the download again next time
    return false;
  }
}

function tone(type, frequency, delay, duration, level) {
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(level, start);
  envelope.gain.linearRampToValueAtTime(0, start + duration);
  oscillator.connect(envelope).connect(master);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

// Only called from a click or key press, so the context is allowed to start.
export function playEffect(correct) {
  output();
  if (correct) {
    tone('sine', 880, 0, 0.25, 0.25); // two rising chimes
    tone('sine', 1318.5, 0.09, 0.4, 0.25);
  } else {
    tone('triangle', 196, 0, 0.18, 0.4); // two low falling thuds
    tone('triangle', 147, 0.12, 0.28, 0.4);
  }
}
