// Aviation HUD overlay: SPD / ALT / HDG readouts, compass tape, active pylon/runway objective pill,
// runway chevron, and live status alerts with non-overlapping safe margins.
import { projectPoint } from './cameraMath.js';
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_START_Z } from './physicsConstants.js';
import { getActivePylon } from './pylonField.js';
function drawGlassBox(ctx, x, y, w, h, border = 'rgba(92,186,255,0.55)') {
 ctx.save();
 ctx.fillStyle = 'rgba(8,16,28,0.80)';
 ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
 ctx.strokeStyle = border; ctx.lineWidth = 1.6; ctx.stroke();
 ctx.restore();
}
export function renderHudTelemetry(ctx, cam, sim, options = {}) {
 const { width } = cam, { plane, tether } = sim;
 const speedKt = Math.round(plane.airspeedMs * 1.94384);
 const altM = Math.max(0, Math.round(plane.pos.y));
 const hdgDeg = ((Math.round((plane.yaw * 180) / Math.PI) % 360) + 360) % 360;
 const hdgStr = String(hdgDeg).padStart(3, '0');
 drawGlassBox(ctx, 20, 14, 152, 70, 'rgba(78,208,255,0.65)');
 ctx.textBaseline = 'top'; ctx.textAlign = 'left';
 ctx.fillStyle = '#7ad4ff'; ctx.font = 'bold 12px monospace'; ctx.fillText('SPD  KT', 32, 22);
 ctx.fillStyle = '#f4f9ff'; ctx.font = 'bold 34px monospace'; ctx.fillText(String(speedKt).padStart(3, '0'), 32, 38);
 ctx.fillStyle = '#9bb6cf'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'right';
 ctx.fillText(`${Math.round(plane.airspeedMs)} m/s`, 160, 62);
 drawGlassBox(ctx, 184, 14, 156, 70, 'rgba(78,208,255,0.65)');
 ctx.textAlign = 'left';
 ctx.fillStyle = '#7ad4ff'; ctx.font = 'bold 12px monospace'; ctx.fillText('ALT  M', 196, 22);
 ctx.fillStyle = sim.warnings.terrain ? '#ff465a' : '#f4f9ff'; ctx.font = 'bold 34px monospace';
 ctx.fillText(String(altM).padStart(3, '0'), 196, 38);
 const vsi = Math.round(plane.vel.y);
 ctx.fillStyle = vsi >= 0 ? '#5bffab' : '#ffad5c'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'right';
 ctx.fillText(`${vsi >= 0 ? '+' : ''}${vsi} m/s`, 328, 62);
 const hdgBoxW = 356, hdgBoxX = Math.round(width * 0.5 - hdgBoxW * 0.5), centerX = width * 0.5;
 drawGlassBox(ctx, hdgBoxX, 14, hdgBoxW, 70, 'rgba(255,184,72,0.65)');
 ctx.save();
 ctx.beginPath(); ctx.rect(hdgBoxX + 12, 20, hdgBoxW - 24, 24); ctx.clip();
 const baseDeg = Math.floor(hdgDeg / 10) * 10;
 ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
 for (let off = -60; off <= 60; off += 10) {
  const d = ((baseDeg + off) % 360 + 360) % 360;
  const tx = centerX + (((d - hdgDeg + 540) % 360) - 180) * 3.2;
  ctx.strokeStyle = d % 30 === 0 ? 'rgba(255,224,152,0.9)' : 'rgba(160,194,224,0.45)';
  ctx.lineWidth = d % 30 === 0 ? 1.8 : 1;
  ctx.beginPath(); ctx.moveTo(tx, 35); ctx.lineTo(tx, d % 30 === 0 ? 44 : 40); ctx.stroke();
  if (d % 30 === 0) {
   const card = d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : d === 270 ? 'W' : String(d / 10).padStart(2, '0');
   ctx.fillStyle = d % 90 === 0 ? '#ffae2b' : '#cfe2f5';
   ctx.fillText(card, tx, 21);
  }
 }
 ctx.restore();
 ctx.fillStyle = '#0c1624'; ctx.fillRect(centerX - 44, 46, 88, 30);
 ctx.strokeStyle = '#ffae2b'; ctx.lineWidth = 1.6; ctx.strokeRect(centerX - 44, 46, 88, 30);
 ctx.fillStyle = '#fff5dc'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 ctx.fillText(`${hdgStr}°`, centerX, 62);
 ctx.fillStyle = '#89b4d8'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left'; ctx.fillText('HDG', hdgBoxX + 14, 62);
 ctx.fillStyle = '#f2f7fc'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'right';
 ctx.fillText(`${Math.floor(sim.timeSec / 60)}:${(sim.timeSec % 60).toFixed(1).padStart(4, '0')}`, hdgBoxX + hdgBoxW - 14, 62);
 const liveScore = sim.score.pylonScore + sim.score.whipBonus + sim.score.snapControl;
 drawGlassBox(ctx, width - 356, 14, 152, 70, 'rgba(255,174,43,0.55)');
 ctx.textAlign = 'left'; ctx.textBaseline = 'top';
 ctx.fillStyle = '#ffbe55'; ctx.font = 'bold 11px monospace'; ctx.fillText('WHIP SCORE', width - 344, 22);
 ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px monospace'; ctx.fillText(String(liveScore), width - 344, 38);
 ctx.fillStyle = '#7de6ff'; ctx.font = 'bold 11px monospace'; ctx.fillText(`RIG ${sim.rigSpec.rigCode}`, width - 344, 66);
 // Objective pill strictly below top HUD (y = 98..126, 14px safe gap)
 const activePylon = getActivePylon(sim.pylons);
 const objText = activePylon
  ? `PYLON ${sim.pylons.activeIndex + 1}/${sim.pylons.pylons.length} · ${activePylon.label} · ${Math.round(Math.hypot(activePylon.x - plane.pos.x, activePylon.z - plane.pos.z))}m`
  : 'ALL PYLONS CLEARED · FINAL APPROACH TO RUNWAY 00/18';
 const objColor = tether.anchor.active ? '#ff445c' : activePylon ? '#ffae2b' : '#3dff9a';
 ctx.font = 'bold 13px monospace';
 const pillW = Math.min(width - 420, Math.max(330, ctx.measureText(objText).width + 32));
 drawGlassBox(ctx, Math.round(centerX - pillW * 0.5), 98, pillW, 28, objColor);
 ctx.fillStyle = objColor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 ctx.fillText(objText, centerX, 112);
 const rwyMarker = projectPoint(cam, { x: RUNWAY_CENTER_X, y: RUNWAY_ELEVATION + 12, z: RUNWAY_START_Z });
 if (rwyMarker.visible && rwyMarker.sx > 60 && rwyMarker.sx < width - 60 && rwyMarker.sy > 134 && rwyMarker.sy < 590) {
  ctx.save();
  ctx.strokeStyle = sim.pylons.allCleared ? '#3dff9a' : 'rgba(130,236,255,0.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(rwyMarker.sx - 10, rwyMarker.sy - 14); ctx.lineTo(rwyMarker.sx, rwyMarker.sy - 4); ctx.lineTo(rwyMarker.sx + 10, rwyMarker.sy - 14); ctx.stroke();
  ctx.font = 'bold 11px monospace'; ctx.fillStyle = sim.pylons.allCleared ? '#3dff9a' : '#b7f2ff'; ctx.textAlign = 'center';
  ctx.fillText('RWY 00', rwyMarker.sx, rwyMarker.sy - 20);
  ctx.restore();
 }
 let alertText = '', alertColor = '#ffae2b';
 if (tether.anchor.active) { alertText = 'ANCHOR PIVOT LOCKED · ORBIT & PRESS [SPACE] TO FLING'; alertColor = '#ff445c'; }
 else if (sim.pylons.lastClearTimer > 0 && sim.pylons.lastClearBanner) { alertText = sim.pylons.lastClearBanner; alertColor = '#3dff9a'; }
 else if (sim.warnings.resonance) { alertText = 'PENDULUM SWAY RESONANCE · COUNTER-BANK OR REEL [Q/E]'; alertColor = '#ff445c'; }
 else if (sim.warnings.stall) { alertText = 'STALL WARNING · PITCH DOWN & ADD THROTTLE [SHIFT]'; alertColor = '#ff445c'; }
 if (alertText && !options.suppressBanner) {
  ctx.font = 'bold 14px monospace';
  const bw = Math.min(width - 80, ctx.measureText(alertText).width + 36);
  drawGlassBox(ctx, Math.round(centerX - bw * 0.5), 136, bw, 30, alertColor);
  ctx.fillStyle = alertColor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(alertText, centerX, 151);
 }
 if (!options.hideHints) {
  ctx.save();
  ctx.fillStyle = 'rgba(9,17,29,0.68)'; ctx.fillRect(20, 596, 560, 22);
  ctx.fillStyle = '#b9d4ec'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD/ARROWS/MOUSE: STEER  ·  Q/E or WHEEL: REEL  ·  SPACE: RELEASE  ·  SHIFT/CTRL: THR  ·  H: HELP', 28, 607);
  ctx.restore();
 }
}
