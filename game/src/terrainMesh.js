// Golden-hour 3D heightfield terrain mesh: field patches, turquoise riverbanks, stratified cliffs, snow peaks, warm fog.
import { projectPoint } from './cameraMath.js';
import { WATER_LEVEL } from './physicsConstants.js';
import { sampleTerrain } from './terrainHeight.js';
import { clamp, dot3, lerp, norm3 } from './vec3.js';
const hexRgb = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
function biomeRgb(wx, wz, h, sl, wat, bnk, rwy, course) {
 const pal = course.palette, tc = course.terrain;
 if (wat) { const rp = Math.sin(wx * 0.055 + wz * 0.045) * 14; return [pal.water[0] + rp * 0.4, pal.water[1] + rp, pal.water[2] + rp * 1.1]; }
 if (rwy) return [92, 128, 76];
 const fx = Math.floor((wx + 1800) / 115), fz = Math.floor((wz + 1800) / 135);
 const hash = Math.abs(Math.sin(fx * 12.9898 + fz * 78.233) * 43758.5453) % 1;
 const fMix = tc.fieldBlend * clamp(1 - (h - 14) / 46, 0, 1) * clamp(1 - sl * 3.8, 0, 1);
 const org = 0.5 + 0.5 * Math.sin(wx * 0.011 + wz * 0.008) * Math.cos(wx * 0.006 - wz * 0.013);
 let r = lerp(pal.pine[0], pal.meadow[0], org), g = lerp(pal.pine[1], pal.meadow[1], org), b = lerp(pal.pine[2], pal.meadow[2], org);
 if (fMix > 0.05) {
  const tg = hash > 0.64 ? pal.wheat : hash > 0.28 ? pal.meadow : [pal.meadow[0] + 24, pal.meadow[1] + 18, pal.meadow[2] - 8];
  r = lerp(r, tg[0], fMix * 0.82); g = lerp(g, tg[1], fMix * 0.82); b = lerp(b, tg[2], fMix * 0.82);
 }
 if (bnk > 0.05 && h < 24) {
  const gr = clamp((1 - h / 13) * bnk, 0, 1), pt = clamp(bnk * 0.8, 0, 1);
  r = lerp(lerp(r, pal.pine[0], pt * 0.55), 214, gr); g = lerp(lerp(g, pal.pine[1], pt * 0.55), 192, gr); b = lerp(lerp(b, pal.pine[2], pt * 0.55), 146, gr);
 }
 if (h > 56) {
  const rt = clamp((h - 56) / 64, 0, 1), st = Math.sin(h * 0.14 + wx * 0.008) * 18;
  r = lerp(r, pal.rock[0] + st, rt); g = lerp(g, pal.rock[1] + st * 0.85, rt); b = lerp(b, pal.rock[2] + st * 0.65, rt);
 }
 if (sl > 0.2) {
  const ct = clamp((sl - 0.2) / 0.28, 0, 1), st = Math.sin(h * 0.18) * 20;
  r = lerp(r, pal.rock[0] - 12 + st, ct); g = lerp(g, pal.rock[1] - 14 + st * 0.75, ct); b = lerp(b, pal.rock[2] - 10 + st * 0.55, ct);
 }
 const sln = tc.snowLine + Math.sin(wx * 0.007 - wz * 0.006) * 16;
 if (h > sln && sl < 0.52) {
  const sn = clamp(((h - sln) / 34) * (1 - sl * 1.25), 0, 1);
  r = lerp(r, 246, sn); g = lerp(g, 250, sn); b = lerp(b, 255, sn);
 }
 return [r, g, b];
}
export function renderTerrainMesh(ctx, cam, course, timeSec) {
 const pal = course.palette, sun = norm3({ x: pal.sunDir.x * 1.45, y: pal.sunDir.y * 0.96, z: pal.sunDir.z * 0.78 }), fog = hexRgb(pal.fogColor);
 const step = 38, hc = 23, hr = 24, cols = hc * 2 + 1, rows = hr * 2 + 1;
 const cx0 = Math.round((cam.pos.x + cam.forward.x * 540) / step) * step, cz0 = Math.round((cam.pos.z + cam.forward.z * 540) / step) * step;
 const verts = new Array(rows * cols);
 for (let r = 0; r < rows; r++) {
  const wz = cz0 + (r - hr) * step;
  for (let c = 0; c < cols; c++) {
   const wx = cx0 + (c - hc) * step, s = sampleTerrain(wx, wz, course.terrain);
   verts[r * cols + c] = { wx, wz, h: s.height, n: s.normal, sl: s.slope, w: s.isWater, bk: s.bankFactor, rw: s.onRunway, pr: projectPoint(cam, { x: wx, y: s.height, z: wz }) };
  }
 }
 const quads = [], mg = 130;
 for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
  const a = verts[r * cols + c], b = verts[r * cols + c + 1], d = verts[(r + 1) * cols + c + 1], e = verts[(r + 1) * cols + c];
  if (!a.pr.visible || !b.pr.visible || !d.pr.visible || !e.pr.visible) continue;
  if (Math.max(a.pr.sx, b.pr.sx, d.pr.sx, e.pr.sx) < -mg || Math.min(a.pr.sx, b.pr.sx, d.pr.sx, e.pr.sx) > cam.width + mg) continue;
  if (Math.max(a.pr.sy, b.pr.sy, d.pr.sy, e.pr.sy) < -mg || Math.min(a.pr.sy, b.pr.sy, d.pr.sy, e.pr.sy) > cam.height + mg) continue;
  const az = (a.pr.cz + b.pr.cz + d.pr.cz + e.pr.cz) * 0.25;
  if (az <= 2250) quads.push({ a, b, d, e, az });
 }
 quads.sort((x, y) => y.az - x.az);
 const gl = Math.sin(timeSec * 1.9) * 0.08;
 for (let i = 0; i < quads.length; i++) {
  const { a, b, d, e, az } = quads[i];
  const ah = (a.h + b.h + d.h + e.h) * 0.25, wat = ah <= WATER_LEVEL + 0.55 && (a.w || b.w || d.w || e.w);
  const ndl = clamp(dot3({ x: (a.n.x + b.n.x + d.n.x + e.n.x) * 0.25, y: (a.n.y + b.n.y + d.n.y + e.n.y) * 0.25, z: (a.n.z + b.n.z + d.n.z + e.n.z) * 0.25 }, sun), 0, 1);
  const awz = (a.wz + b.wz + d.wz + e.wz) * 0.25;
  const base = biomeRgb((a.wx + b.wx + d.wx + e.wx) * 0.25, awz, ah, (a.sl + b.sl + d.sl + e.sl) * 0.25, wat, (a.bk + b.bk + d.bk + e.bk) * 0.25, a.rw || b.rw || d.rw || e.rw, course);
  const sc = (1 - ndl) * 0.22, wl = wat ? 0.98 + ndl * 0.36 + gl * Math.sin(awz * 0.03) : 0.56 + ndl * 0.78, ft = clamp((az - 700) / 1450, 0, 0.76);
  const col = `rgb(${Math.round(lerp(clamp(base[0] * wl + ndl * 30, 0, 255), fog[0], ft))},${Math.round(lerp(clamp(base[1] * wl + ndl * 20, 0, 255), fog[1], ft))},${Math.round(lerp(clamp(base[2] * (wl + sc * 0.45) + sc * 32, 0, 255), fog[2], ft))})`;
  ctx.fillStyle = ctx.strokeStyle = col; ctx.lineWidth = 0.85;
  ctx.beginPath(); ctx.moveTo(a.pr.sx, a.pr.sy); ctx.lineTo(b.pr.sx, b.pr.sy); ctx.lineTo(d.pr.sx, d.pr.sy); ctx.lineTo(e.pr.sx, e.pr.sy); ctx.closePath(); ctx.fill(); ctx.stroke();
 }
}
