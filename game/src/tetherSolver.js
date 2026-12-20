// Multi-segment XPBD/Verlet tether solver: continuous winch reel, catenary sag,
// pylon anchor-pivot fulcrum, clamped slack-to-taut snaps, and sway resonance.
import { applyIceSkaterWhip, computeDrogueForces } from './drogueAero.js';
import {
 CABLE_SEGMENTS, GRAVITY, MAX_NODE_SPEED, MAX_SNAP_IMPULSE_NS,
 TENSION_OVERLOAD_RATIO, TENSION_SLACK_RATIO,
} from './physicsConstants.js';
import { clamp, clampLen3, clone3, dist3, dot3, len3, norm3, scale3, sub3 } from './vec3.js';
export function createTetherState(rigSpec, hitchPos, planeForward, planeVel) {
 const length = rigSpec.winch.defaultLengthM;
 const nodes = [];
 const segLen = length / CABLE_SEGMENTS;
 for (let i = 0; i <= CABLE_SEGMENTS; i++) {
  const frac = i / CABLE_SEGMENTS;
  const sag = Math.sin(frac * Math.PI) * length * 0.09;
  const x = hitchPos.x - planeForward.x * (i * segLen);
  const y = hitchPos.y - planeForward.y * (i * segLen) - sag;
  const z = hitchPos.z - planeForward.z * (i * segLen);
  nodes.push({
   x, y, z,
   px: x - planeVel.x / 360, py: y - planeVel.y / 360, pz: z - planeVel.z / 360,
   vx: planeVel.x, vy: planeVel.y, vz: planeVel.z,
   tensionRatio: 0.28,
  });
 }
 return {
  nodes, length, targetLength: length, reelRate: 0,
  tensionN: 2600, tensionRatio: 2600 / rigSpec.winch.snapLimitN, peakTensionN: 2600,
  isSlack: false, wasSlack: false, snapPulse: 0, snapImpulseNs: 0, snapCount: 0,
  hitchForceN: { x: 0, y: 0, z: 0 },
  hitchPullDir: { x: -planeForward.x, y: -0.1, z: -planeForward.z },
  droguePos: clone3(nodes[CABLE_SEGMENTS]),
  drogueVel: clone3(planeVel),
  drogueSpinRad: 0, swayAngleRad: 0, swayVelRad: 0,
  resonanceLevel: 0, whipBoostMetric: 0, cgShiftRatio: 0,
  anchor: { active: false, pylonIndex: -1, nodeIndex: -1, collarPos: { x: 0, y: 0, z: 0 }, cooldownSec: 0, holdSec: 0 },
  trail: [], trailTimer: 0,
 };
}
export function attachTetherAnchor(tether, catchInfo) {
 tether.anchor.active = true;
 tether.anchor.pylonIndex = catchInfo.pylonIndex;
 tether.anchor.nodeIndex = catchInfo.nodeIndex;
 tether.anchor.collarPos = clone3(catchInfo.collarPos);
 tether.anchor.holdSec = 0;
 const n = tether.nodes[catchInfo.nodeIndex];
 n.x = n.px = catchInfo.collarPos.x;
 n.y = n.py = catchInfo.collarPos.y;
 n.z = n.pz = catchInfo.collarPos.z;
}
export function releaseTetherAnchor(tether, boostFling = true) {
 if (!tether.anchor.active) return false;
 tether.anchor.active = false;
 tether.anchor.pylonIndex = -1;
 tether.anchor.nodeIndex = -1;
 tether.anchor.cooldownSec = 1.8;
 tether.anchor.holdSec = 0;
 if (boostFling) tether.whipBoostMetric = Math.min(1.6, tether.whipBoostMetric + 0.55);
 return true;
}
export function stepTetherSubstep(tether, rigSpec, plane, hitchPos, hitchVel, windSampler, terrainSampler, reelCommand, timeSec, subDt) {
 const winch = rigSpec.winch;
 const drogueCfg = rigSpec.drogue;
 const nodes = tether.nodes;
 const nCount = nodes.length;
 const lastIdx = nCount - 1;
 if (tether.anchor.cooldownSec > 0) tether.anchor.cooldownSec = Math.max(0, tether.anchor.cooldownSec - subDt);
 if (tether.anchor.active) tether.anchor.holdSec += subDt;
 const oldLen = tether.length;
 const torqueLoad = clamp(1 - tether.tensionN / Math.max(1, winch.torqueCapNm * 38), 0.32, 1.0);
 const newLen = clamp(oldLen + clamp(reelCommand, -1, 1) * winch.reelSpeedMs * torqueLoad * subDt, winch.minLengthM, winch.maxLengthM);
 tether.length = tether.targetLength = newLen;
 tether.reelRate = (newLen - oldLen) / subDt;
 const pivotPos = tether.anchor.active ? tether.anchor.collarPos : hitchPos;
 const pivotVel = tether.anchor.active ? { x: 0, y: 0, z: 0 } : hitchVel;
 const whipRes = applyIceSkaterWhip(tether.droguePos, tether.drogueVel, pivotPos, pivotVel, oldLen, newLen, drogueCfg);
 tether.whipBoostMetric = whipRes.boosted
  ? clamp(tether.whipBoostMetric + whipRes.gain * 0.14, 0, 1.6)
  : Math.max(0, tether.whipBoostMetric - subDt * 0.42);
 nodes[0].x = hitchPos.x; nodes[0].y = hitchPos.y; nodes[0].z = hitchPos.z;
 nodes[0].vx = hitchVel.x; nodes[0].vy = hitchVel.y; nodes[0].vz = hitchVel.z;
 const segMass = Math.max(0.4, (newLen / CABLE_SEGMENTS) * winch.cableLinearMassKgM);
 for (let i = 1; i < lastIdx; i++) {
  if (tether.anchor.active && i === tether.anchor.nodeIndex) continue;
  const n = nodes[i];
  const w = windSampler(n.x, n.y, n.z, timeSec);
  const rvx = n.vx - w.x, rvy = n.vy - w.y, rvz = n.vz - w.z;
  const dragF = clamp(0.045 * Math.hypot(rvx, rvy, rvz) / segMass, 0, 5.5);
  const cv = clampLen3({
   x: n.vx - rvx * dragF * subDt,
   y: n.vy + (-GRAVITY - rvy * dragF) * subDt,
   z: n.vz - rvz * dragF * subDt,
  }, MAX_NODE_SPEED);
  n.vx = cv.x; n.vy = cv.y; n.vz = cv.z;
  n.x += n.vx * subDt; n.y += n.vy * subDt; n.z += n.vz * subDt;
  const gY = terrainSampler(n.x, n.z).height + 1.2;
  if (n.y < gY) { n.y = gY; if (n.vy < 0) n.vy *= -0.15; }
 }
 const drogueNode = nodes[lastIdx];
 const windAtDrogue = windSampler(drogueNode.x, drogueNode.y, drogueNode.z, timeSec);
 const toHitch = norm3(sub3(nodes[lastIdx - 1], drogueNode), { x: 0, y: 0, z: 1 });
 const dForce = computeDrogueForces(drogueCfg, drogueNode, tether.drogueVel, windAtDrogue, toHitch, tether.tensionN);
 const damp = Math.exp(-drogueCfg.angularDamping * 0.25 * subDt);
 const dv = clampLen3({
  x: (tether.drogueVel.x + (dForce.x / drogueCfg.massKg) * subDt) * damp,
  y: (tether.drogueVel.y + (dForce.y / drogueCfg.massKg) * subDt) * damp,
  z: (tether.drogueVel.z + (dForce.z / drogueCfg.massKg) * subDt) * damp,
 }, MAX_NODE_SPEED);
 tether.drogueVel.x = dv.x; tether.drogueVel.y = dv.y; tether.drogueVel.z = dv.z;
 drogueNode.x += dv.x * subDt; drogueNode.y += dv.y * subDt; drogueNode.z += dv.z * subDt;
 const drogueGround = terrainSampler(drogueNode.x, drogueNode.z).height + drogueCfg.radiusM + 0.8;
 if (drogueNode.y < drogueGround) { drogueNode.y = drogueGround; if (tether.drogueVel.y < 0) tether.drogueVel.y *= -0.2; }
 const segLen = newLen / CABLE_SEGMENTS;
 const anchorIdx = tether.anchor.active ? tether.anchor.nodeIndex : -1;
 const prevPos = nodes.map((n) => ({ x: n.x, y: n.y, z: n.z }));
 const invMass = new Array(nCount);
 for (let i = 0; i < nCount; i++) {
  invMass[i] = (i === 0 || i === anchorIdx) ? 0 : i === lastIdx ? 1 / drogueCfg.massKg : 1 / (segMass * 4.5);
 }
 for (let iter = 0; iter < 10; iter++) {
  if (anchorIdx >= 0) {
   nodes[anchorIdx].x = tether.anchor.collarPos.x;
   nodes[anchorIdx].y = tether.anchor.collarPos.y;
   nodes[anchorIdx].z = tether.anchor.collarPos.z;
  }
  for (let i = 0; i < CABLE_SEGMENTS; i++) {
   const a = nodes[i], b = nodes[i + 1];
   const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
   const d = Math.hypot(dx, dy, dz);
   if (d <= segLen || d < 1e-6) continue;
   const wSum = invMass[i] + invMass[i + 1];
   if (wSum <= 0) continue;
   const diff = (d - segLen) / d;
   const cA = (invMass[i] / wSum) * diff, cB = (invMass[i + 1] / wSum) * diff;
   a.x += dx * cA; a.y += dy * cA; a.z += dz * cA;
   b.x -= dx * cB; b.y -= dy * cB; b.z -= dz * cB;
  }
 }
 for (let i = 1; i < nCount; i++) {
  if (i === anchorIdx) { nodes[i].vx = nodes[i].vy = nodes[i].vz = 0; continue; }
  const n = nodes[i];
  const blend = i === lastIdx ? 0.86 : 0.72;
  const baseV = i === lastIdx ? tether.drogueVel : n;
  const nv = clampLen3({
   x: baseV.x + ((n.x - prevPos[i].x) / subDt) * blend,
   y: baseV.y + ((n.y - prevPos[i].y) / subDt) * blend,
   z: baseV.z + ((n.z - prevPos[i].z) / subDt) * blend,
  }, MAX_NODE_SPEED);
  n.vx = nv.x; n.vy = nv.y; n.vz = nv.z;
  if (i === lastIdx) { tether.drogueVel.x = nv.x; tether.drogueVel.y = nv.y; tether.drogueVel.z = nv.z; }
 }
 tether.droguePos.x = drogueNode.x; tether.droguePos.y = drogueNode.y; tether.droguePos.z = drogueNode.z;
 const activeSpanRest = anchorIdx >= 0 ? segLen * anchorIdx : newLen;
 const endPoint = anchorIdx >= 0 ? tether.anchor.collarPos : drogueNode;
 const endVel = anchorIdx >= 0 ? { x: 0, y: 0, z: 0 } : tether.drogueVel;
 const spanVec = sub3(endPoint, hitchPos);
 const spanDist = len3(spanVec);
 const pullDir = norm3(sub3(nodes[1], hitchPos), norm3(spanVec, { x: 0, y: 0, z: -1 }));
 tether.hitchPullDir = pullDir;
 const activeSegs = anchorIdx >= 0 ? anchorIdx : CABLE_SEGMENTS;
 let pathLen = 0;
 for (let i = 0; i < activeSegs; i++) pathLen += dist3(nodes[i], nodes[i + 1]);
 const stretch = Math.max(0, spanDist - activeSpanRest * 0.965);
 const closingRate = Math.max(0, dot3(sub3(endVel, hitchVel), pullDir));
 const rawSpringN = stretch * (winch.cableStiffnessN / Math.max(10, activeSpanRest));
 const rawDampN = stretch > 0.01 ? closingRate * winch.cableDampingNs : 0;
 const tautness = clamp((spanDist / Math.max(4, activeSpanRest) - 0.88) / 0.12, 0, 1);
 const aeroSpd = len3(sub3(tether.drogueVel, windAtDrogue));
 const steadyAeroN = 0.5 * 1.225 * aeroSpd * aeroSpd * drogueCfg.dragCoeff * drogueCfg.refAreaM2 * 0.85;
 const tangSpd = len3(sub3(tether.drogueVel, hitchVel));
 const centripetalN = (drogueCfg.massKg * tangSpd * tangSpd) / Math.max(8, activeSpanRest);
 let tensionN = tautness * (steadyAeroN + centripetalN * 0.55) + rawSpringN + rawDampN;
 if (anchorIdx >= 0 && spanDist > activeSpanRest * 0.94) {
  const pSpd = len3(plane.vel);
  tensionN += clamp((rigSpec.airframe.massKg * pSpd * pSpd) / Math.max(18, activeSpanRest * 1.8) * 0.42, 0, winch.snapLimitN * 0.72);
 }
 tensionN = clamp(tensionN, 0, winch.snapLimitN * 1.28);
 const isSlack = tensionN < winch.snapLimitN * TENSION_SLACK_RATIO;
 let snapEvent = null;
 if (tether.wasSlack && !isSlack && closingRate > 4.5) {
  const impulse = clamp(closingRate * drogueCfg.massKg * 1.65, 0, MAX_SNAP_IMPULSE_NS);
  tether.snapImpulseNs = impulse;
  tether.snapPulse = clamp(impulse / MAX_SNAP_IMPULSE_NS, 0.25, 1.0);
  tether.snapCount += 1;
  tensionN = clamp(tensionN + impulse * 0.42, 0, winch.snapLimitN * 1.22);
  snapEvent = { impulseNs: impulse, ratio: tether.snapPulse };
 }
 tether.wasSlack = tether.isSlack = isSlack;
 tether.snapPulse = Math.max(0, tether.snapPulse - subDt * 1.8);
 tether.tensionN += (tensionN - tether.tensionN) * clamp(subDt * 24, 0, 1);
 tether.tensionRatio = clamp(tether.tensionN / winch.snapLimitN, 0, 1.25);
 if (tether.tensionN > tether.peakTensionN) tether.peakTensionN = tether.tensionN;
 for (let i = 0; i < nCount; i++) {
  nodes[i].tensionRatio = anchorIdx >= 0 && i > anchorIdx
   ? clamp(tether.tensionRatio * 0.62 + 0.14, 0, 1.1)
   : clamp(tether.tensionRatio * (1 - (i / nCount) * 0.14), 0, 1.25);
 }
 tether.hitchForceN = scale3(pullDir, clamp(tether.tensionN, 0, winch.snapLimitN * 1.15));
 let overloadReleased = false;
 if (tether.anchor.active && (tether.tensionRatio > 1.08 || tether.anchor.holdSec > 6.5)) {
  releaseTetherAnchor(tether, true);
  overloadReleased = true;
 }
 const tailOff = sub3(tether.droguePos, hitchPos);
 const newSway = Math.atan2(dot3(tailOff, plane.basis.right), Math.max(4, -dot3(tailOff, plane.basis.forward)));
 tether.swayVelRad += (clamp((newSway - tether.swayAngleRad) / subDt, -5, 5) - tether.swayVelRad) * clamp(subDt * 10, 0, 1);
 tether.swayAngleRad = newSway;
 const bankExcite = Math.abs(plane.roll) > 0.72 && Math.sign(plane.roll) === Math.sign(newSway) ? 0.55 : 0;
 const counterDamp = Math.sign(plane.roll) === -Math.sign(tether.swayVelRad) && Math.abs(plane.roll) > 0.25 ? 0.65 : 0;
 const reelDamp = Math.abs(tether.reelRate) > 2.5 ? 0.55 : 0;
 const resTarget = clamp((Math.abs(newSway) * 0.95 + Math.abs(tether.swayVelRad) * 0.42 - 0.52 + bankExcite - counterDamp - reelDamp) * 0.95, 0, 1);
 tether.resonanceLevel = clamp(tether.resonanceLevel + (resTarget - tether.resonanceLevel) * subDt * 2.4, 0, 1);
 const massFrac = drogueCfg.massKg / (rigSpec.airframe.massKg + drogueCfg.massKg);
 const lenFrac = (newLen - winch.minLengthM) / Math.max(1, winch.maxLengthM - winch.minLengthM);
 tether.cgShiftRatio = clamp(massFrac * 0.95 + lenFrac * 0.08 + tether.tensionRatio * 0.083, 0.02, 0.34);
 tether.drogueSpinRad += (6 + len3(tether.drogueVel) * 0.25) * subDt;
 tether.trailTimer += subDt;
 if (tether.trailTimer >= 1 / 30) {
  tether.trailTimer = 0;
  tether.trail.push({ x: drogueNode.x, y: drogueNode.y, z: drogueNode.z, tensionRatio: tether.tensionRatio });
  if (tether.trail.length > 44) tether.trail.shift();
 }
 return {
  hitchForceN: tether.hitchForceN,
  snapEvent,
  overloadReleased,
  isOverload: tether.tensionRatio >= TENSION_OVERLOAD_RATIO,
  pathLen,
 };
}
