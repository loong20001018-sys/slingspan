// Aviation HUD overlay: big SPD / ALT / HDG readouts, big colour-coded TENSION + SPIN telemetry, snap/resonance warnings.
import { projectPoint } from './cameraMath.js';
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_START_Z, tensionRatioToColor } from './physicsConstants.js';
import { getActivePylon } from './pylonField.js';
function box(ctx, x, y, w, h, bd = 'rgba(92,186,255,0.55)', bg = 'rgba(8,16,28,0.82)') {
 ctx.save(); ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = bd; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
}
function txt(ctx, s, x, y, col, f, al = 'left', bs = 'top') {
 ctx.fillStyle = col; ctx.font = f; ctx.textAlign = al; ctx.textBaseline = bs; ctx.fillText(s, x, y);
}
export function renderHudTelemetry(ctx, cam, sim, opt = {}) {
 const { width } = cam, { plane, tether } = sim, cx = width * 0.5, tCol = tensionRatioToColor(tether.tensionRatio);
 const kt = Math.round(plane.airspeedMs * 1.94384), alt = Math.max(0, Math.round(plane.pos.y));
 const hdg = ((Math.round((plane.yaw * 180) / Math.PI) % 360) + 360) % 360;
 box(ctx, 20, 14, 152, 70, 'rgba(78,208,255,0.68)');
 txt(ctx, 'SPD  KT', 32, 22, '#7ad4ff', 'bold 12px monospace');
 txt(ctx, String(kt).padStart(3, '0'), 32, 38, '#f4f9ff', 'bold 34px monospace');
 txt(ctx, `${Math.round(plane.airspeedMs)} m/s`, 160, 62, '#9bb6cf', 'bold 12px monospace', 'right');
 box(ctx, 184, 14, 156, 70, 'rgba(78,208,255,0.68)');
 txt(ctx, 'ALT  M', 196, 22, '#7ad4ff', 'bold 12px monospace');
 txt(ctx, String(alt).padStart(3, '0'), 196, 38, sim.warnings.terrain ? '#ff465a' : '#f4f9ff', 'bold 34px monospace');
 const vsi = Math.round(plane.vel.y);
 txt(ctx, `${vsi >= 0 ? '+' : ''}${vsi} m/s`, 328, 62, vsi >= 0 ? '#5bffab' : '#ffad5c', 'bold 12px monospace', 'right');
 const hw = 344, hx = Math.round(cx - hw * 0.5);
 box(ctx, hx, 14, hw, 70, 'rgba(255,184,72,0.72)');
 ctx.save(); ctx.beginPath(); ctx.rect(hx + 12, 20, hw - 24, 24); ctx.clip();
 const bd = Math.floor(hdg / 10) * 10;
 for (let o = -60; o <= 60; o += 10) {
  const d = ((bd + o) % 360 + 360) % 360, tx = cx + (((d - hdg + 540) % 360) - 180) * 3.1;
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
 // Big colour-coded TENSION + GYRO SPIN HUD telemetry pill (instant hook legibility at 320px!)
 const tx0 = width - 364;
 box(ctx, tx0, 14, 166, 70, tCol);
 txt(ctx, 'TENSION', tx0 + 11, 20, '#9fc7e8', 'bold 11px monospace');
 txt(ctx, `${Math.round(tether.tensionRatio * 100)}%`, tx0 + 155, 20, tCol, 'bold 11px monospace', 'right');
 txt(ctx, `${(tether.tensionN / 1000).toFixed(1)} kN`, tx0 + 11, 34, tCol, 'bold 26px monospace');
 txt(ctx, `SPIN ${Math.round(tether.gyro.spinRpm)} RPM`, tx0 + 11, 63, '#de94ff', 'bold 12px monospace');
 const ap = getActivePylon(sim.pylons);
 const obj = ap ? `PYLON ${sim.pylons.activeIndex + 1}/${sim.pylons.pylons.length} · ${ap.label} · ${Math.round(Math.hypot(ap.x - plane.pos.x, ap.z - plane.pos.z))}m` : 'ALL PYLONS CLEARED · FINAL APPROACH TO RUNWAY 00/18';
 const oCol = tether.anchor.active ? '#ff445c' : ap ? '#ffae2b' : '#3dff9a';
 ctx.font = 'bold 13px monospace';
 const pw = Math.min(width - 420, Math.max(330, ctx.measureText(obj).width + 32));
 box(ctx, Math.round(cx - pw * 0.5), 96, pw, 28, oCol);
 txt(ctx, obj, cx, 110, oCol, 'bold 13px monospace', 'center', 'middle');
 const rm = projectPoint(cam, { x: RUNWAY_CENTER_X, y: RUNWAY_ELEVATION + 12, z: RUNWAY_START_Z });
 if (rm.visible && rm.sx > 60 && rm.sx < width - 60 && rm.sy > 134 && rm.sy < 590) {
  ctx.save(); ctx.strokeStyle = sim.pylons.allCleared ? '#3dff9a' : 'rgba(130,236,255,0.92)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(rm.sx - 10, rm.sy - 14); ctx.lineTo(rm.sx, rm.sy - 4); ctx.lineTo(rm.sx + 10, rm.sy - 14); ctx.stroke();
  txt(ctx, 'RWY 00', rm.sx, rm.sy - 20, sim.pylons.allCleared ? '#3dff9a' : '#e0f9ff', 'bold 11px monospace', 'center', 'bottom');
  ctx.restore();
 }
 // Prominent snap-limit / resonance UX warning banner
 let al = '', aCol = '#ffae2b', aBg = 'rgba(8,16,28,0.86)';
 const tPct = Math.round(tether.tensionRatio * 100);
 if (tether.anchor.active && tether.tensionRatio >= 0.78) { al = `⚠ SNAP LIMIT NEAR (${tPct}%) · ORBIT & PRESS [SPACE] TO FLING`; aCol = '#ff445c'; aBg = 'rgba(42,10,18,0.90)'; }
 else if (tether.tensionRatio >= 0.78) { al = `⚠ CABLE SNAP NEAR (${tPct}%) · EASE BANK OR REEL OUT [E]`; aCol = '#ff445c'; aBg = 'rgba(42,10,18,0.90)'; }
 else if (tether.anchor.active) { al = 'ANCHOR PIVOT LOCKED · ORBIT & PRESS [SPACE] TO FLING'; aCol = '#ffae2b'; }
 else if (sim.warnings.resonance || tether.resonanceLevel >= 0.45) { al = `⚠ SWAY RESONANCE (${Math.round(tether.resonanceLevel * 100)}%) · COUNTER-BANK OR REEL [Q/E]`; aCol = '#ff445c'; aBg = 'rgba(42,10,18,0.90)'; }
 else if (sim.pylons.lastClearTimer > 0 && sim.pylons.lastClearBanner) { al = sim.pylons.lastClearBanner; aCol = '#3dff9a'; }
 else if (sim.warnings.stall) { al = '⚠ STALL WARNING · PITCH DOWN & ADD THROTTLE [SHIFT]'; aCol = '#ff445c'; aBg = 'rgba(42,10,18,0.90)'; }
 if (al && !opt.suppressBanner) {
  ctx.font = 'bold 14px monospace';
  const bw = Math.min(width - 80, ctx.measureText(al).width + 38);
  box(ctx, Math.round(cx - bw * 0.5), 132, bw, 31, aCol, aBg);
  txt(ctx, al, cx, 148, aCol, 'bold 14px monospace', 'center', 'middle');
 }
 if (!opt.hideHints) {
  ctx.save(); ctx.fillStyle = 'rgba(9,17,29,0.72)'; ctx.fillRect(20, 596, 560, 22);
  txt(ctx, 'WASD/ARROWS/MOUSE: STEER · Q/E or WHEEL: REEL · SPACE: RELEASE · SHIFT/CTRL: THR · H: HELP', 28, 607, '#c2ddf5', 'bold 11px monospace', 'left', 'middle');
  ctx.restore();
 }
}
