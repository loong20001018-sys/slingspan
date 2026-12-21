// Radiant golden-hour sky gradient, warm sun bloom, horizon glow, and bright sunlit 3D cumulus clouds.
import { projectPoint } from './cameraMath.js';
import { addScaled3, clamp, norm3 } from './vec3.js';
const CLOUDS = [[-580, 310, 620, 145, 34, 4], [460, 340, 980, 185, 42, 5], [-160, 390, 1420, 225, 48, 5], [780, 295, 320, 145, 32, 4], [-820, 325, 120, 160, 36, 4], [240, 360, -420, 165, 38, 4], [-340, 330, 1050, 175, 36, 4], [640, 380, 1560, 215, 45, 5], [-720, 360, 1320, 195, 44, 4]];
export function renderSkyAndClouds(ctx, cam, pal, windCfg, timeSec) {
 const { width, height } = cam;
 const hp = projectPoint(cam, addScaled3(cam.pos, { x: cam.forward.x, y: 0, z: cam.forward.z }, 2000));
 const hY = hp.visible ? clamp(hp.sy, height * 0.12, height * 0.78) : height * 0.44;
 const g = ctx.createLinearGradient(0, 0, 0, Math.max(height * 0.65, hY + 130));
 g.addColorStop(0, pal.skyTop); g.addColorStop(0.46, pal.skyMid); g.addColorStop(0.84, pal.skyHorizon); g.addColorStop(1, '#fff0cc');
 ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
 const sp = projectPoint(cam, addScaled3(cam.pos, norm3(pal.sunDir, { x: 0.46, y: 0.34, z: 0.82 }), 3200));
 if (sp.visible && sp.sx > -260 && sp.sx < width + 260 && sp.sy > -260 && sp.sy < height + 260) {
  const hl = ctx.createRadialGradient(sp.sx, sp.sy, 12, sp.sx, sp.sy, 270);
  hl.addColorStop(0, 'rgba(255,254,238,1)'); hl.addColorStop(0.2, 'rgba(255,232,162,0.78)'); hl.addColorStop(0.55, 'rgba(255,196,112,0.3)'); hl.addColorStop(1, 'rgba(255,196,112,0)');
  ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 270, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pal.sunColor; ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 28, 0, Math.PI * 2); ctx.fill();
 }
 const bd = ctx.createLinearGradient(0, hY - 95, 0, hY + 95);
 bd.addColorStop(0, 'rgba(255,232,174,0)'); bd.addColorStop(0.5, 'rgba(255,236,184,0.46)'); bd.addColorStop(1, 'rgba(248,224,186,0)');
 ctx.fillStyle = bd; ctx.fillRect(0, hY - 95, width, 190);
 const dX = windCfg.baseWindVec.x * timeSec * 1.4, dZ = windCfg.baseWindVec.z * timeSec * 1.4, proj = [];
 for (const c of CLOUDS) {
  const pr = projectPoint(cam, { x: ((c[0] + dX + 1400) % 2800) - 1400, y: c[1], z: ((c[2] + dZ + 1200) % 3000) - 800 });
  if (pr.visible && pr.cz > 80 && pr.cz < 2900) proj.push({ c, pr });
 }
 proj.sort((a, b) => b.pr.cz - a.pr.cz);
 for (const { c, pr } of proj) {
  const wPx = c[3] * pr.scale, hPx = c[4] * pr.scale, pf = c[5];
  if (wPx < 4) continue;
  const al = clamp(1 - (pr.cz - 1450) / 1600, 0.25, 0.92);
  for (const [col, mult, yOff, rxM, ryM] of [[`rgba(162,178,208,${al * 0.4})`, 1.45, 0.24, 1.45, 0.72], [`rgba(255,252,242,${al * 0.95})`, 1.35, -0.14, 1.32, 0.75]]) {
   ctx.fillStyle = col;
   for (let p = 0; p < pf; p++) {
    const f = (p / (pf - 1) - 0.5) * mult, r = hPx * (0.9 - Math.abs(f) * 0.35);
    ctx.beginPath(); ctx.ellipse(pr.sx + f * wPx * 0.6, pr.sy + r * yOff, r * rxM, r * ryM, 0, 0, Math.PI * 2); ctx.fill();
   }
  }
 }
}
