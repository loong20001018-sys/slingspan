// Atmospheric sky gradient, sun glow, horizon haze, and 3D projected sunlit cloud banks.
import { projectPoint } from './cameraMath.js';
import { addScaled3, clamp, norm3 } from './vec3.js';
const CLOUD_BANKS = [
 { x: -580, y: 310, z: 620, rx: 145, ry: 34, puffs: 4 },
 { x: 460, y: 340, z: 980, rx: 180, ry: 42, puffs: 5 },
 { x: -160, y: 390, z: 1420, rx: 220, ry: 48, puffs: 5 },
 { x: 780, y: 295, z: 320, rx: 140, ry: 32, puffs: 4 },
 { x: -820, y: 325, z: 120, rx: 155, ry: 36, puffs: 4 },
 { x: 240, y: 360, z: -420, rx: 165, ry: 38, puffs: 4 },
 { x: -340, y: 330, z: 1050, rx: 170, ry: 36, puffs: 4 },
 { x: 640, y: 380, z: 1560, rx: 210, ry: 45, puffs: 5 },
 { x: -720, y: 360, z: 1320, rx: 195, ry: 44, puffs: 4 },
];
export function renderSkyAndClouds(ctx, cam, windCfg, timeSec) {
 const { width, height } = cam;
 const hp = projectPoint(cam, addScaled3(cam.pos, { x: cam.forward.x, y: 0, z: cam.forward.z }, 2000));
 const horizonY = hp.visible ? clamp(hp.sy, height * 0.12, height * 0.78) : height * 0.44;
 const grad = ctx.createLinearGradient(0, 0, 0, Math.max(height * 0.65, horizonY + 120));
 grad.addColorStop(0.0, windCfg.skyTop);
 grad.addColorStop(0.54, windCfg.skyMid);
 grad.addColorStop(0.88, windCfg.skyHorizon);
 grad.addColorStop(1.0, windCfg.fogColor);
 ctx.fillStyle = grad;
 ctx.fillRect(0, 0, width, height);
 const sunDir = norm3(windCfg.sunDir, { x: 0.4, y: 0.32, z: 0.85 });
 const sp = projectPoint(cam, addScaled3(cam.pos, sunDir, 3200));
 if (sp.visible && sp.sx > -220 && sp.sx < width + 220 && sp.sy > -220 && sp.sy < height + 220) {
  const halo = ctx.createRadialGradient(sp.sx, sp.sy, 8, sp.sx, sp.sy, 190);
  halo.addColorStop(0, 'rgba(255,250,224,0.95)');
  halo.addColorStop(0.16, 'rgba(255,222,148,0.55)');
  halo.addColorStop(0.55, 'rgba(255,178,102,0.16)');
  halo.addColorStop(1, 'rgba(255,178,102,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 190, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = windCfg.sunColor;
  ctx.beginPath(); ctx.arc(sp.sx, sp.sy, 22, 0, Math.PI * 2); ctx.fill();
 }
 const band = ctx.createLinearGradient(0, horizonY - 70, 0, horizonY + 90);
 band.addColorStop(0, 'rgba(255,214,165,0)');
 band.addColorStop(0.5, 'rgba(255,214,165,0.22)');
 band.addColorStop(1, 'rgba(217,181,151,0)');
 ctx.fillStyle = band;
 ctx.fillRect(0, horizonY - 70, width, 160);
 const driftX = windCfg.baseWindVec.x * timeSec * 1.4;
 const driftZ = windCfg.baseWindVec.z * timeSec * 1.4;
 const projected = [];
 for (const c of CLOUD_BANKS) {
  const cx = ((c.x + driftX + 1400) % 2800) - 1400;
  const cz = ((c.z + driftZ + 1200) % 3000) - 800;
  const pr = projectPoint(cam, { x: cx, y: c.y, z: cz });
  if (pr.visible && pr.cz > 80 && pr.cz < 2900) projected.push({ c, pr });
 }
 projected.sort((a, b) => b.pr.cz - a.pr.cz);
 for (const { c, pr } of projected) {
  const wPx = c.rx * pr.scale, hPx = c.ry * pr.scale;
  if (wPx < 4) continue;
  const alpha = clamp(1 - (pr.cz - 1400) / 1600, 0.18, 0.78);
  ctx.fillStyle = `rgba(116,134,164,${alpha * 0.42})`;
  for (let p = 0; p < c.puffs; p++) {
   const f = (p / (c.puffs - 1) - 0.5) * 1.45, r = hPx * (0.85 - Math.abs(f) * 0.34);
   ctx.beginPath(); ctx.ellipse(pr.sx + f * wPx * 0.62, pr.sy + r * 0.25, r * 1.45, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = `rgba(255,246,232,${alpha * 0.86})`;
  for (let p = 0; p < c.puffs; p++) {
   const f = (p / (c.puffs - 1) - 0.5) * 1.35, r = hPx * (0.95 - Math.abs(f) * 0.36);
   ctx.beginPath(); ctx.ellipse(pr.sx + f * wPx * 0.58, pr.sy - r * 0.14, r * 1.32, r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
  }
 }
}
