// Deterministic frozen screenshot presets for ?shot=cover|course|menu|results on SUNLIT GORGE.
import { computeHitchKinematics } from './airframePhysics.js';
import { buildCameraBasis } from './cameraMath.js';
import { createSimulation, finalizeSortieScore } from './coupledSim.js';
import { CABLE_SEGMENTS } from './physicsConstants.js';
import { buildRigSpec } from './sortieMatrix.js';
import { eulerToBasis, lerp, norm3, sub3 } from './vec3.js';
function setCable(tether, a, b, sag, bx, bz, tr) {
 for (let i = 0; i <= CABLE_SEGMENTS; i++) {
  const t = i / CABLE_SEGMENTS, ar = Math.sin(t * Math.PI), n = tether.nodes[i];
  n.x = lerp(a.x, b.x, t) + ar * bx; n.y = lerp(a.y, b.y, t) - ar * sag; n.z = lerp(a.z, b.z, t) + ar * bz; n.tensionRatio = tr * (1 - t * 0.12);
 }
 tether.droguePos = { ...b };
 tether.hitchPullDir = norm3(sub3(tether.nodes[1], tether.nodes[0]), { x: -0.6, y: -0.2, z: -0.7 });
}
function setAnchored(tether, h, c, d, idx, tr) {
 for (let i = 0; i <= idx; i++) {
  const t = i / idx, n = tether.nodes[i];
  n.x = lerp(h.x, c.x, t); n.y = lerp(h.y, c.y, t) - Math.sin(t * Math.PI) * 1.8; n.z = lerp(h.z, c.z, t); n.tensionRatio = tr;
 }
 const rem = Math.max(1, CABLE_SEGMENTS - idx);
 for (let i = idx; i <= CABLE_SEGMENTS; i++) {
  const t = (i - idx) / rem, ar = Math.sin(t * Math.PI), n = tether.nodes[i];
  n.x = lerp(c.x, d.x, t) + ar * 3; n.y = lerp(c.y, d.y, t) - ar * 2.2; n.z = lerp(c.z, d.z, t) - ar * 2.2; n.tensionRatio = Math.min(1, tr * 0.72 + 0.12);
 }
 Object.assign(tether.anchor, { active: true, nodeIndex: idx, collarPos: { ...c } });
 tether.droguePos = { ...d };
 tether.hitchPullDir = norm3(sub3(c, h), { x: 0.9, y: -0.1, z: 0.2 });
}
function mkTrail(p0, p1, p2, tr) {
 const out = [];
 for (let i = 0; i <= 30; i++) {
  const t = i / 30, u = 1 - t;
  out.push({ x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y, z: u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z, tensionRatio: tr * (0.48 + 0.52 * t) });
 }
 return out;
}
function mkCam(pos, target, fovDeg, bankTilt, w, h) {
 return buildCameraBasis({ pos, target, fovDeg, near: 1.5, modeIndex: 0, pullback: 0, bankTilt }, w, h);
}
export function buildDeterministicShot(shotName, width, height) {
 if (shotName === 'cover') {
  const rigSpec = buildRigSpec({ airframe: 0, winch: 0, drogue: 2, wind: 0, course: 0 }), sim = createSimulation(rigSpec);
  sim.timeSec = 24.8; sim.pylons.pylons[0].cleared = true; sim.pylons.activeIndex = 1;
  Object.assign(sim.score, { pylonScore: 760, whipBonus: 940, snapControl: 980 });
  Object.assign(sim.plane, { pos: { x: 10, y: 120, z: -272 }, yaw: -0.26, pitch: 0.08, roll: 0.74, airspeedMs: 68, vel: { x: -17.4, y: 5.4, z: 65.5 }, throttle: 0.88, gLoad: 2.8, cgMacRatio: 0.38, propAngle: 0.72 });
  sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
  const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe), dp = { x: -32, y: 112, z: -298 };
  Object.assign(sim.tether, { length: 43.5, reelRate: -12.4, tensionN: 9850, tensionRatio: 9850 / rigSpec.winch.snapLimitN, peakTensionN: 10600, isSlack: false, swayAngleRad: -0.62, resonanceLevel: 0.22, whipBoostMetric: 1.18, drogueSpinRad: 1.4 });
  Object.assign(sim.tether.gyro, { spinRpm: 4820, precessionMagN: 2450, precessionSteerNorm: 0.78, precessionDir: { x: -0.45, y: 0.84, z: 0.28 }, planeResistance: 0.68 });
  setCable(sim.tether, hitchPos, dp, 4.2, -3.5, -2.5, sim.tether.tensionRatio);
  sim.tether.trail = mkTrail({ x: -46, y: 118, z: -268 }, { x: -48, y: 115, z: -288 }, dp, sim.tether.tensionRatio);
  return { sim, cam: mkCam({ x: -20, y: 126, z: -344 }, { x: 2, y: 66, z: 165 }, 62, 0.11, width, height), uiMode: 'cover' };
 }
 if (shotName === 'course') {
  const rigSpec = buildRigSpec({ airframe: 2, winch: 1, drogue: 5, wind: 0, course: 0 }), sim = createSimulation(rigSpec);
  sim.timeSec = 36.4; sim.pylons.pylons[0].cleared = true; sim.pylons.activeIndex = 1; sim.pylons.pivotsCompleted = 1;
  Object.assign(sim.score, { pylonScore: 1120, whipBonus: 1380, snapControl: 940 });
  Object.assign(sim.plane, { pos: { x: 46, y: 124, z: -170 }, yaw: -0.32, pitch: 0.08, roll: 0.82, airspeedMs: 74, vel: { x: -23, y: 5.8, z: 70 }, throttle: 0.92, gLoad: 3.6, cgMacRatio: 0.41, propAngle: 2.1 });
  sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
  const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe), p2 = sim.pylons.pylons[1], dp = { x: 94, y: 114, z: -178 };
  Object.assign(sim.tether, { length: 56, reelRate: -8.5, tensionN: 18900, tensionRatio: 18900 / rigSpec.winch.snapLimitN, peakTensionN: 19400, isSlack: false, swayAngleRad: 0.72, resonanceLevel: 0.34, whipBoostMetric: 1.38, drogueSpinRad: 2.8 });
  Object.assign(sim.tether.gyro, { spinRpm: 6140, precessionMagN: 3420, precessionSteerNorm: -0.88, precessionDir: { x: 0.36, y: 0.88, z: -0.28 }, planeResistance: 0.84 });
  sim.tether.anchor.pylonIndex = 1; sim.tether.anchor.holdSec = 1.4; sim.warnings.anchor = sim.warnings.overload = true;
  setAnchored(sim.tether, hitchPos, p2.collarPos, dp, 9, sim.tether.tensionRatio);
  sim.tether.trail = mkTrail({ x: 70, y: 119, z: -152 }, { x: 74, y: 116, z: -172 }, dp, sim.tether.tensionRatio);
  return { sim, cam: mkCam({ x: 74, y: 132, z: -244 }, { x: 18, y: 60, z: 240 }, 63, 0.12, width, height), uiMode: 'course' };
 }
 if (shotName === 'menu') {
  const rigSpec = buildRigSpec({ airframe: 1, winch: 2, drogue: 2, wind: 1, course: 0 }), sim = createSimulation(rigSpec);
  sim.timeSec = 18.2;
  Object.assign(sim.plane, { pos: { x: 10, y: 120, z: -248 }, yaw: -0.24, pitch: 0.06, roll: 0.56, airspeedMs: 64, throttle: 0.80, cgMacRatio: 0.34 });
  sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
  const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe), dp = { x: 2, y: 112, z: -282 };
  Object.assign(sim.tether, { length: 36, tensionN: 11200, tensionRatio: 11200 / rigSpec.winch.snapLimitN, swayAngleRad: 0.42 });
  Object.assign(sim.tether.gyro, { spinRpm: 5120, precessionMagN: 2100, precessionSteerNorm: 0.65, precessionDir: { x: 0.4, y: 0.85, z: 0.2 } });
  setCable(sim.tether, hitchPos, dp, 4.0, 2.0, -1.2, sim.tether.tensionRatio);
  sim.tether.trail = mkTrail({ x: -6, y: 116, z: -256 }, { x: 0, y: 114, z: -270 }, dp, sim.tether.tensionRatio);
  return { sim, cam: mkCam({ x: -12, y: 128, z: -332 }, { x: -135, y: 74, z: 140 }, 62, 0.06, width, height), uiMode: 'menu' };
 }
 const rigSpec = buildRigSpec({ airframe: 0, winch: 0, drogue: 0, wind: 0, course: 0 }), sim = createSimulation(rigSpec);
 sim.timeSec = 68.4;
 for (const py of sim.pylons.pylons) { py.cleared = py.pivotUsed = true; }
 sim.pylons.activeIndex = sim.pylons.pylons.length; sim.pylons.allCleared = true; sim.pylons.pivotsCompleted = 4;
 Object.assign(sim.score, { pylonScore: 2640, whipBonus: 1890, snapControl: 920 });
 sim.tether.peakTensionN = 12400; sim.tether.snapCount = 1; finalizeSortieScore(sim, 1.8, 3.2); sim.status = 'landed';
 Object.assign(sim.plane, { pos: { x: 22, y: 86, z: -158 }, yaw: -0.22, pitch: -0.02, roll: -0.44, airspeedMs: 52, vel: { x: -11.2, y: -1.4, z: 50.8 }, throttle: 0.46, gLoad: 1.1, cgMacRatio: 0.35 });
 sim.plane.basis = eulerToBasis(sim.plane.yaw, sim.plane.pitch, sim.plane.roll);
 const { hitchPos } = computeHitchKinematics(sim.plane, rigSpec.airframe), dp = { x: 25, y: 80, z: -190 };
 Object.assign(sim.tether, { length: 34, tensionN: 7400, tensionRatio: 7400 / rigSpec.winch.snapLimitN, swayAngleRad: 0.34 });
 Object.assign(sim.tether.gyro, { spinRpm: 3920, precessionMagN: 1620, precessionSteerNorm: -0.52, precessionDir: { x: -0.35, y: 0.88, z: 0.22 } });
 setCable(sim.tether, hitchPos, dp, 3.6, 2.2, -1.0, sim.tether.tensionRatio);
 sim.tether.trail = mkTrail({ x: 18, y: 84, z: -168 }, { x: 27, y: 82, z: -180 }, dp, sim.tether.tensionRatio);
 return { sim, cam: mkCam({ x: -2, y: 94, z: -232 }, { x: 6, y: 36, z: 220 }, 62, -0.06, width, height), uiMode: 'results' };
}
