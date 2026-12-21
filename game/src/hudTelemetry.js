// Aviation HUD overlay: big SPD / ALT / HDG readouts, compass tape, objective pill, runway chevron, status banners.
import { projectPoint } from './cameraMath.js';
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_START_Z } from './physicsConstants.js';
import { getActivePylon } from './pylonField.js';
function box(ctx, x, y, w, h, bd = 'rgba(92,186,255,0.55)') {
 ctx.save(); ctx.fillStyle = 'rgba(8,16,28,0.80)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = bd; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
}
function txt(ctx, s, x, y, col, f, al = 'left', bs = 'top') {
 ctx.fillStyle = col; ctx.font = f; ctx.textAlign = al; ctx.textBaseline = bs; ctx.fillText(s, x, y);
}
export function renderHudTelemetry(ctx, cam, sim, opt = {}) {
 const { width } = cam, { plane, tether } = sim, cx = width * 0.5;
 const kt = Math.round(plane.airspeedMs * 1.94384), alt = Math.max(0, Math.round(plane.pos.y));
 const hdg = ((Math.round((plane.yaw * 180) / Math.PI) % 360) + 360) % 360;
 box(ctx, 20, 14, 152, 70, 'rgba(78,208,255,0.65)');
 txt(ctx, 'SPD  KT', 32, 22, '#7ad4ff', 'bold 12px monospace');
 txt(ctx, String(kt).padStart(3, '0'), 32, 38, '#f4f9ff', 'bold 34px monospace');
 txt(ctx, `${Math.round(plane.airspeedMs)} m/s`, 160, 62, '#9bb6cf', 'bold 12px monospace', 'right');
 box(ctx, 184, 14, 156, 70, 'rgba(78,208,255,0.65)');
 txt(ctx, 'ALT  M', 196, 22, '#7ad4ff', 'bold 12px monospace');
 txt(ctx, String(alt).padStart(3, '0'), 196, 38, sim.warnings.terrain ? '#ff465a' : '#f4f9ff', 'bold 34px monospace');
 const vsi = Math.round(plane.vel.y);
 txt(ctx, `${vsi >= 0 ? '+' : ''}${vsi} m/s`, 328, 62, vsi >= 0 ? '#5bffab' : '#ffad5c', 'bold 12px monospace', 'right');
 const hw = 356, hx = Math.round(cx - hw * 0.5);
 box(ctx, hx, 14, hw, 70, 'rgba(255,184,72,0.65)');
 ctx.save(); ctx.beginPath(); ctx.rect(hx + 12, 20, hw - 24, 24); ctx.clip();
 const bd = Math.floor(hdg / 10) * 10;
 for (let o = -60; o <= 60; o += 10) {
  const d = ((bd + o) % 360 + 360) % 360, tx = cx + (((d - hdg + 540) % 360) - 180) * 3.2;
  ctx.strokeStyle = d % 30 === 0 ? 'rgba(255,224,152,0.9)' : 'rgba(160,194,224,0.45)'; ctx.lineWidth = d % 30 === 0 ? 1.8 : 1;
  ctx.beginPath(); ctx.moveTo(tx, 35); ctx.lineTo(tx, d % 30 === 0 ? 44 : 40); ctx.stroke();
  if (d % 30 === 0) txt(ctx, d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : d === 270 ? 'W' : String(d / 10).padStart(2, '0'), tx, 21, d % 90 === 0 ? '#ffae2b' : '#cfe2f5', 'bold 11px monospace', 'center');
 }
 ctx.restore();
 ctx.fillStyle = '#0c1624'; ctx.fillRect(cx - 44, 46, 88, 30);
 ctx.strokeStyle = '#ffae2b'; ctx.lineWidth = 1.6; ctx.strokeRect(cx - 44, 46, 88, 30);
 txt(ctx, `${String(hdg).padStart(3, '0')}°`, cx, 62, '#fff5dc', 'bold 24px monospace', 'center', 'middle');
 txt(ctx, 'HDG', hx + 14, 62, '#89b4d8', 'bold 11px monospace', 'left', 'middle');
 txt(ctx, `${Math.floor(sim.timeSec / 60)}:${(sim.timeSec % 60).toFixed(1).padStart(4, '0')}`, hx + hw - 14, 62, '#f2f7fc', 'bold 14px monospace', 'right', 'middle');
 box(ctx, width - 356, 14, 152, 70, 'rgba(255,174,43,0.55)');
 txt(ctx, 'WHIP SCORE', width - 344, 22, '#ffbe55', 'bold 11px monospace');
 txt(ctx, String(sim.score.pylonScore + sim.score.whipBonus + sim.score.snapControl), width - 344, 38, '#fff', 'bold 26px monospace');
 txt(ctx, sim.rigSpec.rigCode, width - 344, 66, '#7de6ff', 'bold 10.5px monospace');
 const ap = getActivePylon(sim.pylons);
 const obj = ap ? `PYLON ${sim.pylons.activeIndex + 1}/${sim.pylons.pylons.length} · ${ap.label} · ${Math.round(Math.hypot(ap.x - plane.pos.x, ap.z - plane.pos.z))}m` : 'ALL PYLONS CLEARED · FINAL APPROACH TO RUNWAY 00/18';
 const oCol = tether.anchor.active ? '#ff445c' : ap ? '#ffae2b' : '#3dff9a';
 ctx.font = 'bold 13px monospace';
 const pw = Math.min(width - 420, Math.max(330, ctx.measureText(obj).width + 32));
 box(ctx, Math.round(cx - pw * 0.5), 98, pw, 28, oCol);
 txt(ctx, obj, cx, 112, oCol, 'bold 13px monospace', 'center', 'middle');
 const rm = projectPoint(cam, { x: RUNWAY_CENTER_X, y: RUNWAY_ELEVATION + 12, z: RUNWAY_START_Z });
 if (rm.visible && rm.sx > 60 && rm.sx < width - 60 && rm.sy > 134 && rm.sy < 590) {
  ctx.save(); ctx.strokeStyle = sim.pylons.allCleared ? '#3dff9a' : 'rgba(130,236,255,0.9)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(rm.sx - 10, rm.sy - 14); ctx.lineTo(rm.sx, rm.sy - 4); ctx.lineTo(rm.sx + 10, rm.sy - 14); ctx.stroke();
  txt(ctx, 'RWY 00', rm.sx, rm.sy - 20, sim.pylons.allCleared ? '#3dff9a' : '#d6f7ff', 'bold 11px monospace', 'center', 'bottom');
  ctx.restore();
 }
 let al = '', aCol = '#ffae2b';
 if (tether.anchor.active) { al = 'ANCHOR PIVOT LOCKED · ORBIT & PRESS [SPACE] TO FLING'; aCol = '#ff445c'; }
 else if (sim.pylons.lastClearTimer > 0 && sim.pylons.lastClearBanner) { al = sim.pylons.lastClearBanner; aCol = '#3dff9a'; }
 else if (sim.warnings.resonance) { al = 'PENDULUM SWAY RESONANCE · COUNTER-BANK OR REEL [Q/E]'; aCol = '#ff445c'; }
 else if (sim.warnings.stall) { al = 'STALL WARNING · PITCH DOWN & ADD THROTTLE [SHIFT]'; aCol = '#ff445c'; }
 if (al && !opt.suppressBanner) {
  ctx.font = 'bold 14px monospace';
  const bw = Math.min(width - 80, ctx.measureText(al).width + 36);
  box(ctx, Math.round(cx - bw * 0.5), 136, bw, 30, aCol);
  txt(ctx, al, cx, 151, aCol, 'bold 14px monospace', 'center', 'middle');
 }
 if (!opt.hideHints) {
  ctx.save(); ctx.fillStyle = 'rgba(9,17,29,0.68)'; ctx.fillRect(20, 596, 560, 22);
  txt(ctx, 'WASD/ARROWS/MOUSE: STEER · Q/E or WHEEL: REEL · SPACE: RELEASE · SHIFT/CTRL: THR · H: HELP', 28, 607, '#b9d4ec', 'bold 11px monospace', 'left', 'middle');
  ctx.restore();
 }
}
