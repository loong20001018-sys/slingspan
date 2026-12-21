// High-contrast dark-cased catenary cable, swing trail arc, pylon flare, bold gyro-drogue silhouette & precession vector.
import { projectPoint, projectWorldSegmentClipped } from './cameraMath.js';
import { tensionRatioToColor } from './physicsConstants.js';
import { addScaled3, clamp } from './vec3.js';
const P2 = Math.PI * 2;
function segLine(ctx, a, b, col, alpha, lw) {
 ctx.strokeStyle = col; ctx.globalAlpha = alpha; ctx.lineWidth = lw;
 ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
}
export function renderCableAndDrogue(ctx, cam, sim, timeSec) {
 const { tether } = sim, cfg = sim.rigSpec.drogue, nodes = tether.nodes;
 if (tether.trail.length > 2) {
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 1; i < tether.trail.length; i++) {
   const seg = projectWorldSegmentClipped(cam, tether.trail[i - 1], tether.trail[i]);
   if (!seg) continue;
   const f = i / tether.trail.length, ff = f * f;
   segLine(ctx, seg.a, seg.b, 'rgba(10,18,30,0.55)', ff * 0.72, Math.max(4, f * 15));
   segLine(ctx, seg.a, seg.b, tensionRatioToColor(tether.trail[i].tensionRatio), ff * 0.86, Math.max(2.6, f * 11.5));
   segLine(ctx, seg.a, seg.b, '#fff', ff * 0.88, Math.max(1.0, f * 3.2));
  }
  ctx.restore();
 }
 ctx.save(); ctx.lineCap = 'round';
 for (let i = 0; i < nodes.length - 1; i++) {
  const seg = projectWorldSegmentClipped(cam, nodes[i], nodes[i + 1]);
  if (!seg) continue;
  const col = tensionRatioToColor((nodes[i].tensionRatio + nodes[i + 1].tensionRatio) * 0.5);
  const bw = clamp((seg.a.scale + seg.b.scale) * 0.165, 4.4, 8.4);
  segLine(ctx, seg.a, seg.b, col, 0.36, bw * 3.0);
  segLine(ctx, seg.a, seg.b, '#0b1422', 0.88, bw * 1.92);
  segLine(ctx, seg.a, seg.b, col, 1.0, bw * 1.32);
  segLine(ctx, seg.a, seg.b, '#fffdf5', 0.86, Math.max(1.6, bw * 0.44));
 }
 ctx.restore();
 if (tether.anchor.active) {
  const ap = projectPoint(cam, tether.anchor.collarPos);
  if (ap.visible) {
   const r = clamp(ap.scale * 3.2, 11, 34) * 1.9, fl = ctx.createRadialGradient(ap.sx, ap.sy, 2, ap.sx, ap.sy, r);
   fl.addColorStop(0, 'rgba(255,255,255,0.95)'); fl.addColorStop(0.4, 'rgba(255,165,48,0.82)'); fl.addColorStop(0.75, 'rgba(255,45,70,0.38)'); fl.addColorStop(1, 'rgba(255,45,70,0)');
   ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(ap.sx, ap.sy, r, 0, P2); ctx.fill();
  }
 }
 const dp = projectPoint(cam, tether.droguePos);
 if (!dp.visible) return;
 const r = clamp(dp.scale * cfg.radiusM * 1.24, 13, 27), liveCol = tensionRatioToColor(tether.tensionRatio);
 const haloR = r * (1.55 + tether.snapPulse * 0.45), glow = ctx.createRadialGradient(dp.sx, dp.sy, r * 0.3, dp.sx, dp.sy, haloR);
 glow.addColorStop(0, cfg.glowColor); glow.addColorStop(0.52, liveCol); glow.addColorStop(1, 'rgba(0,0,0,0)');
 ctx.save(); ctx.globalAlpha = 0.54; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(dp.sx, dp.sy, haloR, 0, P2); ctx.fill(); ctx.restore();
 const gyro = tether.gyro;
 if (gyro && gyro.precessionMagN > 420) {
  const pt = projectPoint(cam, addScaled3(tether.droguePos, gyro.precessionDir, 4.8 + clamp(gyro.precessionMagN / 2600, 0, 1) * 5.8));
  if (pt.visible) {
   const dx = pt.sx - dp.sx, dy = pt.sy - dp.sy, pl = Math.hypot(dx, dy);
   if (pl > 8) {
    const ux = dx / pl, uy = dy / pl, px = -uy, py = ux, ln = clamp(pl, 30, 58), ex = dp.sx + ux * ln, ey = dp.sy + uy * ln;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(10,16,28,0.85)'; ctx.lineWidth = 6.2; ctx.beginPath(); ctx.moveTo(dp.sx, dp.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = '#de8aff'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(dp.sx, dp.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#de8aff'; ctx.beginPath(); ctx.moveTo(ex + ux * 5, ey + uy * 5); ctx.lineTo(ex - ux * 10 + px * 6, ey - uy * 10 + py * 6); ctx.lineTo(ex - ux * 10 - px * 6, ey - uy * 10 - py * 6); ctx.closePath(); ctx.fill(); ctx.restore();
   }
  }
 }
 ctx.save(); ctx.translate(dp.sx, dp.sy); ctx.rotate(tether.drogueSpinRad);
 const style = cfg.ringStyle || 'fins', fc = style === 'turb' ? 6 : style === 'tri' ? 3 : 4, outR = style === 'tri' ? r * 1.68 : r * 1.54;
 for (let k = 0; k < fc; k++) {
  const a = (k * P2) / fc, p = a + Math.PI * 0.5, ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p);
  ctx.fillStyle = k % 2 === 0 ? (cfg.finColor || '#f2f7fc') : cfg.glowColor; ctx.strokeStyle = '#09111c'; ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(ca * r * 0.42 + cp * r * 0.25, sa * r * 0.42 + sp * r * 0.25); ctx.lineTo(ca * outR + cp * r * 0.12, sa * outR + sp * r * 0.12);
  ctx.lineTo(ca * outR - cp * r * 0.12, sa * outR - sp * r * 0.12); ctx.lineTo(ca * r * 0.42 - cp * r * 0.25, sa * r * 0.42 - sp * r * 0.25);
  ctx.closePath(); ctx.fill(); ctx.stroke();
 }
 if (style === 'hex') {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.strokeStyle = '#09111c'; ctx.lineWidth = 6.2; ctx.stroke(); ctx.strokeStyle = liveCol; ctx.lineWidth = 2.8; ctx.stroke();
 } else {
  ctx.strokeStyle = '#09111c'; ctx.lineWidth = Math.max(5.6, r * 0.38); ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, P2); ctx.stroke();
  ctx.strokeStyle = liveCol; ctx.lineWidth = Math.max(2.8, r * 0.19); ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, P2); ctx.stroke();
  if (style === 'dual' || style === 'bell') { ctx.strokeStyle = '#09111c'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, P2); ctx.stroke(); ctx.strokeStyle = cfg.glowColor; ctx.lineWidth = 1.9; ctx.stroke(); }
 }
 ctx.fillStyle = '#152436'; ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, P2); ctx.fill();
 ctx.strokeStyle = '#edf5ff'; ctx.lineWidth = 1.8; ctx.stroke();
 ctx.fillStyle = cfg.coreColor; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, P2); ctx.fill();
 ctx.restore();
 if (tether.snapPulse > 0.08) { ctx.save(); ctx.strokeStyle = '#ff485e'; ctx.globalAlpha = tether.snapPulse * 0.85; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dp.sx, dp.sy, r * (1.5 + (1 - tether.snapPulse) * 2.8), 0, P2); ctx.stroke(); ctx.restore(); }
 if (timeSec >= 0 && tether.whipBoostMetric > 0.45) { ctx.save(); ctx.font = 'bold 12px monospace'; ctx.fillStyle = '#09121e'; ctx.textAlign = 'center'; ctx.fillText('WHIP!', dp.sx + 1, dp.sy - r * 1.78 + 1); ctx.fillStyle = '#fff5cc'; ctx.fillText('WHIP!', dp.sx, dp.sy - r * 1.78); ctx.restore(); }
}
