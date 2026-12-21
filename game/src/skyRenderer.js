// Golden-hour sky gradient, radiant sun glow, warm horizon haze, and sunlit 3D cumulus clouds.
import { projectPoint } from './cameraMath.js';
import { addScaled3, clamp, norm3 } from './vec3.js';
const CLOUDS = [[-580, 310, 620, 145, 34, 4], [460, 340, 980, 185, 42, 5], [-160, 390, 1420, 225, 48, 5], [780, 295, 320, 145, 32, 4], [-820, 325, 120, 160, 36, 4], [240, 360, -420, 165, 38, 4], [-340, 330, 1050, 175, 36, 4], [640, 380, 1560, 215, 45, 5], [-720, 360, 1320, 195, 44, 4]];
export function renderSkyAndClouds(ctx, cam, pal, windCfg, timeSec) {
 const { width, height } = cam;
 const hp = projectPoint(cam, addScaled3(cam.pos, { x: cam.forward.x, y: 0, z: cam.forward.z }, 2000));
 const hY = hp.visible ? clamp(hp.sy, height * 0.12, height * 0.78) : height * 0.44;
 const g = ctx.createLinearGradient(0, 0, 0, Math.max(height * 0.65, hY + 120));
 g.addColorStop(0, pal.skyTop); g.addColorStop(0.5, pal.skyMid); g.addColorStop(0.86, pal.skyHorizon); g.addColorStop(1, pal.fogColor);
 ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
 const sp = projectPoint(cam, addScaled3(cam.pos, norm3(pal.sunDir, { x: 0.46, y: 0.34, z: 0.82 }), 3200));
 if (sp.visible && sp.sx > -240 && sp.sx < width + 240 && sp.sy > -240 && sp.sy < height + 240) {
  const hl = ctx.createRadialGradient(sp.sx, sp.sy, 10, sp.sx, sp.sy, 225);
  hl.addColorStop(0, 'rgba(255,253,234,0.98)'); hl.addColorStop(0.18, 'rgba(255,228,158,0.68)'); hl.addColorStop(0.55, 'rgba(255,186,104,0.22)'); hl.addColorStop(1, 'rgba(255,186,104,0)');
  ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 225, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sunColor; ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 25, 0, Math.PI * 2); ctx.fill();
 }
 const bd = ctx.createLinearGradient(0, hY - 80, 0, hY + 90);
 bd.addColorStop(0, 'rgba(255,224,168,0)'); bd.addColorStop(0.5, 'rgba(255,226,170,0.34)'); bd.addColorStop(1, 'rgba(235,208,172,0)');
 ctx.fillStyle = bd; ctx.fillRect(0, hY - 80, width, 170);
 const dX = windCfg.baseWindVec.x * timeSec * 1.4, dZ = windCfg.baseWindVec.z * timeSec * 1.4, proj = [];
 for (const c of CLOUDS) {
  const pr = projectPoint(cam, { x: ((c[0] + dX + 1400) % 2800) - 1400, y: c[1], z: ((c[2] + dZ + 1200) % 3000) - 800 });
  if (pr.visible && pr.cz > 80 && pr.cz < 2900) proj.push({ c, pr });
 }
 proj.sort((a, b) => b.pr.cz - a.pr.cz);
 for (const { c, pr } of proj) {
  const wPx = c[3] * pr.scale, hPx = c[4] * pr.scale, pf = c[5];
  if (wPx < 4) continue;
  const al = clamp(1 - (pr.cz - 1450) / 1600, 0.22, 0.88);
  for (const [col, mult, yOff, rxM, ryM] of [[`rgba(146,166,198,${al * 0.42})`, 1.45, 0.24, 1.45, 0.72], [`rgba(255,250,238,${al * 0.92})`, 1.35, -0.14, 1.32, 0.75]]) {
   ctx.fillStyle = col;
   for (let p = 0; p < pf; p++) {
    const f = (p / (pf - 1) - 0.5) * mult, r = hPx * (0.9 - Math.abs(f) * 0.35);
    ctx.beginPath(); ctx.ellipse(pr.sx + f * wPx * 0.6, pr.sy + r * yOff, r * rxM, r * ryM, 0, 0, Math.PI * 2); ctx.fill();
   }
  }
 }
}
