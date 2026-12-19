// Notes are recordings and the correct/wrong effects are generated; all go through one volume control.
let context;
let master;
let gain = 1;
let current;
let latest = 0;
const buffers = new Map();

function output() {
  if (!context) {
    // Keeps notes audible with an iPhone's silent switch on, as a plain <audio> element was.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = gain;
    master.connect(context.destination);
  }
  context.resume();
  return master;
}

// Loudness is heard roughly on a curve, so squaring makes the slider feel even.
export function setVolume(percent) {
  gain = (percent / 100) ** 2;
  if (master) master.gain.value = gain;
}

export async function playSample(name) {
  // Browsers keep audio off until the first click or key press.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  const out = output();
  const request = ++latest;
  try {
    if (!buffers.has(name)) {
      buffers.set(name, fetch(`sounds/${name}.mp3`)
        .then((response) => response.arrayBuffer())
        .then((data) => context.decodeAudioData(data)));
    }
    const buffer = await buffers.get(name);
    if (request !== latest) return; // a newer note was asked for while this one loaded
    current?.stop();
    current = context.createBufferSource();
    current.buffer = buffer;
    current.connect(out);
    current.start();
  } catch {
    buffers.delete(name); // try the download again next time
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
    tone('sine', 880, 0, 0.25, 0.09); // two rising chimes
    tone('sine', 1318.5, 0.09, 0.4, 0.09);
  } else {
    tone('triangle', 196, 0, 0.18, 0.14); // two low falling thuds
    tone('triangle', 147, 0.12, 0.28, 0.14);
  }
}
