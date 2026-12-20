// Procedural WebAudio synthesizer: prop hum, wind rush, tension-pitched cable hum,
// winch ratchet clicks, snap thump, pylon latch chime, and gate-clear arpeggio.
import { clamp } from './vec3.js';
export function createAudioSynth() {
 let ctx = null, muted = false, running = false;
 let masterGain = null, engineOsc1 = null, engineOsc2 = null, engineGain = null;
 let windFilter = null, windGain = null, cableOsc = null, cableGain = null, ratchetAccum = 0;
 function ensureStarted() {
  if (running) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
   ctx = new AudioCtx();
   masterGain = ctx.createGain();
   masterGain.gain.value = muted ? 0 : 0.28;
   masterGain.connect(ctx.destination);
   engineOsc1 = ctx.createOscillator(); engineOsc2 = ctx.createOscillator();
   const engFilter = ctx.createBiquadFilter();
   engFilter.type = 'lowpass'; engFilter.frequency.value = 340;
   engineGain = ctx.createGain(); engineGain.gain.value = 0.001;
   engineOsc1.type = 'sawtooth'; engineOsc2.type = 'triangle';
   engineOsc1.frequency.value = 68; engineOsc2.frequency.value = 136;
   engineOsc1.connect(engFilter); engineOsc2.connect(engFilter);
   engFilter.connect(engineGain); engineGain.connect(masterGain);
   engineOsc1.start(); engineOsc2.start();
   const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
   const data = noiseBuf.getChannelData(0);
   for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
   const noiseSrc = ctx.createBufferSource();
   noiseSrc.buffer = noiseBuf; noiseSrc.loop = true;
   windFilter = ctx.createBiquadFilter();
   windFilter.type = 'bandpass'; windFilter.frequency.value = 520; windFilter.Q.value = 0.85;
   windGain = ctx.createGain(); windGain.gain.value = 0.001;
   noiseSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(masterGain);
   noiseSrc.start();
   cableOsc = ctx.createOscillator(); cableOsc.type = 'sine'; cableOsc.frequency.value = 180;
   cableGain = ctx.createGain(); cableGain.gain.value = 0.001;
   cableOsc.connect(cableGain); cableGain.connect(masterGain);
   cableOsc.start();
   running = true;
  } catch { running = false; }
 }
 function playTone(f0, f1, dur, vol = 0.18, type = 'sine') {
  if (!running || !ctx || muted) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, now);
  osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(now); osc.stop(now + dur + 0.02);
 }
 function update(sim, activeFlight, dt) {
  if (!running || !ctx) return;
  const now = ctx.currentTime;
  if (!activeFlight || muted) {
   engineGain.gain.setTargetAtTime(0.0005, now, 0.08);
   windGain.gain.setTargetAtTime(0.0005, now, 0.08);
   cableGain.gain.setTargetAtTime(0.0005, now, 0.08);
   return;
  }
  const { plane, tether } = sim;
  const engFreq = 52 + plane.throttle * 58 + clamp(plane.airspeedMs * 0.35, 0, 32);
  engineOsc1.frequency.setTargetAtTime(engFreq, now, 0.05);
  engineOsc2.frequency.setTargetAtTime(engFreq * 2.01, now, 0.05);
  engineGain.gain.setTargetAtTime(0.11 + plane.throttle * 0.09, now, 0.06);
  const spdNorm = clamp((plane.airspeedMs - 20) / 85, 0, 1);
  windFilter.frequency.setTargetAtTime(280 + spdNorm * 950, now, 0.08);
  windGain.gain.setTargetAtTime(0.04 + spdNorm * 0.14, now, 0.08);
  const tRatio = clamp(tether.tensionRatio, 0, 1.25);
  cableOsc.frequency.setTargetAtTime(135 + tRatio * 460 + (tether.anchor.active ? 110 : 0), now, 0.04);
  cableGain.gain.setTargetAtTime(tether.isSlack ? 0.004 : 0.025 + tRatio * 0.12, now, 0.05);
  if (Math.abs(tether.reelRate) > 1.2) {
   ratchetAccum += dt * (8 + Math.abs(tether.reelRate) * 0.9);
   if (ratchetAccum >= 1) { ratchetAccum = 0; playTone(tether.reelRate < 0 ? 880 : 540, 260, 0.028, 0.075, 'square'); }
  }
  if (sim.events.snap) playTone(145 + sim.events.snap.ratio * 85, 34, 0.24, clamp(0.45 * sim.events.snap.ratio, 0.12, 0.55), 'triangle');
  if (sim.events.anchorLatched) playTone(380, 740, 0.18, 0.22, 'triangle');
  if (sim.events.anchorReleased) playTone(680, 260, 0.16, 0.18, 'sawtooth');
  if (sim.events.gateCleared) { playTone(523, 784, 0.24, 0.22, 'sine'); setTimeout(() => playTone(784, 1046, 0.26, 0.2, 'triangle'), 95); }
  if (sim.events.landed) playTone(440, 880, 0.4, 0.24, 'triangle');
  if (sim.events.crashed) playTone(210, 32, 0.26, 0.5, 'triangle');
 }
 function setMuted(next) {
  muted = Boolean(next);
  if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.04);
  return muted;
 }
 return { unlock: ensureStarted, update, setMuted, isMuted: () => muted };
}
