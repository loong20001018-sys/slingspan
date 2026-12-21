// Hero 3/4-depth 3D aircraft renderer: bold silhouette, beveled fuselage, distinct wing/tail configs, canopy, prop blur, tail pull arrow.
import { projectPoint } from './cameraMath.js';
import { tensionRatioToColor } from './physicsConstants.js';
import { addScaled3, clamp, dot3, localToWorld, norm3 } from './vec3.js';
export const AIRCRAFT_RENDER_SCALE = 3.05;
function scH(lx, ly, lz, hz) { const s = AIRCRAFT_RENDER_SCALE; return [lx * s, -0.35 + (ly + 0.35) * s, hz + (lz - hz) * s]; }
function mkFace(cam, o, b, hz, pts, fill, stroke = 'rgba(10,18,30,0.86)', lw = 1.65) {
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
 const topL = clamp(0.66 + dot3(b.up, sun) * 0.34, 0.48, 1), rDot = dot3(b.right, sun);
 const topC = topL > 0.70 ? '#fffdf8' : af.primaryColor, wTop = topL > 0.64 ? '#eef4fa' : '#cfdbe8', acc = af.accentColor;
 const faces = [], push = (pts, fill, st, lw) => { const f = mkFace(cam, o, b, hz, pts, fill, st, lw); if (f) faces.push(f); };
 for (const s of [-1, 1]) {
  const zL = 1.78 * cs, zT = -1.12 * cs, zTL = -0.15 * cs, zTT = -1.45 * cs;
  push([[s * 0.72, -0.06, zL], [s * hs, 0.46, zTL], [s * hs, 0.42, zTT], [s * 0.72, -0.1, zT]], '#4d6178');
  push([[s * 0.7, 0.08, zL], [s * hs, 0.56, zTL], [s * hs, 0.5, zTT], [s * 0.7, 0.02, zT]], wTop);
  push([[s * 0.72, 0.12, zL], [s * hs, 0.59, zTL], [s * hs, 0.55, zTL - 0.34], [s * 0.72, 0.1, zL - 0.52]], topC, null);
  push([[s * hs * 0.52, 0.3, 0.66 * cs], [s * hs * 0.95, 0.53, zTL], [s * hs * 0.95, 0.49, zTT + 0.08], [s * hs * 0.52, 0.26, zT - 0.12]], acc, 'rgba(10,18,30,0.65)', 1.2);
  push([[s * hs * 0.32, 0.16, -0.82 * cs], [s * hs * 0.88, 0.46, -1.06 * cs], [s * hs * 0.88, 0.44, zTT + 0.02], [s * hs * 0.32, 0.14, zT - 0.08]], '#1e2c3d', null);
  const lit = s > 0 ? rDot >= 0 : rDot < 0;
  push([[s * 0.54, 0.72, 2.58], [s * 0.82, 0.24, 2.58], [s * 0.4, 0.18, hz + 0.15], [s * 0.28, 0.58, hz + 0.15]], lit ? '#f6f9fc' : '#8ea6be');
  push([[s * 0.82, 0.24, 2.58], [s * 0.66, -0.62, 2.58], [s * 0.34, -0.36, hz + 0.15], [s * 0.4, 0.18, hz + 0.15]], lit ? '#c0d1e3' : '#586d85');
  push([[s * 0.83, 0.24, 2.52], [s * 0.8, -0.06, 2.52], [s * 0.41, -0.04, hz + 0.3], [s * 0.42, 0.18, hz + 0.3]], acc, null);
  push([[s * 0.54, 0.72, 2.58], [s * 0.82, 0.24, 2.58], [s * 0.46, 0.08, 4.04], [s * 0.36, 0.38, 4.04]], acc);
  push([[s * 0.82, 0.24, 2.58], [s * 0.66, -0.62, 2.58], [s * 0.36, -0.38, 4.04], [s * 0.46, 0.08, 4.04]], '#202d3d');
  push([[s * 0.5, 0.72, 1.72], [s * 0.38, 1.38, 0.52], [s * 0.28, 0.64, -1.28], [s * 0.42, 0.66, 0.45]], '#1a6894', '#a8f2ff', 1.3);
 }
 push([[-0.54, 0.72, 2.58], [0.54, 0.72, 2.58], [0.28, 0.58, hz + 0.15], [-0.28, 0.58, hz + 0.15]], topC);
 push([[-0.66, -0.62, 2.58], [0.66, -0.62, 2.58], [0.34, -0.36, hz + 0.15], [-0.34, -0.36, hz + 0.15]], af.bellyColor || '#334457');
 push([[-0.54, 0.72, 2.58], [0.54, 0.72, 2.58], [0.36, 0.38, 4.04], [-0.36, 0.38, 4.04]], acc);
 push([[-0.66, -0.62, 2.58], [0.66, -0.62, 2.58], [0.36, -0.38, 4.04], [-0.36, -0.38, 4.04]], '#182330');
 push([[-0.5, 0.72, 1.72], [0.5, 0.72, 1.72], [0.38, 1.38, 0.52], [-0.38, 1.38, 0.52]], '#2c8cc0', '#cbf6ff', 1.5);
 push([[-0.38, 1.38, 0.52], [0.38, 1.38, 0.52], [0.28, 0.64, -1.28], [-0.28, 0.64, -1.28]], '#134e70', '#92e8ff', 1.3);
 const tail = af.tailType || 'conv';
 if (tail === 'vtail') {
  for (const s of [-1, 1]) {
   push([[s * 0.24, 0.44, hz + 1.65], [s * 2.18, 2.1, hz + 0.22], [s * 2.18, 1.96, hz - 0.36], [s * 0.22, 0.36, hz - 0.12]], acc, '#0d1622', 1.6);
   push([[s * 0.55, 0.7, hz + 1.3], [s * 1.65, 1.65, hz + 0.38], [s * 1.65, 1.56, hz + 0.04], [s * 0.55, 0.64, hz + 0.35]], topC, null);
  }
 } else {
  const hy = tail === 'ttail' ? 2.4 : 0.26;
  for (const s of [-1, 1]) {
   push([[s * 0.22, hy, hz + 1.48], [s * 2.5, hy + 0.1, hz + 0.34], [s * 2.5, hy + 0.06, hz - 0.28], [s * 0.2, hy - 0.04, hz + 0.04]], topC);
   push([[s * 1.45, hy + 0.06, hz + 0.78], [s * 2.46, hy + 0.1, hz + 0.34], [s * 2.46, hy + 0.06, hz - 0.26], [s * 1.45, hy + 0.02, hz - 0.12]], acc, null);
  }
  if (tail === 'twin') {
   for (const s of [-1, 1]) push([[s * 2.38, 0.28, hz + 1.15], [s * 2.38, 2.1, hz + 0.25], [s * 2.38, 1.96, hz - 0.35], [s * 2.38, 0.2, hz - 0.25]], acc, '#0d1622', 1.5);
  } else {
   push([[0, 0.5, hz + 1.68], [0, 2.75, hz + 0.18], [0, 2.55, hz - 0.42], [0, 0.32, hz - 0.14]], acc, '#0d1622', 1.65);
   push([[0, 0.6, hz + 1.32], [0, 1.96, hz + 0.44], [0, 1.86, hz + 0.1], [0, 0.48, hz + 0.56]], topC, null);
  }
 }
 faces.sort((a, c) => c.depth - a.depth);
 for (const f of faces) {
  ctx.beginPath(); ctx.moveTo(f.proj[0].sx, f.proj[0].sy);
  for (let i = 1; i < f.proj.length; i++) ctx.lineTo(f.proj[i].sx, f.proj[i].sy);
  ctx.closePath(); ctx.fillStyle = f.fill; ctx.fill();
  if (f.stroke) { ctx.strokeStyle = f.stroke; ctx.lineWidth = f.lw; ctx.stroke(); }
 }
 const [nx, ny, nz] = scH(0, 0, 4.24, hz), nPr = projectPoint(cam, localToWorld(o, b, nx, ny, nz));
 if (nPr.visible) {
  const pr = clamp(nPr.scale * 1.48 * AIRCRAFT_RENDER_SCALE, 11, 60);
  ctx.save(); ctx.translate(nPr.sx, nPr.sy);
  ctx.fillStyle = 'rgba(235,247,255,0.26)'; ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 3; k++) { const a = pl.propAngle + (k * Math.PI * 2) / 3; ctx.strokeStyle = 'rgba(255,255,255,0.84)'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * pr, Math.sin(a) * pr); ctx.stroke(); }
  ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(0, 0, Math.max(4.5, pr * 0.22), 0, Math.PI * 2); ctx.fill(); ctx.restore();
 }
 for (const [s, col] of [[-1, '#ff3d52'], [1, '#32ff8a']]) {
  const [wx, wy, wz] = scH(s * hs, 0.56, -0.75 * cs, hz), tip = projectPoint(cam, localToWorld(o, b, wx, wy, wz));
  if (tip.visible) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tip.sx, tip.sy, clamp(tip.scale * 0.62, 3.8, 8.5), 0, Math.PI * 2); ctx.fill(); }
 }
 const hp = projectPoint(cam, pl.hitchWorldPos);
 if (hp.visible) {
  const tr = sim.tether.tensionRatio, col = tensionRatioToColor(tr);
  ctx.fillStyle = '#0e1724'; ctx.beginPath(); ctx.arc(hp.sx, hp.sy, clamp(hp.scale * 0.84, 6, 12), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  const tp = projectPoint(cam, addScaled3(pl.hitchWorldPos, sim.tether.hitchPullDir, 3.8 + clamp(tr, 0.15, 1.25) * 7.2));
  if (tp.visible) {
   const dx = tp.sx - hp.sx, dy = tp.sy - hp.sy, ln = Math.hypot(dx, dy);
   if (ln > 6) {
    const ux = dx / ln, uy = dy / ln, px = -uy, py = ux, cl = clamp(ln, 40, 92), ex = hp.sx + ux * cl, ey = hp.sy + uy * cl;
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(8,14,24,0.88)'; ctx.lineWidth = 9.2; ctx.beginPath(); ctx.moveTo(hp.sx, hp.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(hp.sx, hp.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ex + ux * 6, ey + uy * 6); ctx.lineTo(ex - ux * 13 + px * 8, ey - uy * 13 + py * 8); ctx.lineTo(ex - ux * 13 - px * 8, ey - uy * 13 - py * 8); ctx.closePath(); ctx.fill();
    const tStr = `${(sim.tether.tensionN / 1000).toFixed(1)}kN`; ctx.shadowBlur = 0; ctx.font = 'bold 13px monospace';
    const lx = ex + px * 20, ly = ey + py * 15, tw = ctx.measureText(tStr).width + 10;
    ctx.fillStyle = 'rgba(8,14,24,0.92)'; ctx.fillRect(lx - tw * 0.5, ly - 10, tw, 20);
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.strokeRect(lx - tw * 0.5, ly - 10, tw, 20);
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tStr, lx, ly); ctx.restore();
   }
  }
 }
}
