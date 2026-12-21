// Multi-segment XPBD/Verlet tether solver: winch reel, catenary sag, pylon pivot, gyro precession, clamped snaps, resonance.
import { applyIceSkaterWhip, computeDrogueForces } from './drogueAero.js';
import { createGyroState, stepGyroPrecession } from './gyroPrecession.js';
import { CABLE_SEGMENTS, GRAVITY, MAX_NODE_SPEED, MAX_SNAP_IMPULSE_NS, TENSION_OVERLOAD_RATIO, TENSION_SLACK_RATIO } from './physicsConstants.js';
import { clamp, clampLen3, clone3, dist3, dot3, len3, norm3, scale3, sub3 } from './vec3.js';
export function createTetherState(rigSpec, hitchPos, planeForward, planeVel) {
 const length = rigSpec.winch.defaultLengthM, nodes = [], segLen = length / CABLE_SEGMENTS;
 for (let i = 0; i <= CABLE_SEGMENTS; i++) {
  const sag = Math.sin((i / CABLE_SEGMENTS) * Math.PI) * length * 0.09;
  const x = hitchPos.x - planeForward.x * i * segLen, y = hitchPos.y - planeForward.y * i * segLen - sag, z = hitchPos.z - planeForward.z * i * segLen;
  nodes.push({ x, y, z, px: x - planeVel.x / 360, py: y - planeVel.y / 360, pz: z - planeVel.z / 360, vx: planeVel.x, vy: planeVel.y, vz: planeVel.z, tensionRatio: 0.28 });
 }
 return {
  nodes, length, targetLength: length, reelRate: 0, tensionN: 2600, tensionRatio: 2600 / rigSpec.winch.snapLimitN, peakTensionN: 2600,
  isSlack: false, wasSlack: false, snapPulse: 0, snapImpulseNs: 0, snapCount: 0,
  hitchForceN: { x: 0, y: 0, z: 0 }, hitchPullDir: { x: -planeForward.x, y: -0.1, z: -planeForward.z },
  droguePos: clone3(nodes[CABLE_SEGMENTS]), drogueVel: clone3(planeVel), drogueSpinRad: 0, gyro: createGyroState(rigSpec.drogue),
  swayAngleRad: 0, swayVelRad: 0, resonanceLevel: 0, whipBoostMetric: 0, cgShiftRatio: 0,
  anchor: { active: false, pylonIndex: -1, nodeIndex: -1, collarPos: { x: 0, y: 0, z: 0 }, cooldownSec: 0, holdSec: 0 }, trail: [], trailTimer: 0,
 };
}
export function attachTetherAnchor(tether, c) {
 Object.assign(tether.anchor, { active: true, pylonIndex: c.pylonIndex, nodeIndex: c.nodeIndex, collarPos: clone3(c.collarPos), holdSec: 0 });
 const n = tether.nodes[c.nodeIndex];
 n.x = n.px = c.collarPos.x; n.y = n.py = c.collarPos.y; n.z = n.pz = c.collarPos.z;
}
export function releaseTetherAnchor(tether, boostFling = true) {
 if (!tether.anchor.active) return false;
 Object.assign(tether.anchor, { active: false, pylonIndex: -1, nodeIndex: -1, cooldownSec: 1.8, holdSec: 0 });
 if (boostFling) tether.whipBoostMetric = Math.min(1.6, tether.whipBoostMetric + 0.55);
 return true;
}
export function stepTetherSubstep(tether, rigSpec, plane, hitchPos, hitchVel, windSampler, terrainSampler, reelCmd, timeSec, subDt) {
 const winch = rigSpec.winch, dCfg = rigSpec.drogue, nodes = tether.nodes, nCount = nodes.length, lastIdx = nCount - 1;
 if (tether.anchor.cooldownSec > 0) tether.anchor.cooldownSec = Math.max(0, tether.anchor.cooldownSec - subDt);
 if (tether.anchor.active) tether.anchor.holdSec += subDt;
 const oldLen = tether.length, tLoad = clamp(1 - tether.tensionN / Math.max(1, winch.torqueCapNm * 38), 0.32, 1);
 const newLen = clamp(oldLen + clamp(reelCmd, -1, 1) * winch.reelSpeedMs * tLoad * subDt, winch.minLengthM, winch.maxLengthM);
 tether.length = tether.targetLength = newLen; tether.reelRate = (newLen - oldLen) / subDt;
 const pvPos = tether.anchor.active ? tether.anchor.collarPos : hitchPos, pvVel = tether.anchor.active ? { x: 0, y: 0, z: 0 } : hitchVel;
 const whip = applyIceSkaterWhip(tether.droguePos, tether.drogueVel, pvPos, pvVel, oldLen, newLen, dCfg);
 tether.whipBoostMetric = whip.boosted ? clamp(tether.whipBoostMetric + whip.gain * 0.14, 0, 1.6) : Math.max(0, tether.whipBoostMetric - subDt * 0.42);
 Object.assign(nodes[0], { x: hitchPos.x, y: hitchPos.y, z: hitchPos.z, vx: hitchVel.x, vy: hitchVel.y, vz: hitchVel.z });
 const segMass = Math.max(0.4, (newLen / CABLE_SEGMENTS) * winch.cableLinearMassKgM);
 for (let i = 1; i < lastIdx; i++) {
  if (tether.anchor.active && i === tether.anchor.nodeIndex) continue;
  const n = nodes[i], w = windSampler(n.x, n.y, n.z, timeSec), rvx = n.vx - w.x, rvy = n.vy - w.y, rvz = n.vz - w.z;
  const df = clamp(0.045 * Math.hypot(rvx, rvy, rvz) / segMass, 0, 5.5);
  const cv = clampLen3({ x: n.vx - rvx * df * subDt, y: n.vy + (-GRAVITY - rvy * df) * subDt, z: n.vz - rvz * df * subDt }, MAX_NODE_SPEED);
  n.vx = cv.x; n.vy = cv.y; n.vz = cv.z; n.x += cv.x * subDt; n.y += cv.y * subDt; n.z += cv.z * subDt;
  const gY = terrainSampler(n.x, n.z).height + 1.2; if (n.y < gY) { n.y = gY; if (n.vy < 0) n.vy *= -0.15; }
 }
 const dn = nodes[lastIdx], wD = windSampler(dn.x, dn.y, dn.z, timeSec), toH = norm3(sub3(nodes[lastIdx - 1], dn), { x: 0, y: 0, z: 1 });
 const dF = computeDrogueForces(dCfg, dn, tether.drogueVel, wD, toH, tether.tensionN);
 const pF = stepGyroPrecession(tether.gyro, dCfg, dn, tether.drogueVel, wD, pvPos, pvVel, toH, plane.basis, tether.reelRate, newLen, subDt);
 const dmp = Math.exp(-dCfg.angularDamping * 0.25 * subDt);
 const dv = clampLen3({ x: (tether.drogueVel.x + ((dF.x + pF.x) / dCfg.massKg) * subDt) * dmp, y: (tether.drogueVel.y + ((dF.y + pF.y) / dCfg.massKg) * subDt) * dmp, z: (tether.drogueVel.z + ((dF.z + pF.z) / dCfg.massKg) * subDt) * dmp }, MAX_NODE_SPEED);
 Object.assign(tether.drogueVel, dv); dn.x += dv.x * subDt; dn.y += dv.y * subDt; dn.z += dv.z * subDt;
 const dg = terrainSampler(dn.x, dn.z).height + dCfg.radiusM + 0.8; if (dn.y < dg) { dn.y = dg; if (tether.drogueVel.y < 0) tether.drogueVel.y *= -0.2; }
 const segLen = newLen / CABLE_SEGMENTS, aIdx = tether.anchor.active ? tether.anchor.nodeIndex : -1;
 const prev = nodes.map((n) => ({ x: n.x, y: n.y, z: n.z }));
 const invM = nodes.map((_, i) => (i === 0 || i === aIdx ? 0 : i === lastIdx ? 1 / dCfg.massKg : 1 / (segMass * 4.5)));
 for (let it = 0; it < 10; it++) {
  if (aIdx >= 0) Object.assign(nodes[aIdx], tether.anchor.collarPos);
  for (let i = 0; i < CABLE_SEGMENTS; i++) {
   const a = nodes[i], b = nodes[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
   if (d <= segLen || d < 1e-6) continue;
   const ws = invM[i] + invM[i + 1]; if (ws <= 0) continue;
   const df = (d - segLen) / d, cA = (invM[i] / ws) * df, cB = (invM[i + 1] / ws) * df;
   a.x += dx * cA; a.y += dy * cA; a.z += dz * cA; b.x -= dx * cB; b.y -= dy * cB; b.z -= dz * cB;
  }
 }
 for (let i = 1; i < nCount; i++) {
  if (i === aIdx) { nodes[i].vx = nodes[i].vy = nodes[i].vz = 0; continue; }
  const n = nodes[i], bl = i === lastIdx ? 0.86 : 0.72, bv = i === lastIdx ? tether.drogueVel : n;
  const nv = clampLen3({ x: bv.x + ((n.x - prev[i].x) / subDt) * bl, y: bv.y + ((n.y - prev[i].y) / subDt) * bl, z: bv.z + ((n.z - prev[i].z) / subDt) * bl }, MAX_NODE_SPEED);
  n.vx = nv.x; n.vy = nv.y; n.vz = nv.z; if (i === lastIdx) Object.assign(tether.drogueVel, nv);
 }
 tether.droguePos.x = dn.x; tether.droguePos.y = dn.y; tether.droguePos.z = dn.z;
 const spanRest = aIdx >= 0 ? segLen * aIdx : newLen, endP = aIdx >= 0 ? tether.anchor.collarPos : dn, endV = aIdx >= 0 ? { x: 0, y: 0, z: 0 } : tether.drogueVel;
 const spanV = sub3(endP, hitchPos), spanD = len3(spanV), pullDir = norm3(sub3(nodes[1], hitchPos), norm3(spanV, { x: 0, y: 0, z: -1 }));
 tether.hitchPullDir = pullDir;
 let pathLen = 0; for (let i = 0; i < (aIdx >= 0 ? aIdx : CABLE_SEGMENTS); i++) pathLen += dist3(nodes[i], nodes[i + 1]);
 const stretch = Math.max(0, spanD - spanRest * 0.965), closeR = Math.max(0, dot3(sub3(endV, hitchVel), pullDir));
 const taut = clamp((spanD / Math.max(4, spanRest) - 0.88) / 0.12, 0, 1);
 const aSpd = len3(sub3(tether.drogueVel, wD)), tSpd = len3(sub3(tether.drogueVel, hitchVel));
 let tenN = taut * (0.5 * 1.225 * aSpd * aSpd * dCfg.dragCoeff * dCfg.refAreaM2 * 0.85 + (dCfg.massKg * tSpd * tSpd) / Math.max(8, spanRest) * 0.55) + stretch * (winch.cableStiffnessN / Math.max(10, spanRest)) + (stretch > 0.01 ? closeR * winch.cableDampingNs : 0);
 if (aIdx >= 0 && spanD > spanRest * 0.94) { const ps = len3(plane.vel); tenN += clamp((rigSpec.airframe.massKg * ps * ps) / Math.max(18, spanRest * 1.8) * 0.42, 0, winch.snapLimitN * 0.72); }
 tenN = clamp(tenN, 0, winch.snapLimitN * 1.28);
 const isSlack = tenN < winch.snapLimitN * TENSION_SLACK_RATIO;
 let snapEvent = null;
 if (tether.wasSlack && !isSlack && closeR > 4.5) {
  const imp = clamp(closeR * dCfg.massKg * 1.65, 0, MAX_SNAP_IMPULSE_NS);
  tether.snapImpulseNs = imp; tether.snapPulse = clamp(imp / MAX_SNAP_IMPULSE_NS, 0.25, 1); tether.snapCount += 1;
  tenN = clamp(tenN + imp * 0.42, 0, winch.snapLimitN * 1.22); snapEvent = { impulseNs: imp, ratio: tether.snapPulse };
 }
 tether.wasSlack = tether.isSlack = isSlack; tether.snapPulse = Math.max(0, tether.snapPulse - subDt * 1.8);
 tether.tensionN += (tenN - tether.tensionN) * clamp(subDt * 24, 0, 1); tether.tensionRatio = clamp(tether.tensionN / winch.snapLimitN, 0, 1.25);
 if (tether.tensionN > tether.peakTensionN) tether.peakTensionN = tether.tensionN;
 for (let i = 0; i < nCount; i++) nodes[i].tensionRatio = aIdx >= 0 && i > aIdx ? clamp(tether.tensionRatio * 0.62 + 0.14, 0, 1.1) : clamp(tether.tensionRatio * (1 - (i / nCount) * 0.14), 0, 1.25);
 tether.hitchForceN = scale3(pullDir, clamp(tether.tensionN, 0, winch.snapLimitN * 1.15));
 let overloadReleased = false;
 if (tether.anchor.active && (tether.tensionRatio > 1.08 || tether.anchor.holdSec > 6.5)) { releaseTetherAnchor(tether, true); overloadReleased = true; }
 const tOff = sub3(tether.droguePos, hitchPos), nSway = Math.atan2(dot3(tOff, plane.basis.right), Math.max(4, -dot3(tOff, plane.basis.forward)));
 tether.swayVelRad += (clamp((nSway - tether.swayAngleRad) / subDt, -5, 5) - tether.swayVelRad) * clamp(subDt * 10, 0, 1); tether.swayAngleRad = nSway;
 const bEx = Math.abs(plane.roll) > 0.72 && Math.sign(plane.roll) === Math.sign(nSway) ? 0.55 : 0;
 const cDp = Math.sign(plane.roll) === -Math.sign(tether.swayVelRad) && Math.abs(plane.roll) > 0.25 ? 0.65 : 0;
 const rDp = Math.abs(tether.reelRate) > 2.5 ? 0.55 : 0;
 const rTgt = clamp((Math.abs(nSway) * 0.95 + Math.abs(tether.swayVelRad) * 0.42 - 0.52 + bEx - cDp - rDp - tether.gyro.planeResistance * 0.25) * 0.95, 0, 1);
 tether.resonanceLevel = clamp(tether.resonanceLevel + (rTgt - tether.resonanceLevel) * subDt * 2.4, 0, 1);
 tether.cgShiftRatio = clamp((dCfg.massKg / (rigSpec.airframe.massKg + dCfg.massKg)) * 0.95 + ((newLen - winch.minLengthM) / Math.max(1, winch.maxLengthM - winch.minLengthM)) * 0.08 + tether.tensionRatio * 0.083, 0.02, 0.34);
 tether.drogueSpinRad = tether.gyro.spinRad;
 tether.trailTimer += subDt;
 if (tether.trailTimer >= 1 / 30) { tether.trailTimer = 0; tether.trail.push({ x: dn.x, y: dn.y, z: dn.z, tensionRatio: tether.tensionRatio }); if (tether.trail.length > 44) tether.trail.shift(); }
 return { hitchForceN: tether.hitchForceN, snapEvent, overloadReleased, isOverload: tether.tensionRatio >= TENSION_OVERLOAD_RATIO, pathLen };
}
