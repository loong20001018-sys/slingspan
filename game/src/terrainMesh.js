// Solid-shaded 3D heightfield terrain mesh: forest/meadow contrast, rock cliffs, snow peaks, winding riverbanks, fog.
import { projectPoint } from './cameraMath.js';
import { WATER_LEVEL } from './physicsConstants.js';
import { sampleTerrain } from './terrainHeight.js';
import { clamp, dot3, lerp, norm3 } from './vec3.js';
function parseHexRgb(hex) {
 const v = parseInt(hex.slice(1), 16);
 return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function biomeColorRgb(wx, wz, h, slope, isWater, bankFactor, onRunway) {
 if (isWater) {
  const rip = Math.sin(wx * 0.06 + wz * 0.04) * 8;
  return [14 + rip * 0.3, 62 + rip, 114 + rip * 1.2];
 }
 if (onRunway) return [64, 80, 56];
 const patch = 0.5 + 0.5 * Math.sin(wx * 0.011 + wz * 0.008) * Math.cos(wx * 0.006 - wz * 0.013);
 let r = lerp(34, 78, patch), g = lerp(64, 108, patch), b = lerp(38, 52, patch);
 if (bankFactor > 0.05 && h < 22) {
  const gr = clamp((1 - h / 12) * bankFactor, 0, 1), pt = clamp(bankFactor * 0.85, 0, 1);
  r = lerp(lerp(r, 28, pt * 0.65), 94, gr);
  g = lerp(lerp(g, 56, pt * 0.65), 88, gr);
  b = lerp(lerp(b, 36, pt * 0.65), 76, gr);
 }
 if (h > 62) {
  const rt = clamp((h - 62) / 68, 0, 1), st = Math.sin(h * 0.14 + wx * 0.008) * 14;
  r = lerp(r, 92 + st, rt); g = lerp(g, 88 + st * 0.8, rt); b = lerp(b, 84 + st * 0.6, rt);
 }
 if (slope > 0.22) {
  const ct = clamp((slope - 0.22) / 0.28, 0, 1), st = Math.sin(h * 0.18) * 16;
  r = lerp(r, 82 + st, ct); g = lerp(g, 74 + st * 0.7, ct); b = lerp(b, 70 + st * 0.5, ct);
 }
 const snowLine = 132 + Math.sin(wx * 0.007 - wz * 0.006) * 16;
 if (h > snowLine && slope < 0.48) {
  const sn = clamp(((h - snowLine) / 38) * (1 - slope * 1.45), 0, 1);
  r = lerp(r, 234, sn); g = lerp(g, 240, sn); b = lerp(b, 249, sn);
 }
 return [r, g, b];
}
export function renderTerrainMesh(ctx, cam, windCfg, timeSec) {
 const sunDir = norm3({ x: windCfg.sunDir.x * 1.45, y: windCfg.sunDir.y * 0.92, z: windCfg.sunDir.z * 0.75 });
 const fogRgb = parseHexRgb(windCfg.fogColor);
 const step = 38, halfCols = 23, halfRows = 24, cols = halfCols * 2 + 1, rows = halfRows * 2 + 1;
 const cx0 = Math.round((cam.pos.x + cam.forward.x * 540) / step) * step;
 const cz0 = Math.round((cam.pos.z + cam.forward.z * 540) / step) * step;
 const verts = new Array(rows * cols);
 for (let r = 0; r < rows; r++) {
  const wz = cz0 + (r - halfRows) * step;
  for (let c = 0; c < cols; c++) {
   const wx = cx0 + (c - halfCols) * step, s = sampleTerrain(wx, wz);
   verts[r * cols + c] = {
    wx, wz, h: s.height, normal: s.normal, slope: s.slope, isWater: s.isWater,
    bankFactor: s.bankFactor, onRunway: s.onRunway, pr: projectPoint(cam, { x: wx, y: s.height, z: wz }),
   };
  }
 }
 const quads = [], margin = 130;
 for (let r = 0; r < rows - 1; r++) {
  for (let c = 0; c < cols - 1; c++) {
   const v00 = verts[r * cols + c], v10 = verts[r * cols + c + 1], v11 = verts[(r + 1) * cols + c + 1], v01 = verts[(r + 1) * cols + c];
   if (!v00.pr.visible || !v10.pr.visible || !v11.pr.visible || !v01.pr.visible) continue;
   if (Math.max(v00.pr.sx, v10.pr.sx, v11.pr.sx, v01.pr.sx) < -margin || Math.min(v00.pr.sx, v10.pr.sx, v11.pr.sx, v01.pr.sx) > cam.width + margin) continue;
   if (Math.max(v00.pr.sy, v10.pr.sy, v11.pr.sy, v01.pr.sy) < -margin || Math.min(v00.pr.sy, v10.pr.sy, v11.pr.sy, v01.pr.sy) > cam.height + margin) continue;
   const avgZ = (v00.pr.cz + v10.pr.cz + v11.pr.cz + v01.pr.cz) * 0.25;
   if (avgZ > 2200) continue;
   quads.push({ v00, v10, v11, v01, avgZ });
  }
 }
 quads.sort((a, b) => b.avgZ - a.avgZ);
 const glint = Math.sin(timeSec * 1.9) * 0.08;
 for (let i = 0; i < quads.length; i++) {
  const { v00, v10, v11, v01, avgZ } = quads[i];
  const avgX = (v00.wx + v10.wx + v11.wx + v01.wx) * 0.25;
  const avgWz = (v00.wz + v10.wz + v11.wz + v01.wz) * 0.25;
  const avgH = (v00.h + v10.h + v11.h + v01.h) * 0.25;
  const avgSlope = (v00.slope + v10.slope + v11.slope + v01.slope) * 0.25;
  const avgBank = (v00.bankFactor + v10.bankFactor + v11.bankFactor + v01.bankFactor) * 0.25;
  const isWater = avgH <= WATER_LEVEL + 0.55 && (v00.isWater || v10.isWater || v11.isWater || v01.isWater);
  const onRunway = v00.onRunway || v10.onRunway || v11.onRunway || v01.onRunway;
  const ndl = clamp(dot3({
   x: (v00.normal.x + v10.normal.x + v11.normal.x + v01.normal.x) * 0.25,
   y: (v00.normal.y + v10.normal.y + v11.normal.y + v01.normal.y) * 0.25,
   z: (v00.normal.z + v10.normal.z + v11.normal.z + v01.normal.z) * 0.25,
  }, sunDir), 0, 1);
  const base = biomeColorRgb(avgX, avgWz, avgH, avgSlope, isWater, avgBank, onRunway);
  const cool = (1 - ndl) * 0.32;
  const warm = isWater ? 0.8 + ndl * 0.45 + glint * Math.sin(avgWz * 0.03) : 0.30 + ndl * 0.92;
  const fogT = clamp((avgZ - 620) / 1450, 0, 0.84);
  const rr = Math.round(lerp(clamp(base[0] * warm + ndl * 14, 0, 255), fogRgb[0], fogT));
  const gg = Math.round(lerp(clamp(base[1] * warm + ndl * 6, 0, 255), fogRgb[1], fogT));
  const bb = Math.round(lerp(clamp(base[2] * (warm + cool * 0.55) + cool * 26, 0, 255), fogRgb[2], fogT));
  const col = `rgb(${rr},${gg},${bb})`;
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(v00.pr.sx, v00.pr.sy); ctx.lineTo(v10.pr.sx, v10.pr.sy);
  ctx.lineTo(v11.pr.sx, v11.pr.sy); ctx.lineTo(v01.pr.sx, v01.pr.sy);
  ctx.closePath(); ctx.fill(); ctx.stroke();
 }
}
