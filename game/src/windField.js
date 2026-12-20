// Spatial 3D wind vector field: laminar valley wind, altitude shear, ridge updrafts, harmonic gusts.
import { clamp } from './vec3.js';
export function sampleWindField(windCfg, x, y, z, timeSec) {
 const shear = 1 + clamp(Math.max(0, y) * windCfg.shearGradient * 0.08, 0, 1.4);
 const p1 = timeSec * windCfg.gustFreq * Math.PI * 2 + x * 0.0045 + z * 0.0032;
 const p2 = timeSec * windCfg.gustFreq * 1.63 * Math.PI * 2 - x * 0.0028 + z * 0.0051;
 const wallProx = Math.exp(-Math.pow((Math.abs(x) - 340) / 170, 2));
 const updraft = wallProx * (0.5 + 0.5 * Math.sin(z * 0.0055 + timeSec * 0.45)) * windCfg.thermalStrength;
 return {
  x: windCfg.baseWindVec.x * shear + (Math.sin(p1) * 0.65 + Math.cos(p2) * 0.35) * windCfg.gustAmp,
  y: windCfg.baseWindVec.y + updraft + Math.sin(p2) * windCfg.gustAmp * 0.14,
  z: windCfg.baseWindVec.z * shear + (Math.cos(p1 * 0.85) * 0.6 + Math.sin(p2 * 1.1) * 0.4) * windCfg.gustAmp * 0.7,
 };
}
