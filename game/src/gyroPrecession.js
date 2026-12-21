// Coupled gyroscopic precession ODE: fast rotor spin resists swing-plane change and precesses whip on reel-in.
import { clamp, clampLen3, cross3, dot3, len3, norm3, scale3, sub3 } from './vec3.js';
export const MAX_PRECESSION_FORCE_N = 4600;
export function createGyroState(cfg) {
 return { spinRpm: Math.round(2400 * (cfg.spinGain || 1)), spinRad: 0, precessionForceN: { x: 0, y: 0, z: 0 }, precessionDir: { x: 0, y: 1, z: 0 }, precessionMagN: 0, precessionSteerNorm: 0, planeResistance: 0 };
}
export function stepGyroPrecession(gyro, cfg, dPos, dVel, wind, pPos, pVel, toHitch, pBasis, reelRate, lenM, subDt) {
 const airSpd = len3(sub3(dVel, wind)), sg = cfg.spinGain || 1, gi = cfg.gyroInertia || 1.2;
 const tgt = clamp(850 + airSpd * 48 * sg + Math.max(0, -reelRate) * 65 * sg, 550, 7200);
 gyro.spinRpm = clamp(gyro.spinRpm + (tgt - gyro.spinRpm) * clamp(subDt * (2.6 + (reelRate < -1 ? 2.2 : 0)), 0, 0.45), 400, 7400);
 const wSpin = (gyro.spinRpm * Math.PI * 2) / 60;
 gyro.spinRad = (gyro.spinRad + wSpin * 0.08 * subDt) % (Math.PI * 2);
 const rV = sub3(dPos, pPos), rL = Math.max(6, len3(rV)), omSw = scale3(cross3(rV, sub3(dVel, pVel)), 1 / (rL * rL));
 const sAxis = { x: -toHitch.x, y: -toHitch.y, z: -toHitch.z };
 const scale = (gi * (wSpin / 220) * 195 * (1 + clamp(-reelRate / 12, 0, 1.55))) / Math.sqrt(Math.max(10, lenM) * 0.12);
 const f = clampLen3(scale3(cross3(omSw, sAxis), scale), MAX_PRECESSION_FORCE_N);
 gyro.precessionForceN = f; gyro.precessionMagN = len3(f);
 gyro.precessionDir = gyro.precessionMagN > 10 ? scale3(f, 1 / gyro.precessionMagN) : norm3(cross3(pBasis.forward, sAxis), { x: 0, y: 1, z: 0 });
 gyro.precessionSteerNorm = clamp((dot3(f, pBasis.right) + dot3(f, pBasis.up) * 0.55) / 2600, -1, 1);
 gyro.planeResistance = clamp((gi * gyro.spinRpm * len3(omSw)) / 5200, 0, 1);
 return f;
}
