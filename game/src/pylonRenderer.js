// 3D sky-pylon lattice tower renderer with illuminated anchor collars, beacon beams, and lock rings.
import { projectPoint, projectWorldSegmentClipped } from './cameraMath.js';
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
export function renderPylons(ctx, cam, pylonField, tether, timeSec) {
 const list = pylonField.pylons.map((p, idx) => ({ p, idx, d: (projectPoint(cam, p.collarPos).visible ? projectPoint(cam, p.collarPos).cz : 99999) }));
 list.sort((a, b) => b.d - a.d);
 for (const { p, idx } of list) {
  const act = !pylonField.allCleared && idx === pylonField.activeIndex, anc = tether.anchor.active && tether.anchor.pylonIndex === idx;
  const top = p.collarPos, base = { x: p.x, y: p.baseY - 2, z: p.z }, tp = projectPoint(cam, top), bp = projectPoint(cam, base);
  for (let b = 0; b < 4; b++) {
   const f0 = b / 4, f1 = (b + 1) / 4, y0 = base.y + (top.y - base.y) * f0, y1 = base.y + (top.y - base.y) * f1;
   const r0 = 7.5 * (1 - f0 * 0.52), r1 = 7.5 * (1 - f1 * 0.52), col = b % 2 === 0 ? '#e85838' : '#e6edf4';
   for (let c = 0; c < 4; c++) {
    const [x0, z0] = CORNERS[c], [x1, z1] = CORNERS[(c + 1) % 4];
    const leg = projectWorldSegmentClipped(cam, { x: p.x + x0 * r0, y: y0, z: p.z + z0 * r0 }, { x: p.x + x0 * r1, y: y1, z: p.z + z0 * r1 });
    if (leg) { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.4, Math.min(4.2, leg.a.scale * 0.65)); ctx.beginPath(); ctx.moveTo(leg.a.sx, leg.a.sy); ctx.lineTo(leg.b.sx, leg.b.sy); ctx.stroke(); }
    const br = projectWorldSegmentClipped(cam, { x: p.x + x0 * r0, y: y0, z: p.z + z0 * r0 }, { x: p.x + x1 * r1, y: y1, z: p.z + z1 * r1 });
    if (br && br.a.cz < 950) { ctx.strokeStyle = 'rgba(214,226,238,0.52)'; ctx.lineWidth = Math.max(0.8, Math.min(2, br.a.scale * 0.28)); ctx.beginPath(); ctx.moveTo(br.a.sx, br.a.sy); ctx.lineTo(br.b.sx, br.b.sy); ctx.stroke(); }
   }
  }
  if (!tp.visible || tp.cz > 1900) continue;
  const cr = Math.max(6, Math.min(46, tp.scale * 6.5)), acc = anc ? '#ff3d56' : p.cleared ? '#3dff9a' : act ? '#ffae2b' : '#49c8ff';
  const hr = cr * (anc ? 2.4 : act ? 1.9 : 1.25) * (1 + 0.14 * Math.sin(timeSec * (anc ? 12 : 4.5) + idx));
  const hl = ctx.createRadialGradient(tp.sx, tp.sy, cr * 0.2, tp.sx, tp.sy, hr);
  hl.addColorStop(0, anc ? 'rgba(255,72,92,0.85)' : act ? 'rgba(255,174,43,0.72)' : 'rgba(73,200,255,0.42)'); hl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(tp.sx, tp.sy, hr, 0, Math.PI * 2); ctx.fill();
  const rr = anc ? 11.5 : 8.5; ctx.beginPath(); let st = false;
  for (let k = 0; k <= 16; k++) {
   const a = (k / 16) * Math.PI * 2, pr = projectPoint(cam, { x: top.x + Math.cos(a) * rr, y: top.y, z: top.z + Math.sin(a) * rr });
   if (!pr.visible) continue; if (!st) { ctx.moveTo(pr.sx, pr.sy); st = true; } else ctx.lineTo(pr.sx, pr.sy);
  }
  ctx.strokeStyle = acc; ctx.lineWidth = Math.max(2, Math.min(5, tp.scale * 0.7)); ctx.stroke();
  if (act || anc) {
   const bt = projectPoint(cam, { x: top.x, y: top.y + 85, z: top.z });
   if (bt.visible) {
    const bg = ctx.createLinearGradient(tp.sx, tp.sy, bt.sx, bt.sy);
    bg.addColorStop(0, anc ? 'rgba(255,68,94,0.55)' : 'rgba(255,186,56,0.48)'); bg.addColorStop(1, 'rgba(255,186,56,0)');
    ctx.strokeStyle = bg; ctx.lineWidth = Math.max(3, cr * 0.5); ctx.beginPath(); ctx.moveTo(tp.sx, tp.sy); ctx.lineTo(bt.sx, bt.sy); ctx.stroke();
   }
  }
  ctx.fillStyle = '#1b2633'; ctx.beginPath(); ctx.arc(tp.sx, tp.sy, cr * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = acc; ctx.lineWidth = 2.2; ctx.stroke();
  if (tp.cz < 1150 && (act || anc || tp.cz < 580)) {
   const tag = anc ? `P${p.id} LOCKED` : p.cleared ? `P${p.id} ✓` : act ? `▶ P${p.id}` : `P${p.id}`;
   ctx.font = 'bold 13px monospace'; const tw = ctx.measureText(tag).width + 12, tx = tp.sx - tw * 0.5, ty = tp.sy - cr - 22;
   ctx.fillStyle = 'rgba(9,17,28,0.82)'; ctx.fillRect(tx, ty, tw, 18); ctx.strokeStyle = acc; ctx.lineWidth = 1.2; ctx.strokeRect(tx, ty, tw, 18);
   ctx.fillStyle = '#f5f9ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, tp.sx, ty + 9.5);
  }
  if (bp.visible && bp.cz < 320) { ctx.fillStyle = 'rgba(15,22,28,0.32)'; ctx.beginPath(); ctx.ellipse(bp.sx, bp.sy, cr * 1.1, cr * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
 }
}
