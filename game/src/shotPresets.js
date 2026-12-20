// Deterministic frozen screenshot presets for ?shot=cover|course|menu|results.
import { computeHitchKinematics } from './airframePhysics.js';
import { buildCameraBasis } from './cameraMath.js';
import { createSimulation, finalizeSortieScore } from './coupledSim.js';
import { CABLE_SEGMENTS } from './physicsConstants.js';
import { buildRigSpec } from './sortieMatrix.js';
import { eulerToBasis, lerp, norm3, sub3 } from './vec3.js';
function populateSmoothCable(tether, startPos, endPos, sagM, bendX, bendZ, tensionRatio) {
 for (let i = 0; i <= CABLE_SEGMENTS; i++) {
  const t = i / CABLE_SEGMENTS, arch = Math.sin(t * Math.PI);
  tether.nodes[i].x = lerp(startPos.x, endPos.x, t) + arch * bendX;
  tether.nodes[i].y = lerp(startPos.y, endPos.y, t) - arch * sagM;
  tether.nodes[i].z = lerp(startPos.z, endPos.z, t) + arch * bendZ;
  tether.nodes[i].tensionRatio = tensionRatio * (1 - t * 0.12);
 }
 tether.droguePos = { ...endPos };
 tether.hitchPullDir = norm3(sub3(tether.nodes[1], tether.nodes[0]), { x: -0.6, y: -0.2, z: -0.7 });
}
function populateAnchoredCable(tether, hitchPos, collarPos, droguePos, anchorIdx, tensionRatio) {
 for (let i = 0; i <= anchorIdx; i++) {
  const t = i / anchorIdx;
  tether.nodes[i].x = lerp(hitchPos.x, collarPos.x, t);
  tether.nodes[i].y = lerp(hitchPos.y, collarPos.y, t) - Math.sin(t * Math.PI) * 1.8;
  tether.nodes[i].z = lerp(hitchPos.z, collarPos.z, t);
  tether.nodes[i].tensionRatio = tensionRatio;
 }
 const tailSegs = Math.max(1, CABLE_SEGMENTS - anchorIdx);
 for (let i = anchorIdx; i <= CABLE_SEGMENTS; i++) {
  const t = (i - anchorIdx) / tailSegs, arch = Math.sin(t * Math.PI);
  tether.nodes[i].x = lerp(collarPos.x, droguePos.x, t) + arch * 3.0;
  tether.nodes[i].y = lerp(collarPos.y, droguePos.y, t) - arch * 2.2;
  tether.nodes[i].z = lerp(collarPos.z, droguePos.z, t) - arch * 2.2;
  tether.nodes[i].tensionRatio = Math.min(1.0, tensionRatio * 0.72 + 0.12);
 }
 tether.anchor.active = true;
 tether.anchor.nodeIndex = anchorIdx;
 tether.anchor.collarPos = { ...collarPos };
 tether.droguePos = { ...droguePos };
 tether.hitchPullDir = norm3(sub3(collarPos, hitchPos), { x: 0.9, y: -0.1, z: 0.2 });
}
function buildQuadraticTrail(p0, p1, p2, tensionRatio) {
 const trail = [];
 for (let i = 0; i <= 32; i++) {
  const t = i / 32, u = 1 - t;
  trail.push({
   x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
   y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
   z: u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z,
   tensionRatio: tensionRatio * (0.48 + 0.52 * t),
  });
 }
 return trail;
}
function makeCam(pos, target, fovDeg, bankTilt, width, height) {
 const cam = { pos, target, fovDeg, near: 1.5, modeIndex: 0, pullback: 0, bankTilt };
 return buildCameraBasis(cam, width, height);
}
export function buildDeterministicShot(shotName, width, height) {
 if (shotName === 'cover') {
  const rigSpec = buildRigSpec({ airframe: 0, winch: 0, drogue: 0, wind: 0 });
  const sim = createSimulation(rigSpec);
  sim.timeSec = 24.8;
  sim.pylons.pylons[0].cleared = true;
  sim.pylons.activeIndex = 1;
  Object.assign(sim.score, { pylonScore: 760, whipBonus: 940, snapControl: 980 });
  Object.assign(sim.plane, {
   pos: { x: 8, y: 132, z: -274 }, yaw: -0.10, pitch: 0.06, roll: 0.84,
   airspeedMs: 68, vel: { x: -6.8, y: 4.0, z: 67.4 }, throttle: 0.88, gLoad: 2.8, cgMacRatio: 0.38, propAngle: 0.72,
  });
  sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
  const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe);
  const droguePos = { x: -34, y: 129, z: -302 };
  Object.assign(sim.tether, {
   length: 43.5, reelRate: -12.4, tensionN: 9650, tensionRatio: 9650 / rigSpec.winch.snapLimitN,
   peakTensionN: 10400, isSlack: false, swayAngleRad: -0.62, resonanceLevel: 0.24, whipBoostMetric: 1.15, drogueSpinRad: 1.4,
  });
  populateSmoothCable(sim.tether, hitchPos, droguePos, 4.5, -3.5, -2.5, sim.tether.tensionRatio);
  sim.tether.trail = buildQuadraticTrail({ x: -46, y: 134, z: -272 }, { x: -48, y: 131, z: -292 }, droguePos, sim.tether.tensionRatio);
  return { sim, cam: makeCam({ x: -24, y: 147, z: -346 }, { x: 0, y: 82, z: 160 }, 62, 0.14, width, height), uiMode: 'cover' };
 }
 if (shotName === 'course') {
  const rigSpec = buildRigSpec({ airframe: 0, winch: 1, drogue: 0, wind: 0 });
  const sim = createSimulation(rigSpec);
  sim.timeSec = 36.4;
  sim.pylons.pylons[0].cleared = true;
  sim.pylons.activeIndex = 1;
  sim.pylons.pivotsCompleted = 1;
  Object.assign(sim.score, { pylonScore: 1120, whipBonus: 1380, snapControl: 940 });
  Object.assign(sim.plane, {
   pos: { x: 46, y: 132, z: -168 }, yaw: -0.22, pitch: 0.06, roll: 0.90,
   airspeedMs: 74, vel: { x: -16, y: 4.2, z: 72 }, throttle: 0.92, gLoad: 3.6, cgMacRatio: 0.41, propAngle: 2.1,
  });
  sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
  const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe);
  const pylon2 = sim.pylons.pylons[1], droguePos = { x: 96, y: 123, z: -174 };
  Object.assign(sim.tether, {
   length: 56.0, reelRate: -8.5, tensionN: 18900, tensionRatio: 18900 / rigSpec.winch.snapLimitN,
   peakTensionN: 19400, isSlack: false, swayAngleRad: 0.72, resonanceLevel: 0.36, whipBoostMetric: 1.38, drogueSpinRad: 2.8,
  });
  sim.tether.anchor.pylonIndex = 1; sim.tether.anchor.holdSec = 1.4;
  sim.warnings.anchor = sim.warnings.overload = true;
  populateAnchoredCable(sim.tether, hitchPos, pylon2.collarPos, droguePos, 9, sim.tether.tensionRatio);
  sim.tether.trail = buildQuadraticTrail({ x: 72, y: 127, z: -150 }, { x: 76, y: 125, z: -170 }, droguePos, sim.tether.tensionRatio);
  return { sim, cam: makeCam({ x: 76, y: 149, z: -242 }, { x: 20, y: 72, z: 240 }, 63, 0.16, width, height), uiMode: 'course' };
 }
 if (shotName === 'menu') {
  const rigSpec = buildRigSpec({ airframe: 1, winch: 1, drogue: 1, wind: 1 });
  const sim = createSimulation(rigSpec);
  sim.timeSec = 18.2;
  Object.assign(sim.plane, {
   pos: { x: 34, y: 127, z: -265 }, yaw: -0.14, pitch: 0.03, roll: 0.56, airspeedMs: 64, throttle: 0.78, cgMacRatio: 0.34,
  });
  sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
  const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe);
  const droguePos = { x: 24, y: 122, z: -294 };
  Object.assign(sim.tether, { length: 34.0, tensionN: 10800, tensionRatio: 10800 / rigSpec.winch.snapLimitN, swayAngleRad: 0.42 });
  populateSmoothCable(sim.tether, hitchPos, droguePos, 4.2, 2.0, -1.2, sim.tether.tensionRatio);
  sim.tether.trail = buildQuadraticTrail({ x: 16, y: 126, z: -268 }, { x: 22, y: 124, z: -282 }, droguePos, sim.tether.tensionRatio);
  return { sim, cam: makeCam({ x: -4, y: 140, z: -336 }, { x: 18, y: 88, z: 140 }, 62, 0.08, width, height), uiMode: 'menu' };
 }
 const rigSpec = buildRigSpec({ airframe: 0, winch: 0, drogue: 0, wind: 0 });
 const sim = createSimulation(rigSpec);
 sim.timeSec = 68.4;
 for (const py of sim.pylons.pylons) { py.cleared = true; py.pivotUsed = true; }
 sim.pylons.activeIndex = sim.pylons.pylons.length;
 sim.pylons.allCleared = true;
 sim.pylons.pivotsCompleted = 4;
 Object.assign(sim.score, { pylonScore: 2640, whipBonus: 1890, snapControl: 920 });
 sim.tether.peakTensionN = 12400; sim.tether.snapCount = 1;
 finalizeSortieScore(sim, 1.8, 3.2);
 sim.status = 'landed';
 Object.assign(sim.plane, {
  pos: { x: 18, y: 92, z: -158 }, yaw: -0.08, pitch: -0.05, roll: -0.42,
  airspeedMs: 52, vel: { x: -4.1, y: -2.8, z: 51.6 }, throttle: 0.44, gLoad: 1.1, cgMacRatio: 0.35,
 });
 sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
 const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe);
 const droguePos = { x: 25, y: 92, z: -188 };
 Object.assign(sim.tether, { length: 34.0, tensionN: 7400, tensionRatio: 7400 / rigSpec.winch.snapLimitN, swayAngleRad: 0.34 });
 populateSmoothCable(sim.tether, hitchPos, droguePos, 3.8, 2.2, -1.0, sim.tether.tensionRatio);
 sim.tether.trail = buildQuadraticTrail({ x: 17, y: 95, z: -166 }, { x: 26, y: 93, z: -178 }, droguePos, sim.tether.tensionRatio);
 return { sim, cam: makeCam({ x: -2, y: 109, z: -230 }, { x: 6, y: 42, z: 220 }, 62, -0.06, width, height), uiMode: 'results' };
}
