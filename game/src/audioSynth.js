// Procedural WebAudio synthesizer: prop hum, wind rush, tension-pitched cable hum, ratchet, snap thump, chimes.
import { clamp } from './vec3.js';
export function createAudioSynth() {
 let ctx = null, muted = false, running = false, master = null, e1 = null, e2 = null, eG = null, wF = null, wG = null, cO = null, cG = null, rAcc = 0;
 function ensureStarted() {
  if (running) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
   ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.28; master.connect(ctx.destination);
   e1 = ctx.createOscillator(); e2 = ctx.createOscillator();
   const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 340;
   eG = ctx.createGain(); eG.gain.value = 0.001; e1.type = 'sawtooth'; e2.type = 'triangle'; e1.frequency.value = 68; e2.frequency.value = 136;
   e1.connect(ef); e2.connect(ef); ef.connect(eG); eG.connect(master); e1.start(); e2.start();
   const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
   for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
   const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
   wF = ctx.createBiquadFilter(); wF.type = 'bandpass'; wF.frequency.value = 520; wF.Q.value = 0.85;
   wG = ctx.createGain(); wG.gain.value = 0.001; ns.connect(wF); wF.connect(wG); wG.connect(master); ns.start();
   cO = ctx.createOscillator(); cO.type = 'sine'; cO.frequency.value = 180;
   cG = ctx.createGain(); cG.gain.value = 0.001; cO.connect(cG); cG.connect(master); cO.start();
   running = true;
  } catch { running = false; }
 }
 function playTone(f0, f1, dur, vol = 0.18, type = 'sine') {
  if (!running || !ctx || muted) return;
  const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f1, now + dur);
  g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g); g.connect(master); o.start(now); o.stop(now + dur + 0.02);
 }
 function update(sim, active, dt) {
  if (!running || !ctx) return;
  const now = ctx.currentTime;
  if (!active || muted) { eG.gain.setTargetAtTime(0.0005, now, 0.08); wG.gain.setTargetAtTime(0.0005, now, 0.08); cG.gain.setTargetAtTime(0.0005, now, 0.08); return; }
  const { plane, tether } = sim, ef = 52 + plane.throttle * 58 + clamp(plane.airspeedMs * 0.35, 0, 32);
  e1.frequency.setTargetAtTime(ef, now, 0.05); e2.frequency.setTargetAtTime(ef * 2.01, now, 0.05); eG.gain.setTargetAtTime(0.11 + plane.throttle * 0.09, now, 0.06);
  const sn = clamp((plane.airspeedMs - 20) / 85, 0, 1);
  wF.frequency.setTargetAtTime(280 + sn * 950, now, 0.08); wG.gain.setTargetAtTime(0.04 + sn * 0.14, now, 0.08);
  const tr = clamp(tether.tensionRatio, 0, 1.25);
  cO.frequency.setTargetAtTime(135 + tr * 460 + (tether.anchor.active ? 110 : 0), now, 0.04);
  cG.gain.setTargetAtTime(tether.isSlack ? 0.004 : 0.025 + tr * 0.12, now, 0.05);
  if (Math.abs(tether.reelRate) > 1.2) { rAcc += dt * (8 + Math.abs(tether.reelRate) * 0.9); if (rAcc >= 1) { rAcc = 0; playTone(tether.reelRate < 0 ? 880 : 540, 260, 0.028, 0.075, 'square'); } }
  if (sim.events.snap) playTone(145 + sim.events.snap.ratio * 85, 34, 0.24, clamp(0.45 * sim.events.snap.ratio, 0.12, 0.55), 'triangle');
  if (sim.events.anchorLatched) playTone(380, 740, 0.18, 0.22, 'triangle');
  if (sim.events.anchorReleased) playTone(680, 260, 0.16, 0.18, 'sawtooth');
  if (sim.events.gateCleared) { playTone(523, 784, 0.24, 0.22, 'sine'); setTimeout(() => playTone(784, 1046, 0.26, 0.2, 'triangle'), 95); }
  if (sim.events.landed) playTone(440, 880, 0.4, 0.24, 'triangle');
  if (sim.events.crashed) playTone(210, 32, 0.26, 0.5, 'triangle');
 }
 function setMuted(n) { muted = Boolean(n); if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.04); return muted; }
 return { unlock: ensureStarted, update, setMuted, isMuted: () => muted };
}
