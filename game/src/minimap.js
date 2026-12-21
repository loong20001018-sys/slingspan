// Top-right tactical valley minimap: runway, curving course river, sky-pylon chain, aircraft, and drogue.
import { RUNWAY_CENTER_X, RUNWAY_END_Z, RUNWAY_START_Z, tensionRatioToColor } from './physicsConstants.js';
import { riverCenterX } from './terrainHeight.js';
import { clamp } from './vec3.js';
export function renderMinimap(ctx, width, sim) {
 const sz = 166, x0 = width - sz - 20, y0 = 14;
 const mX = (wx) => x0 + sz * 0.5 + (wx / 880) * (sz - 18), mY = (wz) => y0 + sz - 14 - ((wz + 760) / 1820) * (sz - 28);
 ctx.save();
 ctx.fillStyle = 'rgba(7,15,26,0.84)'; ctx.beginPath(); ctx.roundRect(x0, y0, sz, sz, 10); ctx.fill();
 ctx.strokeStyle = 'rgba(84,186,255,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
 ctx.beginPath(); ctx.roundRect(x0 + 4, y0 + 4, sz - 8, sz - 8, 7); ctx.clip();
 const tc = sim.rigSpec.course.terrain;
 ctx.strokeStyle = 'rgba(52,168,228,0.62)'; ctx.lineWidth = 5; ctx.beginPath();
 for (let z = -760; z <= 1040; z += 60) { if (z === -760) ctx.moveTo(mX(riverCenterX(z, tc)), mY(z)); else ctx.lineTo(mX(riverCenterX(z, tc)), mY(z)); }
 ctx.stroke();
 const rwX = mX(RUNWAY_CENTER_X), rwY0 = mY(RUNWAY_END_Z), rwY1 = mY(RUNWAY_START_Z);
 ctx.fillStyle = sim.pylons.allCleared ? '#3dff9a' : '#dce6f2'; ctx.fillRect(rwX - 4, rwY0, 8, Math.max(10, rwY1 - rwY0));
 ctx.strokeStyle = '#14202e'; ctx.lineWidth = 1; ctx.strokeRect(rwX - 4, rwY0, 8, Math.max(10, rwY1 - rwY0));
 const pys = sim.pylons.pylons;
 ctx.strokeStyle = 'rgba(255,188,86,0.42)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.beginPath();
 for (let i = 0; i < pys.length; i++) { if (i === 0) ctx.moveTo(mX(pys[i].x), mY(pys[i].z)); else ctx.lineTo(mX(pys[i].x), mY(pys[i].z)); }
 ctx.lineTo(rwX, (rwY0 + rwY1) * 0.5); ctx.stroke(); ctx.setLineDash([]);
 for (let i = 0; i < pys.length; i++) {
  const p = pys[i], act = !sim.pylons.allCleared && i === sim.pylons.activeIndex, anc = sim.tether.anchor.active && sim.tether.anchor.pylonIndex === i;
  ctx.fillStyle = anc ? '#ff344d' : p.cleared ? '#3dff9a' : act ? '#ffae2b' : '#58b8e8';
  ctx.beginPath(); ctx.arc(mX(p.x), mY(p.z), act || anc ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  if (act || anc) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); }
 }
 const tCol = tensionRatioToColor(sim.tether.tensionRatio);
 const pX = clamp(mX(sim.plane.pos.x), x0 + 10, x0 + sz - 10), pY = clamp(mY(sim.plane.pos.z), y0 + 10, y0 + sz - 10);
 const dX = clamp(mX(sim.tether.droguePos.x), x0 + 10, x0 + sz - 10), dY = clamp(mY(sim.tether.droguePos.z), y0 + 10, y0 + sz - 10);
 ctx.strokeStyle = tCol; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(pX, pY);
 if (sim.tether.anchor.active) ctx.lineTo(mX(sim.tether.anchor.collarPos.x), mY(sim.tether.anchor.collarPos.z));
 ctx.lineTo(dX, dY); ctx.stroke();
 ctx.fillStyle = tCol; ctx.beginPath(); ctx.arc(dX, dY, 3.2, 0, Math.PI * 2); ctx.fill();
 ctx.save(); ctx.translate(pX, pY); ctx.rotate(sim.plane.yaw);
 ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill(); ctx.restore();
 ctx.fillStyle = 'rgba(7,15,26,0.74)'; ctx.fillRect(x0 + 4, y0 + 4, sz - 8, 17);
 ctx.fillStyle = '#7cc8ff'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
 ctx.fillText(sim.rigSpec.course.name.slice(0, 12), x0 + 10, y0 + 13);
 ctx.fillStyle = '#ffbe55'; ctx.textAlign = 'right';
 ctx.fillText(`W ${Math.round(Math.hypot(sim.rigSpec.wind.baseWindVec.x, sim.rigSpec.wind.baseWindVec.z))}m/s`, x0 + sz - 10, y0 + 13);
 ctx.restore();
}
