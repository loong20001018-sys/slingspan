// Course-parameterized analytical heightfield: ridged peaks, curving river with banks, flat airfield mesa.
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_END_Z, RUNWAY_HALF_WIDTH, RUNWAY_START_Z, WATER_LEVEL } from './physicsConstants.js';
import { clamp, lerp, smoothstep } from './vec3.js';
const DEFAULT_TERRAIN = { valleyWidth: 162, wallHeight: 235, northHeight: 268, ridgeAmp: 56, riverOffset: -214, riverAmp: 112, snowLine: 130, fieldBlend: 0.72 };
let activeTerrain = DEFAULT_TERRAIN;
export function setTerrainProfile(profile) {
 activeTerrain = profile || DEFAULT_TERRAIN;
}
export function riverCenterX(z, profile = activeTerrain) {
 const p = profile || DEFAULT_TERRAIN;
 return p.riverOffset + Math.sin(z * 0.0036) * p.riverAmp + Math.cos(z * 0.0017) * (p.riverAmp * 0.5);
}
function riverWidthAt(z) {
 return 30 + Math.sin(z * 0.0072 + 0.8) * 9;
}
function rawElevation(x, z, p = activeTerrain) {
 const rHalfW = riverWidthAt(z), riverDist = Math.abs(x - riverCenterX(z, p)), valleyDist = Math.abs(x);
 const wallRise = Math.pow(Math.max(0, (valleyDist - p.valleyWidth) / 470), 1.52) * p.wallHeight;
 const northPeaks = Math.pow(Math.max(0, (z - 890) / 610), 1.46) * p.northHeight;
 const southRidge = Math.pow(Math.max(0, (-z - 840) / 680), 1.45) * (p.wallHeight * 0.74);
 const r1 = 1 - Math.abs(Math.sin(x * 0.0044 + z * 0.0029));
 const r2 = 1 - Math.abs(Math.cos(x * 0.0031 - z * 0.0049));
 const detail = (r1 * r1 * p.ridgeAmp + r2 * r2 * (p.ridgeAmp * 0.78)) - 22 + Math.sin(x * 0.012 - z * 0.009) * 12 + Math.cos(x * 0.019 + z * 0.016) * 5;
 let h = 15 + wallRise + northPeaks + southRidge + detail * (0.24 + 0.76 * smoothstep(82, 305, valleyDist));
 h -= (1 - smoothstep(rHalfW * 0.72, rHalfW * 3.3, riverDist)) * 38;
 const padX = Math.max(0, Math.abs(x - RUNWAY_CENTER_X) - (RUNWAY_HALF_WIDTH + 32));
 const padZ = Math.max(0, Math.max(RUNWAY_START_Z - 75 - z, z - (RUNWAY_END_Z + 75)));
 return lerp(h, RUNWAY_ELEVATION, 1 - smoothstep(0, 110, Math.hypot(padX, padZ)));
}
export function sampleTerrain(x, z, profile = activeTerrain) {
 const p = profile || DEFAULT_TERRAIN;
 const h = rawElevation(x, z, p), eps = 5.5;
 const nx = h - rawElevation(x + eps, z, p), ny = eps, nz = h - rawElevation(x, z + eps, p);
 const inv = 1 / Math.hypot(nx, ny, nz);
 const normal = { x: nx * inv, y: ny * inv, z: nz * inv };
 const rDist = Math.abs(x - riverCenterX(z, p)), rHalfW = riverWidthAt(z);
 const isWater = h <= WATER_LEVEL + 0.35;
 return {
  height: isWater ? WATER_LEVEL : h,
  rawHeight: h, normal,
  slope: clamp(1 - normal.y, 0, 1),
  isWater,
  bankFactor: isWater ? 0 : 1 - smoothstep(rHalfW * 0.9, rHalfW * 2.5, rDist),
  onRunway: Math.abs(x - RUNWAY_CENTER_X) <= RUNWAY_HALF_WIDTH + 3 && z >= RUNWAY_START_Z - 4 && z <= RUNWAY_END_Z + 4,
 };
}
