// Analytical heightfield: ridged canyon peaks, snow backdrop, curving river with banks, flat airfield mesa.
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_END_Z, RUNWAY_HALF_WIDTH, RUNWAY_START_Z, WATER_LEVEL } from './physicsConstants.js';
import { clamp, lerp, smoothstep } from './vec3.js';
export function riverCenterX(z) {
 return -218 + Math.sin(z * 0.0036) * 112 + Math.cos(z * 0.0017) * 56;
}
function riverWidthAt(z) {
 return 28 + Math.sin(z * 0.0072 + 0.8) * 8;
}
function rawElevation(x, z) {
 const rHalfW = riverWidthAt(z), riverDist = Math.abs(x - riverCenterX(z)), valleyDist = Math.abs(x);
 const wallRise = Math.pow(Math.max(0, (valleyDist - 155) / 480), 1.55) * 235;
 const northPeaks = Math.pow(Math.max(0, (z - 900) / 620), 1.48) * 265;
 const southRidge = Math.pow(Math.max(0, (-z - 840) / 680), 1.45) * 175;
 const r1 = 1 - Math.abs(Math.sin(x * 0.0044 + z * 0.0029));
 const r2 = 1 - Math.abs(Math.cos(x * 0.0031 - z * 0.0049));
 const detail = (r1 * r1 * 56 + r2 * r2 * 44) - 24 + Math.sin(x * 0.012 - z * 0.009) * 13 + Math.cos(x * 0.019 + z * 0.016) * 6;
 let h = 15 + wallRise + northPeaks + southRidge + detail * (0.24 + 0.76 * smoothstep(80, 310, valleyDist));
 h -= (1 - smoothstep(rHalfW * 0.7, rHalfW * 3.4, riverDist)) * 38;
 const padX = Math.max(0, Math.abs(x - RUNWAY_CENTER_X) - (RUNWAY_HALF_WIDTH + 32));
 const padZ = Math.max(0, Math.max(RUNWAY_START_Z - 75 - z, z - (RUNWAY_END_Z + 75)));
 return lerp(h, RUNWAY_ELEVATION, 1 - smoothstep(0, 110, Math.hypot(padX, padZ)));
}
export function sampleTerrain(x, z) {
 const h = rawElevation(x, z), eps = 5.5;
 const nx = h - rawElevation(x + eps, z), ny = eps, nz = h - rawElevation(x, z + eps);
 const inv = 1 / Math.hypot(nx, ny, nz);
 const normal = { x: nx * inv, y: ny * inv, z: nz * inv };
 const rDist = Math.abs(x - riverCenterX(z)), rHalfW = riverWidthAt(z);
 const isWater = h <= WATER_LEVEL + 0.35;
 return {
  height: isWater ? WATER_LEVEL : h,
  rawHeight: h,
  normal,
  slope: clamp(1 - normal.y, 0, 1),
  isWater,
  bankFactor: isWater ? 0 : 1 - smoothstep(rHalfW * 0.9, rHalfW * 2.5, rDist),
  onRunway: Math.abs(x - RUNWAY_CENTER_X) <= RUNWAY_HALF_WIDTH + 3 && z >= RUNWAY_START_Z - 4 && z <= RUNWAY_END_Z + 4,
 };
}
