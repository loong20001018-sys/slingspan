// 3D projected valley airfield runway: asphalt deck, piano keys, dashed centerline, and approach lights.
import { projectPoint, projectWorldSegmentClipped } from './cameraMath.js';
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_END_Z, RUNWAY_HALF_WIDTH, RUNWAY_START_Z } from './physicsConstants.js';
function quad(ctx, cam, pts, fill) {
 const pr = [];
 for (let i = 0; i < pts.length; i++) { const p = projectPoint(cam, pts[i]); if (!p.visible) return; pr.push(p); }
 ctx.beginPath(); ctx.moveTo(pr[0].sx, pr[0].sy);
 for (let i = 1; i < pr.length; i++) ctx.lineTo(pr[i].sx, pr[i].sy);
 ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function rectZ(ctx, cam, x0, x1, y, z0, z1, fill) {
 quad(ctx, cam, [{ x: x0, y, z: z0 }, { x: x1, y, z: z0 }, { x: x1, y, z: z1 }, { x: x0, y, z: z1 }], fill);
}
export function renderRunway(ctx, cam, timeSec, landingReady) {
 const y = RUNWAY_ELEVATION + 0.35, hw = RUNWAY_HALF_WIDTH, cx = RUNWAY_CENTER_X, z0 = RUNWAY_START_Z, z1 = RUNWAY_END_Z, st = 12, dz = (z1 - z0) / st;
 for (let i = st - 1; i >= 0; i--) {
  const za = z0 + i * dz, zb = za + dz;
  rectZ(ctx, cam, cx - hw - 7, cx + hw + 7, y - 0.1, za, zb, '#556558');
  rectZ(ctx, cam, cx - hw, cx + hw, y, za, zb, i % 2 === 0 ? '#242b36' : '#2c3442');
 }
 for (const s of [-1, 1]) {
  const ex = cx + s * (hw - 2.2);
  for (let i = 0; i < st; i++) {
   const seg = projectWorldSegmentClipped(cam, { x: ex, y: y + 0.15, z: z0 + i * dz }, { x: ex, y: y + 0.15, z: z0 + (i + 1) * dz });
   if (!seg) continue;
   ctx.strokeStyle = 'rgba(244,248,255,0.92)'; ctx.lineWidth = Math.max(1.4, Math.min(3.5, seg.a.scale * 0.55));
   ctx.beginPath(); ctx.moveTo(seg.a.sx, seg.a.sy); ctx.lineTo(seg.b.sx, seg.b.sy); ctx.stroke();
  }
 }
 for (const ez of [z0 + 10, z1 - 36]) for (let k = -3; k <= 3; k++) if (k) rectZ(ctx, cam, cx + k * 5.2 - 1.4, cx + k * 5.2 + 1.4, y + 0.18, ez, ez + 24, '#f4f7fb');
 for (let z = z0 + 52; z < z1 - 56; z += 44) rectZ(ctx, cam, cx - 1.5, cx + 1.5, y + 0.18, z, z + 24, '#fff4cc');
 const pIdx = Math.floor(timeSec * 8) % 6;
 for (let i = 0; i < 6; i++) {
  const pr = projectPoint(cam, { x: cx, y: y + 1.2, z: z0 - 20 - i * 26 }); if (!pr.visible) continue;
  const fl = i === 5 - pIdx;
  ctx.fillStyle = fl ? '#fff' : landingReady ? '#38ff9c' : '#ffbe44';
  ctx.beginPath(); ctx.arc(pr.sx, pr.sy, Math.max(2.2, Math.min(8, pr.scale * (fl ? 1.8 : 1))), 0, Math.PI * 2); ctx.fill();
 }
 for (let z = z0; z <= z1; z += 75) for (const s of [-1, 1]) {
  const pr = projectPoint(cam, { x: cx + s * (hw + 2.5), y: y + 1.1, z }); if (!pr.visible || pr.cz > 1650) continue;
  ctx.fillStyle = (z === z0 || z >= z1 - 20) ? '#3dff9a' : '#ffd770';
  ctx.beginPath(); ctx.arc(pr.sx, pr.sy, Math.max(1.8, Math.min(5.5, pr.scale * 1.15)), 0, Math.PI * 2); ctx.fill();
 }
 const tx = cx + hw + 38, tz = (z0 + z1) * 0.5, bs = projectPoint(cam, { x: tx, y, z: tz }), tp = projectPoint(cam, { x: tx, y: y + 26, z: tz });
 if (bs.visible && tp.visible && bs.cz < 1500) {
  const bw = Math.max(4, tp.scale * 5.2);
  ctx.fillStyle = '#dde5ee'; ctx.fillRect(tp.sx - bw * 0.42, tp.sy, bw * 0.84, bs.sy - tp.sy);
  ctx.fillStyle = '#1c3b52'; ctx.fillRect(tp.sx - bw * 0.68, tp.sy - bw * 0.45, bw * 1.36, bw * 0.52);
  ctx.fillStyle = '#ff5a36'; ctx.beginPath(); ctx.arc(tp.sx, tp.sy - bw * 0.62, Math.max(2, bw * 0.16), 0, Math.PI * 2); ctx.fill();
 }
}
