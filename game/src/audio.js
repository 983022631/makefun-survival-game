// Procedural sound: small WebAudio blips and thocks generated in code,
// so the game ships no audio files and never asks the network for any.

export function createAudio() {
  return { ctx: null, muted: false, master: null };
}

export function startAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio.ctx = new Ctx();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.35;
  audio.master.connect(audio.ctx.destination);
}

function tone(audio, freq, seconds, type = 'sine', gain = 0.2, slideTo = 0) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const env = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(env);
  env.connect(audio.master);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

function noise(audio, seconds, gain = 0.15, freq = 900) {
  if (!audio.ctx || audio.muted) return;
  const t = audio.ctx.currentTime;
  const length = Math.max(1, Math.floor(audio.ctx.sampleRate * seconds));
  const buffer = audio.ctx.createBuffer(1, length, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const env = audio.ctx.createGain();
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  src.connect(filter);
  filter.connect(env);
  env.connect(audio.master);
  src.start(t);
}

export function playGather(audio, resource) {
  if (resource === 'wood') noise(audio, 0.09, 0.25, 420);
  else if (resource === 'stone') tone(audio, 180, 0.08, 'square', 0.12, 90);
  else tone(audio, 620, 0.1, 'sine', 0.14, 880);
}

export function playSwing(audio, hit) {
  noise(audio, 0.12, hit ? 0.3 : 0.14, hit ? 700 : 1400);
  if (hit) tone(audio, 140, 0.12, 'triangle', 0.2, 70);
}

export function playHurt(audio) {
  tone(audio, 220, 0.18, 'sawtooth', 0.16, 110);
}

export function playGrowl(audio) {
  tone(audio, 82, 0.4, 'sawtooth', 0.1, 58);
}

export function playBuild(audio) {
  noise(audio, 0.14, 0.25, 300);
  tone(audio, 330, 0.14, 'triangle', 0.14, 440);
}

export function playEat(audio) {
  tone(audio, 420, 0.1, 'sine', 0.14, 560);
  tone(audio, 560, 0.12, 'sine', 0.1, 700);
}

export function playDawn(audio) {
  tone(audio, 523, 0.35, 'sine', 0.12);
  tone(audio, 659, 0.4, 'sine', 0.1);
  tone(audio, 784, 0.5, 'sine', 0.1);
}

export function playNight(audio) {
  tone(audio, 196, 0.7, 'triangle', 0.12, 147);
}

export function playWolfDown(audio) {
  tone(audio, 300, 0.25, 'triangle', 0.16, 90);
}

export function playDenied(audio) {
  tone(audio, 150, 0.14, 'square', 0.08, 110);
}
