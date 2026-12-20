// 3D sky-pylon lattice tower renderer with illuminated anchor collars, beacon beams, and lock rings.
import { projectPoint, projectWorldSegmentClipped } from './cameraMath.js';
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
export function renderPylons(ctx, cam, pylonField, tether, timeSec) {
 const list = pylonField.pylons.map((p, idx) => {
  const pr = projectPoint(cam, p.collarPos);
  return { p, idx, depth: pr.visible ? pr.cz : 99999 };
 });
 list.sort((a, b) => b.depth - a.depth);
 for (const { p, idx } of list) {
  const isActive = !pylonField.allCleared && idx === pylonField.activeIndex;
  const isAnchored = tether.anchor.active && tether.anchor.pylonIndex === idx;
  const topPos = p.collarPos;
  const basePos = { x: p.x, y: p.baseY - 2, z: p.z };
  const topPr = projectPoint(cam, topPos);
  const basePr = projectPoint(cam, basePos);
  for (let b = 0; b < 4; b++) {
   const f0 = b / 4, f1 = (b + 1) / 4;
   const y0 = basePos.y + (topPos.y - basePos.y) * f0;
   const y1 = basePos.y + (topPos.y - basePos.y) * f1;
   const r0 = 7.5 * (1 - f0 * 0.52), r1 = 7.5 * (1 - f1 * 0.52);
   const legCol = b % 2 === 0 ? '#e85838' : '#e6edf4';
   for (let c = 0; c < 4; c++) {
    const [sx0, sz0] = CORNERS[c], [sx1, sz1] = CORNERS[(c + 1) % 4];
    const segLeg = projectWorldSegmentClipped(cam, { x: p.x + sx0 * r0, y: y0, z: p.z + sz0 * r0 }, { x: p.x + sx0 * r1, y: y1, z: p.z + sz0 * r1 });
    if (segLeg) {
     ctx.strokeStyle = legCol;
     ctx.lineWidth = Math.max(1.4, Math.min(4.2, segLeg.a.scale * 0.65));
     ctx.beginPath(); ctx.moveTo(segLeg.a.sx, segLeg.a.sy); ctx.lineTo(segLeg.b.sx, segLeg.b.sy); ctx.stroke();
    }
    const segBrace = projectWorldSegmentClipped(cam, { x: p.x + sx0 * r0, y: y0, z: p.z + sz0 * r0 }, { x: p.x + sx1 * r1, y: y1, z: p.z + sz1 * r1 });
    if (segBrace && segBrace.a.cz < 950) {
     ctx.strokeStyle = 'rgba(214,226,238,0.52)';
     ctx.lineWidth = Math.max(0.8, Math.min(2.0, segBrace.a.scale * 0.28));
     ctx.beginPath(); ctx.moveTo(segBrace.a.sx, segBrace.a.sy); ctx.lineTo(segBrace.b.sx, segBrace.b.sy); ctx.stroke();
    }
   }
  }
  if (!topPr.visible || topPr.cz > 1900) continue;
  const collarRad = Math.max(6, Math.min(46, topPr.scale * 6.5));
  const accent = isAnchored ? '#ff3d56' : p.cleared ? '#3dff9a' : isActive ? '#ffae2b' : '#49c8ff';
  const pulse = 1 + 0.14 * Math.sin(timeSec * (isAnchored ? 12 : 4.5) + idx);
  const haloRad = collarRad * (isAnchored ? 2.4 : isActive ? 1.9 : 1.25) * pulse;
  const halo = ctx.createRadialGradient(topPr.sx, topPr.sy, collarRad * 0.2, topPr.sx, topPr.sy, haloRad);
  halo.addColorStop(0, isAnchored ? 'rgba(255,72,92,0.85)' : isActive ? 'rgba(255,174,43,0.72)' : 'rgba(73,200,255,0.42)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(topPr.sx, topPr.sy, haloRad, 0, Math.PI * 2); ctx.fill();
  const ringR = isAnchored ? 11.5 : 8.5;
  ctx.beginPath();
  let started = false;
  for (let k = 0; k <= 16; k++) {
   const ang = (k / 16) * Math.PI * 2;
   const pr = projectPoint(cam, { x: topPos.x + Math.cos(ang) * ringR, y: topPos.y, z: topPos.z + Math.sin(ang) * ringR });
   if (!pr.visible) continue;
   if (!started) { ctx.moveTo(pr.sx, pr.sy); started = true; } else ctx.lineTo(pr.sx, pr.sy);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(2, Math.min(5, topPr.scale * 0.7));
  ctx.stroke();
  if (isActive || isAnchored) {
   const beamTop = projectPoint(cam, { x: topPos.x, y: topPos.y + 85, z: topPos.z });
   if (beamTop.visible) {
    const bg = ctx.createLinearGradient(topPr.sx, topPr.sy, beamTop.sx, beamTop.sy);
    bg.addColorStop(0, isAnchored ? 'rgba(255,68,94,0.55)' : 'rgba(255,186,56,0.48)');
    bg.addColorStop(1, 'rgba(255,186,56,0)');
    ctx.strokeStyle = bg; ctx.lineWidth = Math.max(3, collarRad * 0.5);
    ctx.beginPath(); ctx.moveTo(topPr.sx, topPr.sy); ctx.lineTo(beamTop.sx, beamTop.sy); ctx.stroke();
   }
  }
  ctx.fillStyle = '#1b2633';
  ctx.beginPath(); ctx.arc(topPr.sx, topPr.sy, collarRad * 0.52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2.2; ctx.stroke();
  if (topPr.cz < 1150 && (isActive || isAnchored || topPr.cz < 580)) {
   const tag = isAnchored ? `P${p.id} LOCKED` : p.cleared ? `P${p.id} ✓` : isActive ? `▶ P${p.id}` : `P${p.id}`;
   ctx.font = 'bold 13px monospace';
   const tw = ctx.measureText(tag).width + 12, tx = topPr.sx - tw * 0.5, ty = topPr.sy - collarRad - 22;
   ctx.fillStyle = 'rgba(9,17,28,0.82)'; ctx.fillRect(tx, ty, tw, 18);
   ctx.strokeStyle = accent; ctx.lineWidth = 1.2; ctx.strokeRect(tx, ty, tw, 18);
   ctx.fillStyle = '#f5f9ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
   ctx.fillText(tag, topPr.sx, ty + 9.5);
  }
  if (basePr.visible && basePr.cz < 320) {
   ctx.fillStyle = 'rgba(15,22,28,0.32)';
   ctx.beginPath(); ctx.ellipse(basePr.sx, basePr.sy, collarRad * 1.1, collarRad * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  }
 }
}
