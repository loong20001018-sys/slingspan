// Multi-segment tension-colored catenary cable, swing trail arc, pylon wrap flare, gyro-drogue silhouette & precession vector.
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
   segLine(ctx, seg.a, seg.b, tensionRatioToColor(tether.trail[i].tensionRatio), ff * 0.72, Math.max(2, f * 10.5));
   segLine(ctx, seg.a, seg.b, '#fff', ff * 0.82, Math.max(0.8, f * 2.8));
  }
  ctx.restore();
 }
 ctx.save(); ctx.lineCap = 'round';
 for (let i = 0; i < nodes.length - 1; i++) {
  const seg = projectWorldSegmentClipped(cam, nodes[i], nodes[i + 1]);
  if (!seg) continue;
  const col = tensionRatioToColor((nodes[i].tensionRatio + nodes[i + 1].tensionRatio) * 0.5);
  const bw = clamp((seg.a.scale + seg.b.scale) * 0.145, 3.6, 7.2);
  segLine(ctx, seg.a, seg.b, col, 0.36, bw * 2.9);
  segLine(ctx, seg.a, seg.b, col, 0.98, bw * 1.32);
  segLine(ctx, seg.a, seg.b, '#fff9eb', 0.78, Math.max(1.4, bw * 0.44));
 }
 ctx.restore();
 if (tether.anchor.active) {
  const ap = projectPoint(cam, tether.anchor.collarPos);
  if (ap.visible) {
   const r = clamp(ap.scale * 3, 10, 32) * 1.9, fl = ctx.createRadialGradient(ap.sx, ap.sy, 2, ap.sx, ap.sy, r);
   fl.addColorStop(0, 'rgba(255,255,255,0.92)'); fl.addColorStop(0.4, 'rgba(255,165,48,0.75)'); fl.addColorStop(0.75, 'rgba(255,45,70,0.34)'); fl.addColorStop(1, 'rgba(255,45,70,0)');
   ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(ap.sx, ap.sy, r, 0, P2); ctx.fill();
  }
 }
 const dp = projectPoint(cam, tether.droguePos);
 if (!dp.visible) return;
 const r = clamp(dp.scale * cfg.radiusM * 1.08, 11, 23), liveCol = tensionRatioToColor(tether.tensionRatio);
 const haloR = r * (1.42 + tether.snapPulse * 0.45), glow = ctx.createRadialGradient(dp.sx, dp.sy, r * 0.3, dp.sx, dp.sy, haloR);
 glow.addColorStop(0, cfg.glowColor); glow.addColorStop(0.5, liveCol); glow.addColorStop(1, 'rgba(0,0,0,0)');
 ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(dp.sx, dp.sy, haloR, 0, P2); ctx.fill(); ctx.restore();
 const gyro = tether.gyro;
 if (gyro && gyro.precessionMagN > 420) {
  const pt = projectPoint(cam, addScaled3(tether.droguePos, gyro.precessionDir, 4.5 + clamp(gyro.precessionMagN / 2600, 0, 1) * 5.5));
  if (pt.visible) {
   const dx = pt.sx - dp.sx, dy = pt.sy - dp.sy, pl = Math.hypot(dx, dy);
   if (pl > 8) {
    const ux = dx / pl, uy = dy / pl, px = -uy, py = ux, ln = clamp(pl, 26, 54), ex = dp.sx + ux * ln, ey = dp.sy + uy * ln;
    ctx.save(); ctx.strokeStyle = '#d382ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dp.sx, dp.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#d382ff'; ctx.beginPath(); ctx.moveTo(ex + ux * 4, ey + uy * 4); ctx.lineTo(ex - ux * 9 + px * 5, ey - uy * 9 + py * 5); ctx.lineTo(ex - ux * 9 - px * 5, ey - uy * 9 - py * 5); ctx.closePath(); ctx.fill(); ctx.restore();
   }
  }
 }
 ctx.save(); ctx.translate(dp.sx, dp.sy); ctx.rotate(tether.drogueSpinRad);
 const style = cfg.ringStyle || 'fins', fc = style === 'turb' ? 6 : style === 'tri' ? 3 : 4, outR = style === 'tri' ? r * 1.65 : r * 1.52;
 for (let k = 0; k < fc; k++) {
  const a = (k * P2) / fc, p = a + Math.PI * 0.5, ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p);
  ctx.fillStyle = k % 2 === 0 ? (cfg.finColor || '#e6eff8') : cfg.glowColor; ctx.strokeStyle = '#101a26'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ca * r * 0.42 + cp * r * 0.24, sa * r * 0.42 + sp * r * 0.24); ctx.lineTo(ca * outR + cp * r * 0.11, sa * outR + sp * r * 0.11);
  ctx.lineTo(ca * outR - cp * r * 0.11, sa * outR - sp * r * 0.11); ctx.lineTo(ca * r * 0.42 - cp * r * 0.24, sa * r * 0.42 - sp * r * 0.24);
  ctx.closePath(); ctx.fill(); ctx.stroke();
 }
 if (style === 'hex') {
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.strokeStyle = '#121d2b'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = liveCol; ctx.lineWidth = 2.4; ctx.stroke();
 } else {
  ctx.strokeStyle = '#121d2b'; ctx.lineWidth = Math.max(4.4, r * 0.34); ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, P2); ctx.stroke();
  ctx.strokeStyle = liveCol; ctx.lineWidth = Math.max(2.3, r * 0.17); ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, P2); ctx.stroke();
  if (style === 'dual' || style === 'bell') { ctx.strokeStyle = cfg.glowColor; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 0, r * 1.24, 0, P2); ctx.stroke(); }
 }
 ctx.fillStyle = '#1f2f42'; ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, P2); ctx.fill();
 ctx.strokeStyle = '#dce9f7'; ctx.lineWidth = 1.5; ctx.stroke();
 ctx.fillStyle = cfg.coreColor; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, P2); ctx.fill();
 ctx.restore();
 if (tether.snapPulse > 0.08) { ctx.save(); ctx.strokeStyle = '#ff485e'; ctx.globalAlpha = tether.snapPulse * 0.85; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.arc(dp.sx, dp.sy, r * (1.5 + (1 - tether.snapPulse) * 2.8), 0, P2); ctx.stroke(); ctx.restore(); }
 if (timeSec >= 0 && tether.whipBoostMetric > 0.45) { ctx.save(); ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#fff5d4'; ctx.textAlign = 'center'; ctx.fillText('WHIP!', dp.sx, dp.sy - r * 1.75); ctx.restore(); }
}
