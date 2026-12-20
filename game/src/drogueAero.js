// Aerodynamic drag, gyroscopic stabilization, cross-flow lift, and ice-skater whip for the gyro-drogue.
import { AIR_DENSITY, GRAVITY } from './physicsConstants.js';
import { clamp, cross3, dot3, len3, norm3, scale3, sub3 } from './vec3.js';
export function computeDrogueForces(cfg, droguePos, drogueVel, windVec, cableDirToHitch, tensionN) {
 const relVel = sub3(drogueVel, windVec);
 const speed = len3(relVel);
 let fx = 0, fy = -cfg.massKg * GRAVITY, fz = 0;
 if (speed > 0.05) {
  const inv = 1 / speed, vx = relVel.x * inv, vy = relVel.y * inv, vz = relVel.z * inv;
  const align = Math.abs(vx * cableDirToHitch.x + vy * cableDirToHitch.y + vz * cableDirToHitch.z);
  const dragMag = clamp(0.5 * AIR_DENSITY * speed * speed * cfg.dragCoeff * cfg.refAreaM2 * (1 + (1 - align) * 0.45 * cfg.gyroStability), 0, 18000);
  fx -= vx * dragMag; fy -= vy * dragMag; fz -= vz * dragMag;
  const vRad = dot3(relVel, cableDirToHitch);
  const tang = { x: relVel.x - cableDirToHitch.x * vRad, y: relVel.y - cableDirToHitch.y * vRad, z: relVel.z - cableDirToHitch.z * vRad };
  const tangSpd = len3(tang);
  if (tangSpd > 0.2) {
   const liftAxis = norm3(cross3(scale3(tang, 1 / tangSpd), cableDirToHitch), { x: 0, y: 1, z: 0 });
   const gyroLift = clamp(0.5 * AIR_DENSITY * tangSpd * speed * cfg.refAreaM2 * cfg.liftCoupling * cfg.gyroStability, 0, 4200);
   fx += liftAxis.x * gyroLift * 0.35;
   fy += Math.abs(liftAxis.y) * gyroLift * 0.65 + clamp(tensionN * 0.06, 0, 900);
   fz += liftAxis.z * gyroLift * 0.35;
  }
 }
 return { x: fx, y: fy, z: fz };
}
export function applyIceSkaterWhip(droguePos, drogueVel, pivotPos, pivotVel, oldLen, newLen, cfg) {
 if (newLen >= oldLen - 1e-5 || newLen < 4) return { boosted: false, gain: 0 };
 const relPos = sub3(droguePos, pivotPos);
 const r = len3(relPos);
 if (r < 4) return { boosted: false, gain: 0 };
 const radialDir = scale3(relPos, 1 / r);
 const relVel = sub3(drogueVel, pivotVel);
 const vRad = dot3(relVel, radialDir);
 const vTang = { x: relVel.x - radialDir.x * vRad, y: relVel.y - radialDir.y * vRad, z: relVel.z - radialDir.z * vRad };
 const tangSpd = len3(vTang);
 if (tangSpd < 1.5) return { boosted: false, gain: 0 };
 const factor = Math.pow(clamp(oldLen / newLen, 1, 1.08), clamp(0.75 * cfg.gyroStability, 0.45, 1.05)) - 1;
 const addScale = Math.min(factor, 4.2 / tangSpd);
 drogueVel.x += vTang.x * addScale;
 drogueVel.y += vTang.y * addScale * 0.55;
 drogueVel.z += vTang.z * addScale;
 return { boosted: addScale > 0.0005, gain: tangSpd * addScale };
}
