// Multi-segment tension-colored catenary cable, swing trail arc, pylon wrap flare, and mechanical gyro-drogue.
import { projectPoint, projectWorldSegmentClipped } from './cameraMath.js';
import { tensionRatioToColor } from './physicsConstants.js';
import { clamp } from './vec3.js';
export function renderCableAndDrogue(ctx, cam, sim, timeSec) {
 const { tether } = sim, cfg = sim.rigSpec.drogue, nodes = tether.nodes;
 if (tether.trail.length > 2) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 1; i < tether.trail.length; i++) {
   const seg = projectWorldSegmentClipped(cam, tether.trail[i - 1], tether.trail[i]);
   if (!seg) continue;
   const f = i / tether.trail.length;
   ctx.globalAlpha = f * f * 0.68; ctx.strokeStyle = tensionRatioToColor(tether.trail[i].tensionRatio); ctx.lineWidth = Math.max(1.8, f * 10);
   ctx.beginPath(); ctx.moveTo(seg.a.sx, seg.a.sy); ctx.lineTo(seg.b.sx, seg.b.sy); ctx.stroke();
   ctx.globalAlpha = f * f * 0.78; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(0.8, f * 2.6);
   ctx.beginPath(); ctx.moveTo(seg.a.sx, seg.a.sy); ctx.lineTo(seg.b.sx, seg.b.sy); ctx.stroke();
  }
  ctx.restore();
 }
 ctx.save(); ctx.lineCap = 'round';
 for (let i = 0; i < nodes.length - 1; i++) {
  const seg = projectWorldSegmentClipped(cam, nodes[i], nodes[i + 1]);
  if (!seg) continue;
  const col = tensionRatioToColor((nodes[i].tensionRatio + nodes[i + 1].tensionRatio) * 0.5);
  const bw = clamp((seg.a.scale + seg.b.scale) * 0.135, 3.4, 6.8);
  for (const [style, alpha, lw] of [[col, 0.34, bw * 2.9], [col, 0.98, bw * 1.28], ['#fff9eb', 0.75, Math.max(1.3, bw * 0.42)]]) {
   ctx.strokeStyle = style; ctx.globalAlpha = alpha; ctx.lineWidth = lw;
   ctx.beginPath(); ctx.moveTo(seg.a.sx, seg.a.sy); ctx.lineTo(seg.b.sx, seg.b.sy); ctx.stroke();
  }
 }
 ctx.restore();
 if (tether.anchor.active) {
  const ap = projectPoint(cam, tether.anchor.collarPos);
  if (ap.visible) {
   const r = clamp(ap.scale * 3.0, 10, 32);
   const fl = ctx.createRadialGradient(ap.sx, ap.sy, 2, ap.sx, ap.sy, r * 1.9);
   fl.addColorStop(0, 'rgba(255,255,255,0.92)'); fl.addColorStop(0.4, 'rgba(255,165,48,0.75)');
   fl.addColorStop(0.75, 'rgba(255,45,70,0.34)'); fl.addColorStop(1, 'rgba(255,45,70,0)');
   ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(ap.sx, ap.sy, r * 1.9, 0, Math.PI * 2); ctx.fill();
  }
 }
 const dp = projectPoint(cam, tether.droguePos);
 if (dp.visible) {
  const r = clamp(dp.scale * cfg.radiusM * 1.05, 10, 22);
  const liveCol = tensionRatioToColor(tether.tensionRatio);
  const haloR = r * (1.48 + tether.snapPulse * 0.45);
  const glow = ctx.createRadialGradient(dp.sx, dp.sy, r * 0.3, dp.sx, dp.sy, haloR);
  glow.addColorStop(0, cfg.glowColor); glow.addColorStop(0.5, liveCol); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = 0.56; ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(dp.sx, dp.sy, haloR, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(dp.sx, dp.sy); ctx.rotate(tether.drogueSpinRad);
  for (let k = 0; k < 4; k++) {
   const a = (k * Math.PI) / 2, p = a + Math.PI * 0.5;
   const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p);
   ctx.fillStyle = k % 2 === 0 ? '#e6eff8' : cfg.glowColor; ctx.strokeStyle = '#101a26'; ctx.lineWidth = 1.4;
   ctx.beginPath();
   ctx.moveTo(ca * r * 0.42 + cp * r * 0.24, sa * r * 0.42 + sp * r * 0.24);
   ctx.lineTo(ca * r * 1.52 + cp * r * 0.11, sa * r * 1.52 + sp * r * 0.11);
   ctx.lineTo(ca * r * 1.52 - cp * r * 0.11, sa * r * 1.52 - sp * r * 0.11);
   ctx.lineTo(ca * r * 0.42 - cp * r * 0.24, sa * r * 0.42 - sp * r * 0.24);
   ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = '#121d2b'; ctx.lineWidth = Math.max(4.2, r * 0.34);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = liveCol; ctx.lineWidth = Math.max(2.2, r * 0.17);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#1f2f42'; ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dce9f7'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = cfg.coreColor; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (tether.snapPulse > 0.08) {
   ctx.save(); ctx.strokeStyle = '#ff485e'; ctx.globalAlpha = tether.snapPulse * 0.85; ctx.lineWidth = 2.8;
   ctx.beginPath(); ctx.arc(dp.sx, dp.sy, r * (1.5 + (1 - tether.snapPulse) * 2.8), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (timeSec >= 0 && tether.whipBoostMetric > 0.45) {
   ctx.save(); ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#fff5d4'; ctx.textAlign = 'center';
   ctx.fillText('WHIP!', dp.sx, dp.sy - r * 1.75); ctx.restore();
  }
 }
}
