// Master fixed-timestep sub-stepped coupled flight simulator for SLINGSPAN.
import { computeHitchKinematics, createPlaneState, stepAirframeSubstep } from './airframePhysics.js';
import { RUNWAY_CENTER_X, RUNWAY_ELEVATION, RUNWAY_END_Z, RUNWAY_HALF_WIDTH, RUNWAY_START_Z, SIM_SUBSTEPS } from './physicsConstants.js';
import { createPylonField, detectPylonCatch, updatePylonGates } from './pylonField.js';
import { sampleTerrain, setTerrainProfile } from './terrainHeight.js';
import { attachTetherAnchor, createTetherState, releaseTetherAnchor, stepTetherSubstep } from './tetherSolver.js';
import { clamp } from './vec3.js';
import { sampleWindField } from './windField.js';
export function createSimulation(rigSpec) {
 setTerrainProfile(rigSpec.course.terrain);
 const plane = createPlaneState(rigSpec, { x: 0, y: 122, z: -640 }, 0);
 const { hitchPos } = computeHitchKinematics(plane, rigSpec.airframe);
 const tether = createTetherState(rigSpec, hitchPos, plane.basis.forward, plane.vel);
 return {
  rigSpec, plane, tether, pylons: createPylonField(rigSpec.course), timeSec: 0, status: 'flying', crashReason: '',
  sampleTerrain: (x, z) => sampleTerrain(x, z, rigSpec.course.terrain),
  sampleWind: (x, y, z, t) => sampleWindField(rigSpec.wind, x, y, z, t),
  score: { whipBonus: 0, snapControl: 1000, pylonScore: 0, landingBonus: 0, landingGrade: 'CLEAN', timeBonus: 0, total: 0, smoothTouchdownMs: 0 },
  events: { snap: null, anchorLatched: false, anchorReleased: false, gateCleared: null, crashed: false, landed: false, reeling: false },
  warnings: { stall: false, resonance: false, overload: false, slack: false, anchor: false, terrain: false },
 };
}
export function stepSimulation(sim, ctrl, dt) {
 sim.events.snap = sim.events.gateCleared = null;
 sim.events.anchorLatched = sim.events.anchorReleased = sim.events.crashed = sim.events.landed = false;
 sim.events.reeling = Math.abs(ctrl.reel) > 0.05;
 if (sim.status !== 'flying') return sim;
 const cDt = clamp(dt, 1 / 240, 1 / 20), subDt = cDt / SIM_SUBSTEPS;
 if (ctrl.releaseAnchor && sim.tether.anchor.active && releaseTetherAnchor(sim.tether, true)) {
  sim.events.anchorReleased = true;
  const fl = clamp(sim.tether.tensionRatio * 9.5, 2.5, 10.5);
  sim.plane.vel.x += sim.plane.basis.forward.x * fl; sim.plane.vel.y += Math.max(0, sim.plane.basis.forward.y) * fl * 0.5; sim.plane.vel.z += sim.plane.basis.forward.z * fl;
  sim.score.whipBonus += Math.round(fl * 24);
 }
 let over = false;
 for (let s = 0; s < SIM_SUBSTEPS; s++) {
  sim.timeSec += subDt;
  const wP = sampleWindField(sim.rigSpec.wind, sim.plane.pos.x, sim.plane.pos.y, sim.plane.pos.z, sim.timeSec);
  const { hitchPos, hitchVel } = stepAirframeSubstep(sim.plane, sim.rigSpec, sim.tether, ctrl, wP, subDt);
  const res = stepTetherSubstep(sim.tether, sim.rigSpec, sim.plane, hitchPos, hitchVel, sim.sampleWind, sim.sampleTerrain, ctrl.reel, sim.timeSec, subDt);
  if (res.snapEvent) { sim.events.snap = res.snapEvent; sim.score.snapControl = Math.max(200, sim.score.snapControl - Math.round(res.snapEvent.ratio * 95)); }
  if (res.overloadReleased) sim.events.anchorReleased = true;
  if (res.isOverload) over = true;
  const caught = detectPylonCatch(sim.pylons, sim.tether, sim.tether.anchor.cooldownSec);
  if (caught) { attachTetherAnchor(sim.tether, caught); sim.events.anchorLatched = true; }
 }
 updatePylonGates(sim.pylons, sim.plane, sim.tether, cDt, (ci) => { sim.events.gateCleared = ci; sim.score.pylonScore += ci.whipBonus; sim.score.whipBonus += Math.round(ci.whipBonus * 0.45); });
 if (!sim.tether.isSlack && Math.abs(sim.plane.roll) > 0.55 && sim.tether.tensionRatio > 0.35) {
  sim.score.whipBonus += Math.round(cDt * 38 * sim.tether.tensionRatio * (1 + sim.tether.whipBoostMetric));
 }
 const ter = sim.sampleTerrain(sim.plane.pos.x, sim.plane.pos.z), agl = sim.plane.pos.y - ter.height;
 Object.assign(sim.warnings, { stall: sim.plane.isStalling, resonance: sim.tether.resonanceLevel > 0.52, overload: over, slack: sim.tether.isSlack, anchor: sim.tether.anchor.active, terrain: agl < 18 && !ter.onRunway });
 const overRwy = Math.abs(sim.plane.pos.x - RUNWAY_CENTER_X) <= RUNWAY_HALF_WIDTH + 6 && sim.plane.pos.z >= RUNWAY_START_Z - 18 && sim.plane.pos.z <= RUNWAY_END_Z + 18;
 if (overRwy && sim.plane.pos.y <= RUNWAY_ELEVATION + 3.2) {
  const sink = -sim.plane.vel.y, bDeg = Math.abs((sim.plane.roll * 180) / Math.PI);
  if (sim.pylons.allCleared && sink < 14 && bDeg < 34) {
   sim.plane.pos.y = RUNWAY_ELEVATION + 2.2; sim.plane.onGround = true; sim.status = 'landed'; sim.events.landed = true; finalizeSortieScore(sim, sink, bDeg);
  } else if (!sim.pylons.allCleared && sink < 12 && bDeg < 28) {
   sim.plane.pos.y = RUNWAY_ELEVATION + 3.4; sim.plane.vel.y = Math.max(4.5, -sim.plane.vel.y * 0.35); sim.plane.pitch = Math.max(sim.plane.pitch, 0.08);
  } else { sim.status = 'crashed'; sim.crashReason = bDeg >= 34 ? 'WINGTIP STRIKE ON RUNWAY' : 'HARD TOUCHDOWN IMPACT'; sim.events.crashed = true; }
 } else if (agl <= 2.4) { sim.status = 'crashed'; sim.crashReason = ter.isWater ? 'WATER IMPACT IN CANYON RIVER' : 'TERRAIN IMPACT'; sim.events.crashed = true; }
 for (const p of sim.pylons.pylons) {
  if (Math.hypot(sim.plane.pos.x - p.x, sim.plane.pos.z - p.z) < 6.2 && sim.plane.pos.y < p.collarPos.y + 4) { sim.status = 'crashed'; sim.crashReason = `PYLON MAST COLLISION (${p.label})`; sim.events.crashed = true; break; }
 }
 return sim;
}
export function finalizeSortieScore(sim, sink = 2.4, bankDeg = 4) {
 const q = clamp(1 - sink / 12 - bankDeg / 45, 0.25, 1);
 sim.score.timeBonus = Math.max(250, Math.round(1400 + (sim.rigSpec.parTimeSec - sim.timeSec) * 26));
 sim.score.landingBonus = Math.round(350 + q * 850);
 sim.score.landingGrade = q > 0.82 ? 'GREASER' : q > 0.62 ? 'SOLID' : 'FIRM';
 sim.score.smoothTouchdownMs = Math.max(0.4, sink);
 sim.score.total = sim.score.timeBonus + sim.score.whipBonus + sim.score.pylonScore + sim.score.snapControl + sim.score.landingBonus;
}
