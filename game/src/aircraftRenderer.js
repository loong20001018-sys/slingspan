// Hero 3/4-depth 3D aircraft renderer: beveled fuselage, distinct wing/tail configs, canopy, prop blur, tail pull arrow.
import { projectPoint } from './cameraMath.js';
import { tensionRatioToColor } from './physicsConstants.js';
import { addScaled3, clamp, dot3, localToWorld, norm3 } from './vec3.js';
export const AIRCRAFT_RENDER_SCALE = 2.75;
function scH(lx, ly, lz, hz) { const s = AIRCRAFT_RENDER_SCALE; return [lx * s, -0.35 + (ly + 0.35) * s, hz + (lz - hz) * s]; }
function mkFace(cam, o, b, hz, pts, fill, stroke = 'rgba(14,22,34,0.72)', lw = 1.35) {
 const proj = []; let sum = 0;
 for (let i = 0; i < pts.length; i++) {
  const [sx, sy, sz] = scH(pts[i][0], pts[i][1], pts[i][2], hz), pr = projectPoint(cam, localToWorld(o, b, sx, sy, sz));
  if (!pr.visible) return null; proj.push(pr); sum += pr.cz;
 }
 return { proj, depth: sum / proj.length, fill, stroke, lw };
}
export function renderAircraft(ctx, cam, sim) {
 const pl = sim.plane, af = sim.rigSpec.airframe, o = pl.pos, b = pl.basis, hs = af.wingSpanM * 0.5, cs = af.chordScale || 1, hz = -af.hitchOffsetM;
 const sun = norm3(sim.rigSpec.course.palette.sunDir, { x: 0.46, y: 0.34, z: 0.82 });
 const topL = clamp(0.65 + dot3(b.up, sun) * 0.35, 0.45, 1), rDot = dot3(b.right, sun);
 const topC = topL > 0.72 ? '#fff' : af.primaryColor, wTop = topL > 0.66 ? '#e6eef7' : '#c6d4e3', acc = af.accentColor;
 const faces = [], push = (pts, fill, st, lw) => { const f = mkFace(cam, o, b, hz, pts, fill, st, lw); if (f) faces.push(f); };
 for (const s of [-1, 1]) {
  const zL = 1.78 * cs, zT = -1.12 * cs, zTL = -0.15 * cs, zTT = -1.45 * cs;
  push([[s * 0.72, -0.06, zL], [s * hs, 0.46, zTL], [s * hs, 0.42, zTT], [s * 0.72, -0.1, zT]], '#5c7088');
  push([[s * 0.7, 0.08, zL], [s * hs, 0.56, zTL], [s * hs, 0.5, zTT], [s * 0.7, 0.02, zT]], wTop);
  push([[s * 0.72, 0.11, zL], [s * hs, 0.58, zTL], [s * hs, 0.54, zTL - 0.32], [s * 0.72, 0.09, zL - 0.48]], topC, null);
  push([[s * hs * 0.54, 0.3, 0.64 * cs], [s * hs * 0.94, 0.52, zTL], [s * hs * 0.94, 0.48, zTT + 0.08], [s * hs * 0.54, 0.26, zT - 0.12]], acc, 'rgba(14,22,34,0.48)', 1);
  push([[s * hs * 0.32, 0.16, -0.82 * cs], [s * hs * 0.88, 0.46, -1.06 * cs], [s * hs * 0.88, 0.44, zTT + 0.02], [s * hs * 0.32, 0.14, zT - 0.08]], '#263547', null);
  const lit = s > 0 ? rDot >= 0 : rDot < 0;
  push([[s * 0.52, 0.68, 2.58], [s * 0.78, 0.22, 2.58], [s * 0.38, 0.16, hz + 0.15], [s * 0.26, 0.54, hz + 0.15]], lit ? '#eef4fa' : '#9eb2c7');
  push([[s * 0.78, 0.22, 2.58], [s * 0.64, -0.58, 2.58], [s * 0.32, -0.34, hz + 0.15], [s * 0.38, 0.16, hz + 0.15]], lit ? '#bdcde0' : '#6c8096');
  push([[s * 0.79, 0.22, 2.52], [s * 0.76, -0.06, 2.52], [s * 0.39, -0.04, hz + 0.3], [s * 0.4, 0.16, hz + 0.3]], acc, null);
  push([[s * 0.52, 0.68, 2.58], [s * 0.78, 0.22, 2.58], [s * 0.44, 0.08, 4.02], [s * 0.34, 0.36, 4.02]], acc);
  push([[s * 0.78, 0.22, 2.58], [s * 0.64, -0.58, 2.58], [s * 0.34, -0.36, 4.02], [s * 0.44, 0.08, 4.02]], '#263445');
  push([[s * 0.48, 0.68, 1.72], [s * 0.36, 1.32, 0.52], [s * 0.28, 0.6, -1.28], [s * 0.4, 0.62, 0.45]], '#1a6188', '#9beaff', 1.1);
 }
 push([[-0.52, 0.68, 2.58], [0.52, 0.68, 2.58], [0.26, 0.54, hz + 0.15], [-0.26, 0.54, hz + 0.15]], topC);
 push([[-0.64, -0.58, 2.58], [0.64, -0.58, 2.58], [0.32, -0.34, hz + 0.15], [-0.32, -0.34, hz + 0.15]], af.bellyColor || '#3b4d61');
 push([[-0.52, 0.68, 2.58], [0.52, 0.68, 2.58], [0.34, 0.36, 4.02], [-0.34, 0.36, 4.02]], acc);
 push([[-0.64, -0.58, 2.58], [0.64, -0.58, 2.58], [0.34, -0.36, 4.02], [-0.34, -0.36, 4.02]], '#1e2a38');
 push([[-0.48, 0.68, 1.72], [0.48, 0.68, 1.72], [0.36, 1.32, 0.52], [-0.36, 1.32, 0.52]], '#2980ad', '#b8f3ff', 1.4);
 push([[-0.36, 1.32, 0.52], [0.36, 1.32, 0.52], [0.28, 0.6, -1.28], [-0.28, 0.6, -1.28]], '#134a6b', '#86e2ff', 1.2);
 const tail = af.tailType || 'conv';
 if (tail === 'vtail') {
  for (const s of [-1, 1]) {
   push([[s * 0.24, 0.42, hz + 1.65], [s * 2.15, 2.05, hz + 0.22], [s * 2.15, 1.92, hz - 0.36], [s * 0.22, 0.34, hz - 0.12]], acc, '#101a26', 1.4);
   push([[s * 0.55, 0.68, hz + 1.3], [s * 1.65, 1.62, hz + 0.38], [s * 1.65, 1.54, hz + 0.04], [s * 0.55, 0.62, hz + 0.35]], topC, null);
  }
 } else {
  const hy = tail === 'ttail' ? 2.35 : 0.24;
  for (const s of [-1, 1]) {
   push([[s * 0.22, hy, hz + 1.48], [s * 2.48, hy + 0.1, hz + 0.34], [s * 2.48, hy + 0.06, hz - 0.28], [s * 0.2, hy - 0.04, hz + 0.04]], topC);
   push([[s * 1.45, hy + 0.06, hz + 0.78], [s * 2.44, hy + 0.1, hz + 0.34], [s * 2.44, hy + 0.06, hz - 0.26], [s * 1.45, hy + 0.02, hz - 0.12]], acc, null);
  }
  if (tail === 'twin') {
   for (const s of [-1, 1]) push([[s * 2.35, 0.26, hz + 1.15], [s * 2.35, 2.05, hz + 0.25], [s * 2.35, 1.92, hz - 0.35], [s * 2.35, 0.18, hz - 0.25]], acc, '#101a26', 1.3);
  } else {
   push([[0, 0.48, hz + 1.68], [0, 2.68, hz + 0.18], [0, 2.5, hz - 0.42], [0, 0.3, hz - 0.14]], acc, '#101a26', 1.45);
   push([[0, 0.58, hz + 1.32], [0, 1.92, hz + 0.44], [0, 1.82, hz + 0.1], [0, 0.46, hz + 0.56]], topC, null);
  }
 }
 faces.sort((a, c) => c.depth - a.depth);
 for (const f of faces) {
  ctx.beginPath(); ctx.moveTo(f.proj[0].sx, f.proj[0].sy);
  for (let i = 1; i < f.proj.length; i++) ctx.lineTo(f.proj[i].sx, f.proj[i].sy);
  ctx.closePath(); ctx.fillStyle = f.fill; ctx.fill();
  if (f.stroke) { ctx.strokeStyle = f.stroke; ctx.lineWidth = f.lw; ctx.stroke(); }
 }
 const [nx, ny, nz] = scH(0, 0, 4.22, hz), nPr = projectPoint(cam, localToWorld(o, b, nx, ny, nz));
 if (nPr.visible) {
  const pr = clamp(nPr.scale * 1.48 * AIRCRAFT_RENDER_SCALE, 10, 56);
  ctx.save(); ctx.translate(nPr.sx, nPr.sy);
  ctx.fillStyle = 'rgba(225,242,255,0.24)'; ctx.strokeStyle = 'rgba(245,250,255,0.72)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 3; k++) { const a = pl.propAngle + (k * Math.PI * 2) / 3; ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * pr, Math.sin(a) * pr); ctx.stroke(); }
  ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(0, 0, Math.max(4, pr * 0.22), 0, Math.PI * 2); ctx.fill(); ctx.restore();
 }
 for (const [s, col] of [[-1, '#ff3d52'], [1, '#32ff8a']]) {
  const [wx, wy, wz] = scH(s * hs, 0.54, -0.75 * cs, hz), tip = projectPoint(cam, localToWorld(o, b, wx, wy, wz));
  if (tip.visible) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tip.sx, tip.sy, clamp(tip.scale * 0.58, 3.5, 8), 0, Math.PI * 2); ctx.fill(); }
 }
 const hp = projectPoint(cam, pl.hitchWorldPos);
 if (hp.visible) {
  const tr = sim.tether.tensionRatio, col = tensionRatioToColor(tr);
  ctx.fillStyle = '#121c29'; ctx.beginPath(); ctx.arc(hp.sx, hp.sy, clamp(hp.scale * 0.78, 5.5, 11), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
  const tp = projectPoint(cam, addScaled3(pl.hitchWorldPos, sim.tether.hitchPullDir, 3.6 + clamp(tr, 0.15, 1.25) * 6.8));
  if (tp.visible) {
   const dx = tp.sx - hp.sx, dy = tp.sy - hp.sy, ln = Math.hypot(dx, dy);
   if (ln > 6) {
    const ux = dx / ln, uy = dy / ln, px = -uy, py = ux, cl = clamp(ln, 36, 88), ex = hp.sx + ux * cl, ey = hp.sy + uy * cl;
    ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.lineWidth = 4.8;
    ctx.beginPath(); ctx.moveTo(hp.sx, hp.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ex + ux * 5, ey + uy * 5); ctx.lineTo(ex - ux * 12 + px * 7, ey - uy * 12 + py * 7); ctx.lineTo(ex - ux * 12 - px * 7, ey - uy * 12 - py * 7); ctx.closePath(); ctx.fill();
    const tStr = `${(sim.tether.tensionN / 1000).toFixed(1)}kN`; ctx.shadowBlur = 0; ctx.font = 'bold 12px monospace';
    const lx = ex + px * 18, ly = ey + py * 14, tw = ctx.measureText(tStr).width + 8;
    ctx.fillStyle = 'rgba(10,16,26,0.90)'; ctx.fillRect(lx - tw * 0.5, ly - 9, tw, 18);
    ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.strokeRect(lx - tw * 0.5, ly - 9, tw, 18);
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tStr, lx, ly); ctx.restore();
   }
  }
 }
}
