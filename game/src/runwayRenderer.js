// 3D projected valley airfield runway with asphalt deck, piano keys, dashed centerline, and PAPI lights.
import { projectPoint, projectWorldSegmentClipped } from './cameraMath.js';
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_END_Z, RUNWAY_HALF_WIDTH, RUNWAY_START_Z } from './physicsConstants.js';
function drawQuad(ctx, cam, pts, fill) {
 const proj = [];
 for (let i = 0; i < pts.length; i++) {
  const pr = projectPoint(cam, pts[i]);
  if (!pr.visible) return;
  proj.push(pr);
 }
 ctx.beginPath();
 ctx.moveTo(proj[0].sx, proj[0].sy);
 for (let i = 1; i < proj.length; i++) ctx.lineTo(proj[i].sx, proj[i].sy);
 ctx.closePath();
 ctx.fillStyle = fill;
 ctx.fill();
}
export function renderRunway(ctx, cam, timeSec, landingReady) {
 const y = RUNWAY_ELEVATION + 0.35, hw = RUNWAY_HALF_WIDTH, cx = RUNWAY_CENTER_X;
 const z0 = RUNWAY_START_Z, z1 = RUNWAY_END_Z, strips = 12, dz = (z1 - z0) / strips;
 for (let i = strips - 1; i >= 0; i--) {
  const za = z0 + i * dz, zb = za + dz;
  drawQuad(ctx, cam, [
   { x: cx - hw - 7, y: y - 0.1, z: za }, { x: cx + hw + 7, y: y - 0.1, z: za },
   { x: cx + hw + 7, y: y - 0.1, z: zb }, { x: cx - hw - 7, y: y - 0.1, z: zb },
  ], '#465249');
  drawQuad(ctx, cam, [
   { x: cx - hw, y, z: za }, { x: cx + hw, y, z: za },
   { x: cx + hw, y, z: zb }, { x: cx - hw, y, z: zb },
  ], i % 2 === 0 ? '#232933' : '#2a313d');
 }
 for (const side of [-1, 1]) {
  const ex = cx + side * (hw - 2.2);
  for (let i = 0; i < strips; i++) {
   const seg = projectWorldSegmentClipped(cam, { x: ex, y: y + 0.15, z: z0 + i * dz }, { x: ex, y: y + 0.15, z: z0 + (i + 1) * dz });
   if (!seg) continue;
   ctx.strokeStyle = 'rgba(244,248,255,0.92)';
   ctx.lineWidth = Math.max(1.4, Math.min(3.5, seg.a.scale * 0.55));
   ctx.beginPath(); ctx.moveTo(seg.a.sx, seg.a.sy); ctx.lineTo(seg.b.sx, seg.b.sy); ctx.stroke();
  }
 }
 for (const endZ of [z0 + 10, z1 - 36]) {
  for (let k = -3; k <= 3; k++) {
   if (k === 0) continue;
   const kx = cx + k * 5.2;
   drawQuad(ctx, cam, [
    { x: kx - 1.4, y: y + 0.18, z: endZ }, { x: kx + 1.4, y: y + 0.18, z: endZ },
    { x: kx + 1.4, y: y + 0.18, z: endZ + 24 }, { x: kx - 1.4, y: y + 0.18, z: endZ + 24 },
   ], '#f4f7fb');
  }
 }
 for (let z = z0 + 52; z < z1 - 56; z += 44) {
  drawQuad(ctx, cam, [
   { x: cx - 1.5, y: y + 0.18, z }, { x: cx + 1.5, y: y + 0.18, z },
   { x: cx + 1.5, y: y + 0.18, z: z + 24 }, { x: cx - 1.5, y: y + 0.18, z: z + 24 },
  ], '#fff4cc');
 }
 const pulseIdx = Math.floor(timeSec * 8) % 6;
 for (let i = 0; i < 6; i++) {
  const pr = projectPoint(cam, { x: cx, y: y + 1.2, z: z0 - 20 - i * 26 });
  if (!pr.visible) continue;
  const isFlash = i === 5 - pulseIdx;
  ctx.fillStyle = isFlash ? '#ffffff' : landingReady ? '#38ff9c' : '#ffbe44';
  ctx.beginPath(); ctx.arc(pr.sx, pr.sy, Math.max(2.2, Math.min(8, pr.scale * (isFlash ? 1.8 : 1.0))), 0, Math.PI * 2); ctx.fill();
 }
 for (let z = z0; z <= z1; z += 75) {
  for (const side of [-1, 1]) {
   const pr = projectPoint(cam, { x: cx + side * (hw + 2.5), y: y + 1.1, z });
   if (!pr.visible || pr.cz > 1650) continue;
   ctx.fillStyle = (z === z0 || z >= z1 - 20) ? '#3dff9a' : '#ffd770';
   ctx.beginPath(); ctx.arc(pr.sx, pr.sy, Math.max(1.8, Math.min(5.5, pr.scale * 1.15)), 0, Math.PI * 2); ctx.fill();
  }
 }
 const tx = cx + hw + 38, tz = (z0 + z1) * 0.5;
 const base = projectPoint(cam, { x: tx, y, z: tz }), top = projectPoint(cam, { x: tx, y: y + 26, z: tz });
 if (base.visible && top.visible && base.cz < 1500) {
  const bw = Math.max(4, top.scale * 5.2);
  ctx.fillStyle = '#dde5ee'; ctx.fillRect(top.sx - bw * 0.42, top.sy, bw * 0.84, base.sy - top.sy);
  ctx.fillStyle = '#1c3b52'; ctx.fillRect(top.sx - bw * 0.68, top.sy - bw * 0.45, bw * 1.36, bw * 0.52);
  ctx.fillStyle = '#ff5a36'; ctx.beginPath(); ctx.arc(top.sx, top.sy - bw * 0.62, Math.max(2, bw * 0.16), 0, Math.PI * 2); ctx.fill();
 }
}
