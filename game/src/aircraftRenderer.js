// Hero-scale 3D banked aircraft renderer + tail tension pull arrow.
import { projectPoint } from './cameraMath.js';
import { tensionRatioToColor } from './physicsConstants.js';
import { addScaled3, clamp, dot3, localToWorld, norm3 } from './vec3.js';
export const AIRCRAFT_RENDER_SCALE = 2.55;
function scaleFromHitch(lx, ly, lz, hz) {
 const s = AIRCRAFT_RENDER_SCALE;
 return [lx * s, -0.35 + (ly + 0.35) * s, hz + (lz - hz) * s];
}
function makeFace(cam, o, b, hz, pts, fill, stroke = 'rgba(12,20,32,0.68)', lw = 1.3) {
 const proj = [];
 let sumCz = 0;
 for (let i = 0; i < pts.length; i++) {
  const [sx, sy, sz] = scaleFromHitch(pts[i][0], pts[i][1], pts[i][2], hz);
  const pr = projectPoint(cam, localToWorld(o, b, sx, sy, sz));
  if (!pr.visible) return null;
  proj.push(pr); sumCz += pr.cz;
 }
 return { proj, depth: sumCz / proj.length, fill, stroke, lw };
}
export function renderAircraft(ctx, cam, sim) {
 const plane = sim.plane, af = sim.rigSpec.airframe, o = plane.pos, b = plane.basis;
 const hs = af.wingSpanM * 0.5, hz = -af.hitchOffsetM;
 const sun = norm3(sim.rigSpec.wind.sunDir, { x: 0.42, y: 0.34, z: 0.84 });
 const topLit = clamp(0.62 + dot3(b.up, sun) * 0.38, 0.42, 1.0);
 const sideLit = clamp(0.58 + Math.abs(dot3(b.right, sun)) * 0.38, 0.42, 1.0);
 const pri = topLit > 0.7 ? '#f4f8fd' : af.primaryColor;
 const wCol = topLit > 0.65 ? '#dce6f2' : '#bccad8';
 const sCol = sideLit > 0.7 ? '#cfdce8' : '#a7b8ca';
 const acc = af.accentColor;
 const faces = [];
 const push = (pts, fill, stroke, lw) => { const f = makeFace(cam, o, b, hz, pts, fill, stroke, lw); if (f) faces.push(f); };
 for (const s of [-1, 1]) {
  push([[s * 0.62, 0.02, 1.75], [s * hs, 0.54, -0.15], [s * hs, 0.48, -1.42], [s * 0.62, -0.02, -1.05]], wCol);
  push([[s * 0.65, 0.06, 1.75], [s * hs, 0.56, -0.15], [s * hs, 0.52, -0.45], [s * 0.65, 0.04, 1.25]], pri, null);
  push([[s * hs * 0.56, 0.28, 0.62], [s * hs * 0.94, 0.50, -0.14], [s * hs * 0.94, 0.46, -1.32], [s * hs * 0.56, 0.24, -1.16]], acc, 'rgba(14,22,34,0.45)', 1.0);
  push([[s * hs * 0.34, 0.14, -0.82], [s * hs * 0.88, 0.44, -1.05], [s * hs * 0.88, 0.42, -1.40], [s * hs * 0.34, 0.12, -1.12]], '#2a394b', null);
  push([[s * 0.22, 0.14, hz + 1.55], [s * 2.45, 0.24, hz + 0.36], [s * 2.45, 0.20, hz - 0.24], [s * 0.20, 0.10, hz + 0.08]], pri);
  push([[s * 1.45, 0.19, hz + 0.82], [s * 2.42, 0.24, hz + 0.36], [s * 2.42, 0.20, hz - 0.22], [s * 1.45, 0.16, hz - 0.08]], acc, null);
  push([[s * 0.64, 0.48, 2.55], [s * 0.64, -0.48, 2.55], [s * 0.28, -0.26, hz + 0.12], [s * 0.28, 0.36, hz + 0.12]], sCol);
  push([[s * 0.65, 0.10, 2.48], [s * 0.65, -0.10, 2.48], [s * 0.30, -0.02, hz + 0.35], [s * 0.30, 0.12, hz + 0.35]], acc, null);
 }
 push([[-0.64, 0.48, 2.55], [0.64, 0.48, 2.55], [0.28, 0.36, hz + 0.12], [-0.28, 0.36, hz + 0.12]], pri);
 push([[-0.64, -0.48, 2.55], [0.64, -0.48, 2.55], [0.28, -0.26, hz + 0.12], [-0.28, -0.26, hz + 0.12]], '#39485a');
 push([[-0.64, 0.48, 2.55], [0.64, 0.48, 2.55], [0.34, 0.26, 3.92], [-0.34, 0.26, 3.92]], acc);
 push([[-0.64, -0.48, 2.55], [0.64, -0.48, 2.55], [0.34, -0.26, 3.92], [-0.34, -0.26, 3.92]], '#1f2a37');
 push([[-0.48, 0.48, 1.65], [0.48, 0.48, 1.65], [0.38, 1.02, 0.48], [-0.38, 1.02, 0.48]], '#216c94', '#a3f0ff', 1.3);
 push([[-0.38, 1.02, 0.48], [0.38, 1.02, 0.48], [0.28, 0.44, -1.25], [-0.28, 0.44, -1.25]], '#103d58', '#7ad9f5', 1.2);
 push([[0, 0.32, hz + 1.62], [0, 2.38, hz + 0.20], [0, 2.22, hz - 0.38], [0, 0.18, hz - 0.14]], acc, '#101a26', 1.4);
 push([[0, 0.40, hz + 1.32], [0, 1.65, hz + 0.46], [0, 1.56, hz + 0.14], [0, 0.32, hz + 0.56]], pri, null);
 faces.sort((a, c) => c.depth - a.depth);
 for (const f of faces) {
  ctx.beginPath();
  ctx.moveTo(f.proj[0].sx, f.proj[0].sy);
  for (let i = 1; i < f.proj.length; i++) ctx.lineTo(f.proj[i].sx, f.proj[i].sy);
  ctx.closePath();
  ctx.fillStyle = f.fill; ctx.fill();
  if (f.stroke) { ctx.strokeStyle = f.stroke; ctx.lineWidth = f.lw; ctx.stroke(); }
 }
 const [nx, ny, nz] = scaleFromHitch(0, 0, 4.12, hz);
 const nosePr = projectPoint(cam, localToWorld(o, b, nx, ny, nz));
 if (nosePr.visible) {
  const pr = clamp(nosePr.scale * 1.48 * AIRCRAFT_RENDER_SCALE, 10, 52);
  ctx.save(); ctx.translate(nosePr.sx, nosePr.sy);
  ctx.fillStyle = 'rgba(215,236,255,0.24)'; ctx.strokeStyle = 'rgba(235,246,255,0.65)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 3; k++) {
   const a = plane.propAngle + (k * Math.PI * 2) / 3;
   ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 3;
   ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * pr, Math.sin(a) * pr); ctx.stroke();
  }
  ctx.fillStyle = '#ff6d2b'; ctx.beginPath(); ctx.arc(0, 0, Math.max(4, pr * 0.22), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
 }
 for (const [s, col] of [[-1, '#ff4455'], [1, '#38ff8c']]) {
  const [wx, wy, wz] = scaleFromHitch(s * hs, 0.50, -0.72, hz);
  const tip = projectPoint(cam, localToWorld(o, b, wx, wy, wz));
  if (tip.visible) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tip.sx, tip.sy, clamp(tip.scale * 0.55, 3.2, 7.5), 0, Math.PI * 2); ctx.fill(); }
 }
 const hitchPr = projectPoint(cam, plane.hitchWorldPos);
 if (hitchPr.visible) {
  const tRatio = sim.tether.tensionRatio, col = tensionRatioToColor(tRatio);
  ctx.fillStyle = '#121c29'; ctx.beginPath(); ctx.arc(hitchPr.sx, hitchPr.sy, clamp(hitchPr.scale * 0.72, 5, 10), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
  const tipPr = projectPoint(cam, addScaled3(plane.hitchWorldPos, sim.tether.hitchPullDir, 3.5 + clamp(tRatio, 0.15, 1.25) * 6.8));
  if (tipPr.visible) {
   const dx = tipPr.sx - hitchPr.sx, dy = tipPr.sy - hitchPr.sy, pl = Math.hypot(dx, dy);
   if (pl > 6) {
    const ux = dx / pl, uy = dy / pl, px = -uy, py = ux, len = clamp(pl, 34, 86);
    const ex = hitchPr.sx + ux * len, ey = hitchPr.sy + uy * len;
    ctx.save();
    ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(hitchPr.sx, hitchPr.sy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(ex + ux * 5, ey + uy * 5);
    ctx.lineTo(ex - ux * 12 + px * 7, ey - uy * 12 + py * 7);
    ctx.lineTo(ex - ux * 12 - px * 7, ey - uy * 12 - py * 7);
    ctx.closePath(); ctx.fill();
    const txt = `${(sim.tether.tensionN / 1000).toFixed(1)}kN`;
    ctx.shadowBlur = 0; ctx.font = 'bold 12px monospace';
    const lx = ex + px * 18, ly = ey + py * 14, tw = ctx.measureText(txt).width + 8;
    ctx.fillStyle = 'rgba(10,16,26,0.88)'; ctx.fillRect(lx - tw * 0.5, ly - 9, tw, 18);
    ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.strokeRect(lx - tw * 0.5, ly - 9, tw, 18);
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, lx, ly);
    ctx.restore();
   }
  }
 }
}
