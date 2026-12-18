// The guitar note is a recording; the correct and wrong effects are generated.
const player = new Audio();
let volume = 1;
let context;

// shortcut: iOS ignores audio.volume, so there the slider only changes the effects; route the player through Web Audio if phones matter.
export function setVolume(percent) {
  volume = percent / 100;
  player.volume = volume;
}

// Browsers refuse until the first click or key press.
export function playSample(name) {
  player.src = `sounds/${name}.mp3`;
  player.play().catch(() => {});
}

function tone(type, frequency, delay, duration, level) {
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(level * volume, start);
  gain.gain.linearRampToValueAtTime(0, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

// Only called from a click or key press, so the context is allowed to start.
export function playEffect(correct) {
  context ??= new AudioContext();
  context.resume();
  if (correct) {
    tone('sine', 880, 0, 0.25, 0.3); // two rising chimes
    tone('sine', 1318.5, 0.09, 0.4, 0.3);
  } else {
    tone('triangle', 196, 0, 0.18, 0.4); // two low falling thuds
    tone('triangle', 147, 0.12, 0.28, 0.4);
  }
}
