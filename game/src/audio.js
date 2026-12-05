// Vela Survey — sounds, all synthesized with WebAudio: no audio files,
// no network, just a few oscillators. Silent until the first key or
// click, when the browser allows sound.
let ctx = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol || 0.08, ac.currentTime + (when || 0));
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (when || 0) + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + (when || 0));
  osc.stop(ac.currentTime + (when || 0) + dur + 0.02);
}

export const sfx = {
  unlock() { audio(); },
  waypoint() { tone(740, 0.06, 'sine', 0.06); tone(988, 0.08, 'sine', 0.05, 0.05); },
  scanTick() { tone(880, 0.05, 'square', 0.03); },
  discovery() { tone(523, 0.12, 'sine', 0.09); tone(784, 0.18, 'sine', 0.09, 0.1); tone(1046, 0.24, 'sine', 0.07, 0.2); },
  pickup() { tone(660, 0.08, 'triangle', 0.07); tone(990, 0.1, 'triangle', 0.06, 0.06); },
  hit() { tone(140, 0.2, 'sawtooth', 0.1); tone(90, 0.25, 'sawtooth', 0.09, 0.05); },
  dock() { tone(392, 0.1, 'sine', 0.08); tone(587, 0.16, 'sine', 0.08, 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.15)); },
};
