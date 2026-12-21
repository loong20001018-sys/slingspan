// Illuminated cockpit dashboard: round gauges, physics HUD strip (spool, tension, sway + gyro precession RPM/arrow, CG shift), warning lamps.
import { TENSION_OVERLOAD_RATIO, tensionRatioToColor } from './physicsConstants.js';
import { clamp } from './vec3.js';
const P2 = Math.PI * 2;
function txt(ctx, s, x, y, fill, font, align = 'center', base = 'middle') {
 ctx.fillStyle = fill; ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y);
}
function circle(ctx, x, y, r, fill, stroke, lw = 2) {
 ctx.beginPath(); ctx.arc(x, y, r, 0, P2);
 if (fill) { ctx.fillStyle = fill; ctx.fill(); }
 if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function drawRoundGauge(ctx, cx, cy, r, title, val, frac, acc, ticks = 8, sub = '') {
 ctx.save();
 circle(ctx, cx, cy, r + 4, '#0c1420', '#3a5470', 2.2);
 const g = ctx.createRadialGradient(cx, cy - r * 0.2, 4, cx, cy, r);
 g.addColorStop(0, '#1a2f44'); g.addColorStop(1, '#08101a');
 circle(ctx, cx, cy, r, g);
 const a0 = Math.PI * 0.78, sw = Math.PI * 1.44;
 ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(130,175,215,0.24)';
 ctx.beginPath(); ctx.arc(cx, cy, r - 7, a0, a0 + sw); ctx.stroke();
 ctx.strokeStyle = acc; ctx.beginPath(); ctx.arc(cx, cy, r - 7, a0, a0 + sw * clamp(frac, 0, 1)); ctx.stroke();
 for (let i = 0; i <= ticks; i++) {
  const a = a0 + (i / ticks) * sw, inn = i % 2 === 0 ? r - 15 : r - 11;
  ctx.strokeStyle = i >= ticks - 1 ? '#ff4a5e' : '#c0dcf5'; ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
  ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * inn, cy + Math.sin(a) * inn); ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); ctx.stroke();
 }
 txt(ctx, title, cx, cy - r * 0.42, '#86b4dc', 'bold 10px monospace');
 txt(ctx, val, cx, cy + r * 0.48, '#f4f9ff', 'bold 15px monospace');
 if (sub) txt(ctx, sub, cx, cy + r * 0.72, acc, 'bold 9px monospace');
 const na = a0 + sw * clamp(frac, 0, 1);
 ctx.strokeStyle = acc; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
 ctx.beginPath(); ctx.moveTo(cx - Math.cos(na) * 8, cy - Math.sin(na) * 8); ctx.lineTo(cx + Math.cos(na) * (r - 12), cy + Math.sin(na) * (r - 12)); ctx.stroke();
 circle(ctx, cx, cy, 4.2, '#dce9f7');
 ctx.restore();
}
function drawAttitudeGauge(ctx, cx, cy, r, pitchRad, rollRad) {
 ctx.save();
 circle(ctx, cx, cy, r + 4, '#0c1420', '#3a5470', 2.2);
 ctx.beginPath(); ctx.arc(cx, cy, r, 0, P2); ctx.clip();
 ctx.translate(cx, cy); ctx.rotate(-rollRad);
 const ps = clamp(pitchRad * 62, -r * 0.85, r * 0.85);
 ctx.fillStyle = '#2474bd'; ctx.fillRect(-r - 10, -r - 10, (r + 10) * 2, r + 10 + ps);
 ctx.fillStyle = '#8a5d34'; ctx.fillRect(-r - 10, ps, (r + 10) * 2, r + 20);
 ctx.strokeStyle = '#fff5d6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r, ps); ctx.lineTo(r, ps); ctx.stroke();
 ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2;
 for (const o of [-20, -10, 10, 20]) { const w = Math.abs(o) === 20 ? 16 : 10; ctx.beginPath(); ctx.moveTo(-w, ps + o); ctx.lineTo(w, ps + o); ctx.stroke(); }
 ctx.restore();
 ctx.save();
 ctx.strokeStyle = '#ffae2b'; ctx.lineWidth = 2.6;
 ctx.beginPath(); ctx.moveTo(cx - 22, cy); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx - 7, cy + 5); ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx + 7, cy + 5); ctx.stroke();
 circle(ctx, cx, cy, 2.5, '#ffae2b');
 const bd = Math.round((rollRad * 180) / Math.PI);
 txt(ctx, `BNK ${bd >= 0 ? '+' : ''}${bd}°`, cx, cy + r - 11, '#f4f9ff', 'bold 11px monospace');
 ctx.restore();
}
function drawPhysicsStrip(ctx, x, y, w, h, sim) {
 const { tether, plane } = sim, winch = sim.rigSpec.winch, gyro = tether.gyro;
 const colW = w / 4, tCol = tensionRatioToColor(tether.tensionRatio), barW = colW - 26;
 ctx.save();
 ctx.fillStyle = 'rgba(7,15,26,0.90)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
 ctx.strokeStyle = 'rgba(84,156,214,0.48)'; ctx.lineWidth = 1.4; ctx.stroke();
 const m1x = x + 12, lenF = clamp((tether.length - winch.minLengthM) / Math.max(1, winch.maxLengthM - winch.minLengthM), 0, 1);
 txt(ctx, 'CABLE SPOOL', m1x, y + 9, '#7cc8ff', 'bold 11px monospace', 'left', 'top');
 txt(ctx, `${tether.length.toFixed(1)}m`, m1x, y + 25, '#f5f9ff', 'bold 20px monospace', 'left', 'top');
 txt(ctx, tether.reelRate < -0.5 ? '◀ REEL IN' : tether.reelRate > 0.5 ? 'REEL OUT ▶' : 'LOCKED', m1x, y + 51, tether.reelRate < -0.5 ? '#ffae2b' : tether.reelRate > 0.5 ? '#38e8ff' : '#85a2bd', 'bold 10px monospace', 'left', 'top');
 ctx.fillStyle = '#152538'; ctx.fillRect(m1x, y + 70, barW, 18);
 const sg = ctx.createLinearGradient(m1x, 0, m1x + barW, 0); sg.addColorStop(0, '#ffae2b'); sg.addColorStop(1, '#38e8ff');
 ctx.fillStyle = sg; ctx.fillRect(m1x, y + 70, barW * lenF, 18);
 ctx.strokeStyle = '#4e799e'; ctx.lineWidth = 1.2; ctx.strokeRect(m1x, y + 70, barW, 18);
 txt(ctx, `${winch.minLengthM}m`, m1x, y + 95, '#9bb5cc', '10px monospace', 'left', 'top');
 txt(ctx, `${winch.maxLengthM}m`, m1x + barW, y + 95, '#9bb5cc', '10px monospace', 'right', 'top');
 const m2x = x + colW + 12;
 txt(ctx, 'TENSION / SNAP', m2x, y + 9, '#7cc8ff', 'bold 11px monospace', 'left', 'top');
 txt(ctx, `${(tether.tensionN / 1000).toFixed(1)} kN`, m2x, y + 25, tCol, 'bold 20px monospace', 'left', 'top');
 const st = tether.isSlack ? 'SLACK CYAN' : tether.tensionRatio >= TENSION_OVERLOAD_RATIO ? 'OVERLOAD!' : 'LOADED AMBER';
 txt(ctx, `${st} · ${Math.round(tether.tensionRatio * 100)}%`, m2x, y + 51, tCol, 'bold 10px monospace', 'left', 'top');
 const sw = (barW - 22) / 12;
 for (let i = 0; i < 12; i++) { ctx.fillStyle = tether.tensionRatio >= i / 12 ? tensionRatioToColor((i + 0.5) / 12) : '#152538'; ctx.fillRect(m2x + i * (sw + 2), y + 70, sw, 18); }
 ctx.fillStyle = '#fff'; ctx.fillRect(m2x + clamp(tether.peakTensionN / winch.snapLimitN, 0, 1) * barW - 1, y + 67, 2.5, 24);
 txt(ctx, `SNAP LIM ${(winch.snapLimitN / 1000).toFixed(1)}kN`, m2x, y + 95, '#9bb5cc', '10px monospace', 'left', 'top');
 const m3cx = x + colW * 2.5, arcCy = y + 34, arcR = 46;
 txt(ctx, `SWAY · SPIN ${Math.round(gyro.spinRpm)} RPM`, m3cx, y + 8, '#c58cff', 'bold 10px monospace', 'center', 'top');
 ctx.lineWidth = 6.5; ctx.strokeStyle = '#1e334a'; ctx.beginPath(); ctx.arc(m3cx, arcCy, arcR, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();
 ctx.strokeStyle = 'rgba(255,45,70,0.72)';
 ctx.beginPath(); ctx.arc(m3cx, arcCy, arcR, Math.PI * 0.16, Math.PI * 0.28); ctx.stroke();
 ctx.beginPath(); ctx.arc(m3cx, arcCy, arcR, Math.PI * 0.72, Math.PI * 0.84); ctx.stroke();
 const ba = Math.PI * 0.5 - clamp(tether.swayAngleRad, -1.05, 1.05) * 0.92;
 const bx = m3cx + Math.cos(ba) * arcR, by = arcCy + Math.sin(ba) * arcR;
 ctx.strokeStyle = tCol; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(m3cx, arcCy); ctx.lineTo(bx, by); ctx.stroke();
 circle(ctx, bx, by, 6, tCol); circle(ctx, bx, by, 2.2, '#fff');
 if (Math.abs(gyro.precessionSteerNorm) > 0.04) {
  const ts = Math.sign(gyro.precessionSteerNorm), tx = -Math.sin(ba) * ts, ty = Math.cos(ba) * ts;
  const pl = 12 + Math.abs(gyro.precessionSteerNorm) * 20, ex = bx + tx * pl, ey = by + ty * pl;
  ctx.strokeStyle = '#d382ff'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = '#d382ff'; ctx.beginPath(); ctx.moveTo(ex + tx * 4, ey + ty * 4); ctx.lineTo(ex - tx * 5 - ty * 4, ey - ty * 5 + tx * 4); ctx.lineTo(ex - tx * 5 + ty * 4, ey - ty * 5 - tx * 4); ctx.closePath(); ctx.fill();
 }
 const sd = Math.round((tether.swayAngleRad * 180) / Math.PI);
 txt(ctx, `SWAY ${sd >= 0 ? '+' : ''}${sd}° · PREC ${(gyro.precessionMagN / 1000).toFixed(1)}kN`, m3cx, y + 96, tether.resonanceLevel > 0.5 ? '#ff465a' : '#dcebf8', 'bold 10px monospace', 'center', 'top');
 const m4cx = x + colW * 3.5;
 txt(ctx, 'CG SHIFT (%MAC)', m4cx, y + 9, '#7cc8ff', 'bold 11px monospace', 'center', 'top');
 ctx.save(); ctx.translate(m4cx, y + 57);
 ctx.fillStyle = '#243a52'; ctx.strokeStyle = '#79b2df'; ctx.lineWidth = 1.4;
 ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(6, -12); ctx.lineTo(35, 0); ctx.lineTo(35, 9); ctx.lineTo(5, 6); ctx.lineTo(4, 23); ctx.lineTo(14, 28); ctx.lineTo(14, 33); ctx.lineTo(-14, 33); ctx.lineTo(-14, 28); ctx.lineTo(-4, 23); ctx.lineTo(-5, 6); ctx.lineTo(-35, 9); ctx.lineTo(-35, 0); ctx.lineTo(-6, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.stroke();
 circle(ctx, 0, ((plane.cgMacRatio - 0.22) / 0.26) * 26 - 10, 5.2, plane.cgMacRatio > 0.40 ? '#ff465a' : '#a9ff68', '#09121d', 1.4);
 ctx.restore();
 txt(ctx, `${Math.round(plane.cgMacRatio * 100)}% MAC · RES ${Math.round(tether.resonanceLevel * 100)}%`, m4cx, y + 96, '#dcebf8', 'bold 10.5px monospace', 'center', 'top');
 ctx.strokeStyle = 'rgba(84,156,214,0.25)'; ctx.lineWidth = 1;
 for (let d = 1; d <= 3; d++) { ctx.beginPath(); ctx.moveTo(x + colW * d, y + 10); ctx.lineTo(x + colW * d, y + h - 10); ctx.stroke(); }
 ctx.restore();
}
export function renderCockpitDashboard(ctx, width, height, sim) {
 const dashH = 156, dashY = height - dashH - 10, dashX = 16, dashW = width - 32;
 ctx.save();
 const g = ctx.createLinearGradient(0, dashY, 0, dashY + dashH);
 g.addColorStop(0, 'rgba(18,31,48,0.94)'); g.addColorStop(1, 'rgba(7,13,22,0.97)');
 ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(dashX, dashY, dashW, dashH, 12); ctx.fill();
 ctx.strokeStyle = 'rgba(104,182,240,0.56)'; ctx.lineWidth = 2; ctx.stroke();
 ctx.strokeStyle = 'rgba(255,224,168,0.32)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(dashX + 20, dashY + 2); ctx.lineTo(dashX + dashW - 20, dashY + 2); ctx.stroke();
 ctx.restore();
 const { plane, tether } = sim, gy = dashY + dashH * 0.5, gr = 53;
 const spd = Math.round(plane.airspeedMs * 1.94384), alt = Math.max(0, Math.round(plane.pos.y));
 drawRoundGauge(ctx, dashX + 76, gy, gr, 'AIRSPEED', `${spd} KT`, clamp((spd - 30) / 180, 0, 1), plane.isStalling ? '#ff465a' : '#38e8ff', 8, `THR ${Math.round(plane.throttle * 100)}%`);
 drawAttitudeGauge(ctx, dashX + 202, gy, gr, plane.pitch, plane.roll);
 drawRoundGauge(ctx, dashX + 328, gy, gr, 'ALTIMETER', `${alt} M`, clamp(alt / 320, 0, 1), sim.warnings.terrain ? '#ff465a' : '#7ef5a6', 8, `G ${plane.gLoad.toFixed(1)}`);
 drawPhysicsStrip(ctx, dashX + 398, dashY + 19, dashW - 628, dashH - 38, sim);
 drawRoundGauge(ctx, dashX + dashW - 165, gy, gr, 'WINCH kN', `${(tether.tensionN / 1000).toFixed(1)}`, clamp(tether.tensionRatio, 0, 1), tensionRatioToColor(tether.tensionRatio), 8, tether.anchor.active ? 'PIVOT' : tether.isSlack ? 'SLACK' : 'TAUT');
 const lx = dashX + dashW - 95;
 const lamps = [['STALL', sim.warnings.stall, '#ff344d'], ['SWAY RES', sim.warnings.resonance, '#ff4b5e'], ['OVERLOAD', sim.warnings.overload, '#ff2d46'], ['SLACK', sim.warnings.slack, '#38e8ff'], ['ANCHOR', sim.warnings.anchor, '#ffae2b']];
 ctx.save();
 for (let i = 0; i < lamps.length; i++) {
  const [lb, lit, col] = lamps[i], ly = dashY + 17 + i * 25;
  ctx.fillStyle = lit ? col : '#101c2a'; ctx.beginPath(); ctx.roundRect(lx, ly, 81, 20, 4); ctx.fill();
  ctx.strokeStyle = lit ? '#fff' : '#2a4159'; ctx.lineWidth = lit ? 1.5 : 1; ctx.stroke();
  txt(ctx, lb, lx + 40.5, ly + 10.5, lit ? '#081018' : '#587490', 'bold 10px monospace');
 }
 ctx.restore();
}
