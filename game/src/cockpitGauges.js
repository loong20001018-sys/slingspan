// Illuminated bottom cockpit dashboard console: round aviation gauges,
// 4-panel physics HUD strip (spool, tension/snap, pendulum sway, CG shift), and warning lamps.
import { TENSION_OVERLOAD_RATIO, tensionRatioToColor } from './physicsConstants.js';
import { clamp } from './vec3.js';
function drawRoundGauge(ctx, cx, cy, r, title, valueText, needleFrac, accentColor, ticks = 8, subLabel = '') {
 ctx.save();
 ctx.fillStyle = '#0c1420';
 ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fill();
 ctx.strokeStyle = '#334a63'; ctx.lineWidth = 2.2; ctx.stroke();
 const face = ctx.createRadialGradient(cx, cy - r * 0.2, 4, cx, cy, r);
 face.addColorStop(0, '#182b3e'); face.addColorStop(1, '#08101a');
 ctx.fillStyle = face;
 ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
 const startAng = Math.PI * 0.78, sweep = Math.PI * 1.44;
 ctx.strokeStyle = 'rgba(130,175,215,0.24)'; ctx.lineWidth = 4;
 ctx.beginPath(); ctx.arc(cx, cy, r - 7, startAng, startAng + sweep); ctx.stroke();
 ctx.strokeStyle = accentColor;
 ctx.beginPath(); ctx.arc(cx, cy, r - 7, startAng, startAng + sweep * clamp(needleFrac, 0, 1)); ctx.stroke();
 for (let i = 0; i <= ticks; i++) {
  const ang = startAng + (i / ticks) * sweep;
  const inner = i % 2 === 0 ? r - 15 : r - 11;
  ctx.strokeStyle = i >= ticks - 1 ? '#ff4a5e' : '#b7d4ee';
  ctx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
  ctx.lineTo(cx + Math.cos(ang) * (r - 4), cy + Math.sin(ang) * (r - 4));
  ctx.stroke();
 }
 ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 ctx.fillStyle = '#7fa9ce'; ctx.font = 'bold 10px monospace'; ctx.fillText(title, cx, cy - r * 0.42);
 ctx.fillStyle = '#f4f9ff'; ctx.font = 'bold 15px monospace'; ctx.fillText(valueText, cx, cy + r * 0.48);
 if (subLabel) { ctx.fillStyle = accentColor; ctx.font = 'bold 9px monospace'; ctx.fillText(subLabel, cx, cy + r * 0.72); }
 const nAng = startAng + sweep * clamp(needleFrac, 0, 1);
 ctx.strokeStyle = accentColor; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
 ctx.beginPath();
 ctx.moveTo(cx - Math.cos(nAng) * 8, cy - Math.sin(nAng) * 8);
 ctx.lineTo(cx + Math.cos(nAng) * (r - 12), cy + Math.sin(nAng) * (r - 12));
 ctx.stroke();
 ctx.fillStyle = '#dce9f7';
 ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
 ctx.restore();
}
function drawAttitudeGauge(ctx, cx, cy, r, pitchRad, rollRad) {
 ctx.save();
 ctx.fillStyle = '#0c1420';
 ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fill();
 ctx.strokeStyle = '#334a63'; ctx.lineWidth = 2.2; ctx.stroke();
 ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
 ctx.translate(cx, cy); ctx.rotate(-rollRad);
 const ps = clamp(pitchRad * 62, -r * 0.85, r * 0.85);
 ctx.fillStyle = '#1b5f9e'; ctx.fillRect(-r - 10, -r - 10, (r + 10) * 2, r + 10 + ps);
 ctx.fillStyle = '#6e492c'; ctx.fillRect(-r - 10, ps, (r + 10) * 2, r + 20);
 ctx.strokeStyle = '#fff3d1'; ctx.lineWidth = 2;
 ctx.beginPath(); ctx.moveTo(-r, ps); ctx.lineTo(r, ps); ctx.stroke();
 ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
 for (const off of [-20, -10, 10, 20]) {
  const w = Math.abs(off) === 20 ? 16 : 10;
  ctx.beginPath(); ctx.moveTo(-w, ps + off); ctx.lineTo(w, ps + off); ctx.stroke();
 }
 ctx.restore();
 ctx.save();
 ctx.strokeStyle = '#ffae2b'; ctx.lineWidth = 2.6;
 ctx.beginPath();
 ctx.moveTo(cx - 22, cy); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx - 7, cy + 5);
 ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx + 7, cy + 5);
 ctx.stroke();
 ctx.fillStyle = '#ffae2b'; ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
 const bankDeg = Math.round((rollRad * 180) / Math.PI);
 ctx.fillStyle = '#f4f9ff'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
 ctx.fillText(`BNK ${bankDeg >= 0 ? '+' : ''}${bankDeg}°`, cx, cy + r - 11);
 ctx.restore();
}
function drawPhysicsStrip(ctx, x, y, w, h, sim) {
 const tether = sim.tether, winch = sim.rigSpec.winch, plane = sim.plane;
 const colW = w / 4, tColor = tensionRatioToColor(tether.tensionRatio);
 ctx.save();
 ctx.fillStyle = 'rgba(7,15,26,0.88)';
 ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
 ctx.strokeStyle = 'rgba(84,156,214,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
 // 1. Cable spool bar
 const m1x = x + 12, barW = colW - 26;
 const lenFrac = clamp((tether.length - winch.minLengthM) / Math.max(1, winch.maxLengthM - winch.minLengthM), 0, 1);
 ctx.textAlign = 'left'; ctx.textBaseline = 'top';
 ctx.fillStyle = '#7cc8ff'; ctx.font = 'bold 11px monospace'; ctx.fillText('CABLE SPOOL', m1x, y + 10);
 ctx.fillStyle = '#f5f9ff'; ctx.font = 'bold 20px monospace'; ctx.fillText(`${tether.length.toFixed(1)}m`, m1x, y + 26);
 ctx.fillStyle = tether.reelRate < -0.5 ? '#ffae2b' : tether.reelRate > 0.5 ? '#38e8ff' : '#85a2bd';
 ctx.font = 'bold 10px monospace';
 ctx.fillText(tether.reelRate < -0.5 ? '◀ REEL IN' : tether.reelRate > 0.5 ? 'REEL OUT ▶' : 'LOCKED', m1x, y + 52);
 ctx.fillStyle = '#152538'; ctx.fillRect(m1x, y + 72, barW, 18);
 const spGrad = ctx.createLinearGradient(m1x, 0, m1x + barW, 0);
 spGrad.addColorStop(0, '#ffae2b'); spGrad.addColorStop(1, '#38e8ff');
 ctx.fillStyle = spGrad; ctx.fillRect(m1x, y + 72, barW * lenFrac, 18);
 ctx.strokeStyle = '#4e799e'; ctx.lineWidth = 1.2; ctx.strokeRect(m1x, y + 72, barW, 18);
 ctx.fillStyle = '#9bb5cc'; ctx.font = '10px monospace';
 ctx.fillText(`${winch.minLengthM}m`, m1x, y + 96);
 ctx.textAlign = 'right'; ctx.fillText(`${winch.maxLengthM}m`, m1x + barW, y + 96);
 // 2. Tension / snap-load meter
 const m2x = x + colW + 12;
 ctx.textAlign = 'left';
 ctx.fillStyle = '#7cc8ff'; ctx.font = 'bold 11px monospace'; ctx.fillText('TENSION / SNAP', m2x, y + 10);
 ctx.fillStyle = tColor; ctx.font = 'bold 20px monospace'; ctx.fillText(`${(tether.tensionN / 1000).toFixed(1)} kN`, m2x, y + 26);
 const st = tether.isSlack ? 'SLACK CYAN' : tether.tensionRatio >= TENSION_OVERLOAD_RATIO ? 'OVERLOAD!' : 'LOADED AMBER';
 ctx.font = 'bold 10px monospace'; ctx.fillText(`${st} · ${Math.round(tether.tensionRatio * 100)}%`, m2x, y + 52);
 const sw = (barW - 22) / 12;
 for (let i = 0; i < 12; i++) {
  ctx.fillStyle = tether.tensionRatio >= i / 12 ? tensionRatioToColor((i + 0.5) / 12) : '#152538';
  ctx.fillRect(m2x + i * (sw + 2), y + 72, sw, 18);
 }
 ctx.fillStyle = '#ffffff';
 ctx.fillRect(m2x + clamp(tether.peakTensionN / winch.snapLimitN, 0, 1) * barW - 1, y + 69, 2.5, 24);
 ctx.fillStyle = '#9bb5cc'; ctx.font = '10px monospace';
 ctx.fillText(`SNAP LIM ${(winch.snapLimitN / 1000).toFixed(1)}kN`, m2x, y + 96);
 // 3. Pendulum sway arc
 const m3cx = x + colW * 2.5, arcCy = y + 32, arcR = 56;
 ctx.textAlign = 'center';
 ctx.fillStyle = '#7cc8ff'; ctx.font = 'bold 11px monospace'; ctx.fillText('PENDULUM SWAY', m3cx, y + 10);
 ctx.lineWidth = 7; ctx.strokeStyle = '#1e334a';
 ctx.beginPath(); ctx.arc(m3cx, arcCy, arcR, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();
 ctx.strokeStyle = 'rgba(255,45,70,0.72)';
 ctx.beginPath(); ctx.arc(m3cx, arcCy, arcR, Math.PI * 0.16, Math.PI * 0.28); ctx.stroke();
 ctx.beginPath(); ctx.arc(m3cx, arcCy, arcR, Math.PI * 0.72, Math.PI * 0.84); ctx.stroke();
 const bobAng = Math.PI * 0.5 - clamp(tether.swayAngleRad, -1.05, 1.05) * 0.92;
 const bx = m3cx + Math.cos(bobAng) * arcR, by = arcCy + Math.sin(bobAng) * arcR;
 ctx.strokeStyle = tColor; ctx.lineWidth = 2.6;
 ctx.beginPath(); ctx.moveTo(m3cx, arcCy); ctx.lineTo(bx, by); ctx.stroke();
 ctx.fillStyle = tColor; ctx.beginPath(); ctx.arc(bx, by, 6.5, 0, Math.PI * 2); ctx.fill();
 ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
 const swayDeg = Math.round((tether.swayAngleRad * 180) / Math.PI);
 ctx.fillStyle = tether.resonanceLevel > 0.5 ? '#ff465a' : '#dcebf8'; ctx.font = 'bold 11px monospace';
 ctx.fillText(`${swayDeg >= 0 ? '+' : ''}${swayDeg}° · RES ${Math.round(tether.resonanceLevel * 100)}%`, m3cx, y + 98);
 // 4. CG-shift pip on plane silhouette
 const m4cx = x + colW * 3.5;
 ctx.fillStyle = '#7cc8ff'; ctx.font = 'bold 11px monospace'; ctx.fillText('CG SHIFT (%MAC)', m4cx, y + 10);
 ctx.save();
 ctx.translate(m4cx, y + 58);
 ctx.fillStyle = '#243a52'; ctx.strokeStyle = '#79b2df'; ctx.lineWidth = 1.4;
 ctx.beginPath();
 ctx.moveTo(0, -30); ctx.lineTo(6, -12); ctx.lineTo(36, 0); ctx.lineTo(36, 9);
 ctx.lineTo(5, 6); ctx.lineTo(4, 24); ctx.lineTo(14, 29); ctx.lineTo(14, 34);
 ctx.lineTo(-14, 34); ctx.lineTo(-14, 29); ctx.lineTo(-4, 24); ctx.lineTo(-5, 6);
 ctx.lineTo(-36, 9); ctx.lineTo(-36, 0); ctx.lineTo(-6, -12); ctx.closePath();
 ctx.fill(); ctx.stroke();
 ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
 ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.stroke();
 const cgY = ((plane.cgMacRatio - 0.22) / 0.26) * 26 - 10;
 ctx.fillStyle = plane.cgMacRatio > 0.40 ? '#ff465a' : '#a9ff68';
 ctx.beginPath(); ctx.arc(0, cgY, 5.2, 0, Math.PI * 2); ctx.fill();
 ctx.strokeStyle = '#09121d'; ctx.lineWidth = 1.4; ctx.stroke();
 ctx.restore();
 ctx.fillStyle = '#dcebf8'; ctx.font = 'bold 11px monospace';
 ctx.fillText(`${Math.round(plane.cgMacRatio * 100)}% MAC`, m4cx, y + 98);
 // Column dividers
 ctx.strokeStyle = 'rgba(84,156,214,0.25)'; ctx.lineWidth = 1;
 for (let d = 1; d <= 3; d++) {
  ctx.beginPath(); ctx.moveTo(x + colW * d, y + 10); ctx.lineTo(x + colW * d, y + h - 10); ctx.stroke();
 }
 ctx.restore();
}
export function renderCockpitDashboard(ctx, width, height, sim) {
 const dashH = 158, dashY = height - dashH - 10, dashX = 16, dashW = width - 32;
 ctx.save();
 const grad = ctx.createLinearGradient(0, dashY, 0, dashY + dashH);
 grad.addColorStop(0, 'rgba(18,30,46,0.94)'); grad.addColorStop(1, 'rgba(7,13,22,0.97)');
 ctx.fillStyle = grad;
 ctx.beginPath(); ctx.roundRect(dashX, dashY, dashW, dashH, 12); ctx.fill();
 ctx.strokeStyle = 'rgba(98,174,232,0.52)'; ctx.lineWidth = 2; ctx.stroke();
 ctx.strokeStyle = 'rgba(255,224,168,0.28)'; ctx.lineWidth = 1.2;
 ctx.beginPath(); ctx.moveTo(dashX + 20, dashY + 2); ctx.lineTo(dashX + dashW - 20, dashY + 2); ctx.stroke();
 ctx.restore();
 const plane = sim.plane, tether = sim.tether, gy = dashY + dashH * 0.5, gr = 54;
 const speedKt = Math.round(plane.airspeedMs * 1.94384);
 const altM = Math.max(0, Math.round(plane.pos.y));
 drawRoundGauge(ctx, dashX + 76, gy, gr, 'AIRSPEED', `${speedKt} KT`, clamp((speedKt - 30) / 180, 0, 1), plane.isStalling ? '#ff465a' : '#38e8ff', 8, `THR ${Math.round(plane.throttle * 100)}%`);
 drawAttitudeGauge(ctx, dashX + 204, gy, gr, plane.pitch, plane.roll);
 drawRoundGauge(ctx, dashX + 332, gy, gr, 'ALTIMETER', `${altM} M`, clamp(altM / 320, 0, 1), sim.warnings.terrain ? '#ff465a' : '#7ef5a6', 8, `G ${plane.gLoad.toFixed(1)}`);
 drawPhysicsStrip(ctx, dashX + 404, dashY + 20, dashW - 636, dashH - 40, sim);
 drawRoundGauge(ctx, dashX + dashW - 166, gy, gr, 'WINCH kN', `${(tether.tensionN / 1000).toFixed(1)}`, clamp(tether.tensionRatio, 0, 1), tensionRatioToColor(tether.tensionRatio), 8, tether.anchor.active ? 'PIVOT' : tether.isSlack ? 'SLACK' : 'TAUT');
 const lampX = dashX + dashW - 96;
 const lamps = [
  { label: 'STALL', lit: sim.warnings.stall, color: '#ff344d' },
  { label: 'SWAY RES', lit: sim.warnings.resonance, color: '#ff4b5e' },
  { label: 'OVERLOAD', lit: sim.warnings.overload, color: '#ff2d46' },
  { label: 'SLACK', lit: sim.warnings.slack, color: '#38e8ff' },
  { label: 'ANCHOR', lit: sim.warnings.anchor, color: '#ffae2b' },
 ];
 ctx.save();
 for (let i = 0; i < lamps.length; i++) {
  const l = lamps[i], ly = dashY + 18 + i * 25;
  ctx.fillStyle = l.lit ? l.color : '#101c2a';
  ctx.beginPath(); ctx.roundRect(lampX, ly, 82, 20, 4); ctx.fill();
  ctx.strokeStyle = l.lit ? '#ffffff' : '#2a4159'; ctx.lineWidth = l.lit ? 1.5 : 1; ctx.stroke();
  ctx.fillStyle = l.lit ? '#081018' : '#587490'; ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(l.label, lampX + 41, ly + 10.5);
 }
 ctx.restore();
}
