// Top-right tactical valley minimap: runway, curving river, sky-pylon chain, aircraft, and tethered drogue.
import { RUNWAY_CENTER_X, RUNWAY_END_Z, RUNWAY_START_Z, tensionRatioToColor } from './physicsConstants.js';
import { riverCenterX } from './terrainHeight.js';
import { clamp } from './vec3.js';
export function renderMinimap(ctx, width, sim) {
 const size = 166, x0 = width - size - 20, y0 = 16;
 ctx.save();
 ctx.fillStyle = 'rgba(7,15,26,0.84)';
 ctx.beginPath(); ctx.roundRect(x0, y0, size, size, 10); ctx.fill();
 ctx.strokeStyle = 'rgba(84,186,255,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
 ctx.beginPath(); ctx.roundRect(x0 + 4, y0 + 4, size - 8, size - 8, 7); ctx.clip();
 const mapX = (wx) => x0 + size * 0.5 + (wx / 880) * (size - 18);
 const mapY = (wz) => y0 + size - 14 - ((wz + 760) / 1820) * (size - 28);
 ctx.strokeStyle = 'rgba(38,128,206,0.52)'; ctx.lineWidth = 5; ctx.beginPath();
 for (let z = -760; z <= 1040; z += 60) {
  if (z === -760) ctx.moveTo(mapX(riverCenterX(z)), mapY(z));
  else ctx.lineTo(mapX(riverCenterX(z)), mapY(z));
 }
 ctx.stroke();
 const rwX = mapX(RUNWAY_CENTER_X), rwY0 = mapY(RUNWAY_END_Z), rwY1 = mapY(RUNWAY_START_Z);
 ctx.fillStyle = sim.pylons.allCleared ? '#3dff9a' : '#dce6f2';
 ctx.fillRect(rwX - 4, rwY0, 8, Math.max(10, rwY1 - rwY0));
 ctx.strokeStyle = '#14202e'; ctx.lineWidth = 1; ctx.strokeRect(rwX - 4, rwY0, 8, Math.max(10, rwY1 - rwY0));
 const pylons = sim.pylons.pylons;
 ctx.strokeStyle = 'rgba(255,188,86,0.42)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.beginPath();
 for (let i = 0; i < pylons.length; i++) {
  if (i === 0) ctx.moveTo(mapX(pylons[i].x), mapY(pylons[i].z));
  else ctx.lineTo(mapX(pylons[i].x), mapY(pylons[i].z));
 }
 ctx.lineTo(rwX, (rwY0 + rwY1) * 0.5); ctx.stroke(); ctx.setLineDash([]);
 for (let i = 0; i < pylons.length; i++) {
  const p = pylons[i], px = mapX(p.x), py = mapY(p.z);
  const isAct = !sim.pylons.allCleared && i === sim.pylons.activeIndex;
  const isAnc = sim.tether.anchor.active && sim.tether.anchor.pylonIndex === i;
  ctx.fillStyle = isAnc ? '#ff344d' : p.cleared ? '#3dff9a' : isAct ? '#ffae2b' : '#58b8e8';
  ctx.beginPath(); ctx.arc(px, py, isAct || isAnc ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  if (isAct || isAnc) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); }
 }
 const tCol = tensionRatioToColor(sim.tether.tensionRatio);
 const pX = clamp(mapX(sim.plane.pos.x), x0 + 10, x0 + size - 10), pY = clamp(mapY(sim.plane.pos.z), y0 + 10, y0 + size - 10);
 const dX = clamp(mapX(sim.tether.droguePos.x), x0 + 10, x0 + size - 10), dY = clamp(mapY(sim.tether.droguePos.z), y0 + 10, y0 + size - 10);
 ctx.strokeStyle = tCol; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(pX, pY);
 if (sim.tether.anchor.active) ctx.lineTo(mapX(sim.tether.anchor.collarPos.x), mapY(sim.tether.anchor.collarPos.z));
 ctx.lineTo(dX, dY); ctx.stroke();
 ctx.fillStyle = tCol; ctx.beginPath(); ctx.arc(dX, dY, 3.2, 0, Math.PI * 2); ctx.fill();
 ctx.save(); ctx.translate(pX, pY); ctx.rotate(sim.plane.yaw);
 ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
 ctx.restore();
 ctx.fillStyle = 'rgba(7,15,26,0.72)'; ctx.fillRect(x0 + 4, y0 + 4, size - 8, 17);
 ctx.fillStyle = '#7cc8ff'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
 ctx.fillText('VALLEY RADAR', x0 + 10, y0 + 13);
 const wSpd = Math.round(Math.hypot(sim.rigSpec.wind.baseWindVec.x, sim.rigSpec.wind.baseWindVec.z));
 ctx.fillStyle = '#ffbe55'; ctx.textAlign = 'right'; ctx.fillText(`W ${wSpd}m/s`, x0 + size - 10, y0 + 13);
 ctx.restore();
}
