// 6-DOF coupled aircraft flight dynamics: lift, drag, thrust, stall, CG shift, and tail hitch torque.
import { AIR_DENSITY, GRAVITY, MAX_PLANE_SPEED, MIN_PLANE_SPEED } from './physicsConstants.js';
import { clamp, dot3, eulerToBasis, len3, localToWorld, sub3, wrapAngle } from './vec3.js';
export function createPlaneState(rigSpec, startPos = { x: 0, y: 118, z: -650 }, startYaw = 0) {
 const speed = rigSpec.airframe.cruiseSpeedMs;
 const basis = eulerToBasis(startYaw, 0, 0);
 return {
  pos: { ...startPos },
  vel: { x: basis.forward.x * speed, y: 0, z: basis.forward.z * speed },
  yaw: startYaw, pitch: -0.02, roll: 0,
  yawRate: 0, pitchRate: 0, rollRate: 0,
  throttle: 0.72, airspeedMs: speed, aoaDeg: 3.2, gLoad: 1.0,
  cgMacRatio: rigSpec.airframe.baseCgRatio, propAngle: 0,
  isStalling: false, onGround: false, basis,
  hitchWorldPos: localToWorld(startPos, basis, 0, -0.35, -rigSpec.airframe.hitchOffsetM),
 };
}
export function computeHitchKinematics(plane, airframe) {
 const hitchPos = localToWorld(plane.pos, plane.basis, 0, -0.35, -airframe.hitchOffsetM);
 const yawTang = -plane.yawRate * airframe.hitchOffsetM;
 const pitchTang = -plane.pitchRate * airframe.hitchOffsetM;
 const hitchVel = {
  x: plane.vel.x + plane.basis.right.x * yawTang + plane.basis.up.x * pitchTang,
  y: plane.vel.y + plane.basis.right.y * yawTang + plane.basis.up.y * pitchTang,
  z: plane.vel.z + plane.basis.right.z * yawTang + plane.basis.up.z * pitchTang,
 };
 plane.hitchWorldPos = hitchPos;
 return { hitchPos, hitchVel };
}
export function stepAirframeSubstep(plane, rigSpec, tether, controls, windVec, subDt) {
 const af = rigSpec.airframe;
 plane.basis = eulerToBasis(plane.yaw, plane.pitch, plane.roll);
 plane.throttle = clamp(plane.throttle + controls.throttleDelta * 0.55 * subDt, 0.12, 1.0);
 const relAir = sub3(plane.vel, windVec);
 const airspeed = Math.max(4, len3(relAir));
 plane.airspeedMs = airspeed;
 const vFwd = dot3(relAir, plane.basis.forward);
 const vUp = dot3(relAir, plane.basis.up);
 const vRight = dot3(relAir, plane.basis.right);
 const alphaDeg = clamp((Math.atan2(-vUp, Math.max(6, vFwd)) * 180) / Math.PI, -24, 34);
 plane.aoaDeg = alphaDeg;
 plane.isStalling = alphaDeg > af.stallAlphaDeg - 1.5 || airspeed < 25;
 plane.cgMacRatio = clamp(af.baseCgRatio + tether.cgShiftRatio * 0.55, 0.20, 0.48);
 const aftCgSens = 1 + (plane.cgMacRatio - af.baseCgRatio) * 3.1;
 let cl = af.zeroLiftCl + af.liftSlope * ((alphaDeg * Math.PI) / 180);
 if (alphaDeg > af.stallAlphaDeg) cl *= Math.max(0.32, 1 - ((alphaDeg - af.stallAlphaDeg) / 14) * 0.65);
 cl = clamp(cl, -0.9, 1.65);
 const cd = af.dragBase + af.inducedDragK * cl * cl + (plane.isStalling ? 0.09 : 0);
 const q = 0.5 * AIR_DENSITY * airspeed * airspeed;
 const liftN = q * af.wingAreaM2 * cl;
 const dragN = q * af.wingAreaM2 * cd;
 const sideN = -vRight * airspeed * af.wingAreaM2 * 0.16;
 const thrustN = af.maxThrustN * plane.throttle;
 const invSpd = 1 / airspeed;
 const ax = (plane.basis.forward.x * thrustN + plane.basis.up.x * liftN + plane.basis.right.x * sideN - relAir.x * invSpd * dragN + tether.hitchForceN.x) / af.massKg;
 const ay = (plane.basis.forward.y * thrustN + plane.basis.up.y * liftN + plane.basis.right.y * sideN - relAir.y * invSpd * dragN - af.massKg * GRAVITY + tether.hitchForceN.y) / af.massKg;
 const az = (plane.basis.forward.z * thrustN + plane.basis.up.z * liftN + plane.basis.right.z * sideN - relAir.z * invSpd * dragN + tether.hitchForceN.z) / af.massKg;
 plane.vel.x += ax * subDt; plane.vel.y += ay * subDt; plane.vel.z += az * subDt;
 const spd = len3(plane.vel);
 if (spd > MAX_PLANE_SPEED) {
  const s = MAX_PLANE_SPEED / spd;
  plane.vel.x *= s; plane.vel.y *= s; plane.vel.z *= s;
 } else if (spd < MIN_PLANE_SPEED && !plane.onGround) {
  const boost = (MIN_PLANE_SPEED - spd) * 0.12;
  plane.vel.x += plane.basis.forward.x * boost;
  plane.vel.z += plane.basis.forward.z * boost;
 }
 const curSpd = Math.max(12, len3(plane.vel));
 const alignAlpha = clamp((plane.isStalling ? 0.65 : 2.35) * subDt, 0, 0.25);
 plane.vel.x += (plane.basis.forward.x * curSpd - plane.vel.x) * alignAlpha;
 plane.vel.y += (plane.basis.forward.y * curSpd - plane.vel.y) * alignAlpha * 0.45;
 plane.vel.z += (plane.basis.forward.z * curSpd - plane.vel.z) * alignAlpha;
 plane.pos.x += plane.vel.x * subDt; plane.pos.y += plane.vel.y * subDt; plane.pos.z += plane.vel.z * subDt;
 plane.gLoad = clamp(dot3({ x: ax, y: ay + GRAVITY, z: az }, plane.basis.up) / GRAVITY, -2.5, 6.8);
 const hitchSideN = dot3(tether.hitchForceN, plane.basis.right);
 const hitchUpN = dot3(tether.hitchForceN, plane.basis.up);
 const speedAuth = clamp(airspeed / 48, 0.35, 1.35);
 const slackTwitch = tether.isSlack ? 1.26 : 1.0;
 const vaneDamp = tether.isSlack ? 0.72 : 1.0 + (tether.length / 60) * 0.38;
 const resKick = tether.resonanceLevel > 0.42 ? Math.sin(tether.swayAngleRad * 3.5) * tether.resonanceLevel * 0.55 : 0;
 plane.rollRate += (controls.roll * af.rollAuthority * speedAuth * slackTwitch + resKick - plane.rollRate) * clamp(subDt * 9.5, 0, 1);
 const cablePitch = clamp((-hitchUpN * af.hitchOffsetM) / (af.massKg * 135), -1.15, 1.15);
 plane.pitchRate += (controls.pitch * af.pitchAuthority * speedAuth * aftCgSens + cablePitch - plane.pitchRate) * clamp(subDt * 8.0 * vaneDamp, 0, 1);
 const bankTurn = Math.sin(plane.roll) * 1.12 * clamp(52 / Math.max(24, airspeed), 0.65, 1.35);
 const cableWhip = clamp((-hitchSideN * af.hitchOffsetM) / (af.massKg * 115), -1.45, 1.45);
 const anchorOrbit = tether.anchor.active ? Math.sign(plane.roll || -hitchSideN || 1) * 0.38 : 0;
 plane.yawRate += (bankTurn + controls.yaw * af.yawAuthority * 0.65 + cableWhip + anchorOrbit - plane.yawRate) * clamp(subDt * 6.5 * vaneDamp, 0, 1);
 plane.roll = clamp(plane.roll + plane.rollRate * subDt, -1.32, 1.32);
 if (Math.abs(controls.roll) < 0.04) plane.roll *= Math.exp(-0.42 * subDt);
 plane.pitch = clamp(plane.pitch + plane.pitchRate * subDt, -0.82, 0.82);
 if (Math.abs(controls.pitch) < 0.04) plane.pitch += (-0.01 - plane.pitch) * clamp(0.45 * subDt, 0, 1);
 plane.yaw = wrapAngle(plane.yaw + plane.yawRate * subDt);
 plane.basis = eulerToBasis(plane.yaw, plane.pitch, plane.roll);
 plane.propAngle = (plane.propAngle + (28 + plane.throttle * 42) * subDt) % (Math.PI * 2);
 if (!Number.isFinite(plane.pos.x) || !Number.isFinite(plane.pos.y) || !Number.isFinite(plane.pos.z)) {
  plane.pos = { x: 0, y: 120, z: -260 };
  plane.vel = { x: 0, y: 0, z: 54 };
 }
 return computeHitchKinematics(plane, af);
}
