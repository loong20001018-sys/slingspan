// 6-DOF coupled aircraft flight dynamics: lift, drag, thrust, stall, dynamic CG shift, tail hitch torque.
import { AIR_DENSITY, GRAVITY, MAX_PLANE_SPEED, MIN_PLANE_SPEED } from './physicsConstants.js';
import { clamp, dot3, eulerToBasis, len3, localToWorld, sub3, wrapAngle } from './vec3.js';
export function createPlaneState(rigSpec, startPos = { x: 0, y: 118, z: -650 }, startYaw = 0) {
 const spd = rigSpec.airframe.cruiseSpeedMs, basis = eulerToBasis(startYaw, 0, 0);
 return {
  pos: { ...startPos }, vel: { x: basis.forward.x * spd, y: 0, z: basis.forward.z * spd },
  yaw: startYaw, pitch: -0.02, roll: 0, yawRate: 0, pitchRate: 0, rollRate: 0,
  throttle: 0.72, airspeedMs: spd, aoaDeg: 3.2, gLoad: 1, cgMacRatio: rigSpec.airframe.baseCgRatio, propAngle: 0,
  isStalling: false, onGround: false, basis, hitchWorldPos: localToWorld(startPos, basis, 0, -0.35, -rigSpec.airframe.hitchOffsetM),
 };
}
export function computeHitchKinematics(plane, af) {
 const hitchPos = localToWorld(plane.pos, plane.basis, 0, -0.35, -af.hitchOffsetM);
 const yt = -plane.yawRate * af.hitchOffsetM, pt = -plane.pitchRate * af.hitchOffsetM;
 plane.hitchWorldPos = hitchPos;
 return { hitchPos, hitchVel: { x: plane.vel.x + plane.basis.right.x * yt + plane.basis.up.x * pt, y: plane.vel.y + plane.basis.right.y * yt + plane.basis.up.y * pt, z: plane.vel.z + plane.basis.right.z * yt + plane.basis.up.z * pt } };
}
export function stepAirframeSubstep(plane, rigSpec, tether, ctrl, windVec, subDt) {
 const af = rigSpec.airframe, b = (plane.basis = eulerToBasis(plane.yaw, plane.pitch, plane.roll));
 plane.throttle = clamp(plane.throttle + ctrl.throttleDelta * 0.55 * subDt, 0.12, 1);
 const rel = sub3(plane.vel, windVec), spdA = Math.max(4, len3(rel));
 plane.airspeedMs = spdA;
 const vF = dot3(rel, b.forward), vU = dot3(rel, b.up), vR = dot3(rel, b.right);
 const aoa = clamp((Math.atan2(-vU, Math.max(6, vF)) * 180) / Math.PI, -24, 34);
 plane.aoaDeg = aoa; plane.isStalling = aoa > af.stallAlphaDeg - 1.5 || spdA < 25;
 plane.cgMacRatio = clamp(af.baseCgRatio + tether.cgShiftRatio * 0.55, 0.2, 0.48);
 const cgSens = 1 + (plane.cgMacRatio - af.baseCgRatio) * 3.1;
 let cl = af.zeroLiftCl + af.liftSlope * ((aoa * Math.PI) / 180);
 if (aoa > af.stallAlphaDeg) cl *= Math.max(0.32, 1 - ((aoa - af.stallAlphaDeg) / 14) * 0.65);
 cl = clamp(cl, -0.9, 1.65);
 const q = 0.5 * AIR_DENSITY * spdA * spdA, lift = q * af.wingAreaM2 * cl;
 const drag = q * af.wingAreaM2 * (af.dragBase + af.inducedDragK * cl * cl + (plane.isStalling ? 0.09 : 0));
 const side = -vR * spdA * af.wingAreaM2 * 0.16, thr = af.maxThrustN * plane.throttle, inv = 1 / spdA, hf = tether.hitchForceN;
 const ax = (b.forward.x * thr + b.up.x * lift + b.right.x * side - rel.x * inv * drag + hf.x) / af.massKg;
 const ay = (b.forward.y * thr + b.up.y * lift + b.right.y * side - rel.y * inv * drag - af.massKg * GRAVITY + hf.y) / af.massKg;
 const az = (b.forward.z * thr + b.up.z * lift + b.right.z * side - rel.z * inv * drag + hf.z) / af.massKg;
 plane.vel.x += ax * subDt; plane.vel.y += ay * subDt; plane.vel.z += az * subDt;
 const spd = len3(plane.vel);
 if (spd > MAX_PLANE_SPEED) { const s = MAX_PLANE_SPEED / spd; plane.vel.x *= s; plane.vel.y *= s; plane.vel.z *= s; }
 else if (spd < MIN_PLANE_SPEED && !plane.onGround) { const bs = (MIN_PLANE_SPEED - spd) * 0.12; plane.vel.x += b.forward.x * bs; plane.vel.z += b.forward.z * bs; }
 const cSpd = Math.max(12, len3(plane.vel)), aa = clamp((plane.isStalling ? 0.65 : 2.35) * subDt, 0, 0.25);
 plane.vel.x += (b.forward.x * cSpd - plane.vel.x) * aa; plane.vel.y += (b.forward.y * cSpd - plane.vel.y) * aa * 0.45; plane.vel.z += (b.forward.z * cSpd - plane.vel.z) * aa;
 plane.pos.x += plane.vel.x * subDt; plane.pos.y += plane.vel.y * subDt; plane.pos.z += plane.vel.z * subDt;
 plane.gLoad = clamp(dot3({ x: ax, y: ay + GRAVITY, z: az }, b.up) / GRAVITY, -2.5, 6.8);
 const hS = dot3(hf, b.right), hU = dot3(hf, b.up), sA = clamp(spdA / 48, 0.35, 1.35);
 const slTw = tether.isSlack ? 1.26 : 1, vD = tether.isSlack ? 0.72 : 1 + (tether.length / 60) * 0.38;
 const rK = tether.resonanceLevel > 0.42 ? Math.sin(tether.swayAngleRad * 3.5) * tether.resonanceLevel * 0.55 : 0;
 plane.rollRate += (ctrl.roll * af.rollAuthority * sA * slTw + rK - plane.rollRate) * clamp(subDt * 9.5, 0, 1);
 plane.pitchRate += (ctrl.pitch * af.pitchAuthority * sA * cgSens + clamp((-hU * af.hitchOffsetM) / (af.massKg * 135), -1.15, 1.15) - plane.pitchRate) * clamp(subDt * 8 * vD, 0, 1);
 const bT = Math.sin(plane.roll) * 1.12 * clamp(52 / Math.max(24, spdA), 0.65, 1.35);
 const cW = clamp((-hS * af.hitchOffsetM) / (af.massKg * 115), -1.45, 1.45);
 const aO = tether.anchor.active ? Math.sign(plane.roll || -hS || 1) * 0.38 : 0;
 plane.yawRate += (bT + ctrl.yaw * af.yawAuthority * 0.65 + cW + aO - plane.yawRate) * clamp(subDt * 6.5 * vD, 0, 1);
 plane.roll = clamp(plane.roll + plane.rollRate * subDt, -1.32, 1.32);
 if (Math.abs(ctrl.roll) < 0.04) plane.roll *= Math.exp(-0.42 * subDt);
 plane.pitch = clamp(plane.pitch + plane.pitchRate * subDt, -0.82, 0.82);
 if (Math.abs(ctrl.pitch) < 0.04) plane.pitch += (-0.01 - plane.pitch) * clamp(0.45 * subDt, 0, 1);
 plane.yaw = wrapAngle(plane.yaw + plane.yawRate * subDt);
 plane.basis = eulerToBasis(plane.yaw, plane.pitch, plane.roll);
 plane.propAngle = (plane.propAngle + (28 + plane.throttle * 42) * subDt) % (Math.PI * 2);
 if (!Number.isFinite(plane.pos.x) || !Number.isFinite(plane.pos.y) || !Number.isFinite(plane.pos.z)) { plane.pos = { x: 0, y: 120, z: -260 }; plane.vel = { x: 0, y: 0, z: 54 }; }
 return computeHitchKinematics(plane, af);
}
