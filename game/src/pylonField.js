// Course-driven sky-pylon slingshot chain: anchor-collar catch detection and orbital gate scoring.
import { sampleTerrain } from './terrainHeight.js';
import { clamp, dist3, projectPointOnSegment, wrapAngle } from './vec3.js';
export function createPylonField(course) {
 const pylons = course.pylons.map((p) => {
  const baseY = sampleTerrain(p.x, p.z, course.terrain).height;
  return { ...p, baseY, collarPos: { x: p.x, y: Math.max(p.crownY, baseY + 58), z: p.z }, cleared: false, pivotUsed: false, orbitRadAccum: 0, lastPlaneAngle: null, flashTimer: 0 };
 });
 return { courseId: course.id, courseName: course.name, pylons, activeIndex: 0, allCleared: false, pivotsCompleted: 0, lastClearBanner: '', lastClearTimer: 0 };
}
export const getActivePylon = (f) => (f.allCleared || f.activeIndex >= f.pylons.length ? null : f.pylons[f.activeIndex]);
export function detectPylonCatch(field, tether, cooldownSec) {
 if (tether.anchor.active || cooldownSec > 0) return null;
 const nodes = tether.nodes;
 for (let pi = 0; pi < field.pylons.length; pi++) {
  const py = field.pylons[pi], c = py.collarPos;
  for (let i = 1; i < nodes.length - 1; i++) {
   const h = projectPointOnSegment(c, nodes[i], nodes[i + 1]);
   if (h.dist <= py.catchRadius) return { pylonIndex: pi, pylon: py, nodeIndex: clamp(Math.round(i + h.t), 2, nodes.length - 3), collarPos: { ...c } };
  }
 }
 return null;
}
export function updatePylonGates(field, plane, tether, dt, onGateCleared) {
 if (field.lastClearTimer > 0) field.lastClearTimer = Math.max(0, field.lastClearTimer - dt);
 for (const p of field.pylons) if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);
 if (field.allCleared) return;
 const act = field.pylons[field.activeIndex], dx = plane.pos.x - act.collarPos.x, dz = plane.pos.z - act.collarPos.z;
 const hD = Math.hypot(dx, dz), aD = Math.abs(plane.pos.y - act.collarPos.y), ancHere = tether.anchor.active && tether.anchor.pylonIndex === field.activeIndex;
 const ang = Math.atan2(dx, dz);
 if (hD <= act.gateRadius * 1.45 || ancHere) {
  if (act.lastPlaneAngle !== null) act.orbitRadAccum += Math.abs(wrapAngle(ang - act.lastPlaneAngle));
  act.lastPlaneAngle = ang; if (ancHere) act.pivotUsed = true;
 } else act.lastPlaneAngle = null;
 if ((act.pivotUsed && act.orbitRadAccum >= 0.85) || (hD <= act.gateRadius && aD <= 58 && dist3(plane.pos, act.collarPos) <= act.gateRadius + 16)) {
  act.cleared = true; act.flashTimer = 1.6;
  const piv = act.pivotUsed || ancHere; if (piv) field.pivotsCompleted += 1;
  const wb = Math.round((piv ? 450 : 200) + clamp(tether.tensionRatio, 0, 1.2) * 300 + clamp(tether.whipBoostMetric, 0, 1.5) * 280 + clamp(tether.gyro.precessionMagN / 2200, 0, 1) * 140);
  field.activeIndex += 1;
  if (field.activeIndex >= field.pylons.length) { field.allCleared = true; field.lastClearBanner = `ALL PYLONS CLEARED · LAND ON RUNWAY (+${wb})`; }
  else field.lastClearBanner = `${act.label} ${piv ? 'PIVOT SLINGSHOT' : 'WHIP PASS'} +${wb}`;
  field.lastClearTimer = 3.2; onGateCleared?.({ pylon: act, usedPivot: piv, whipBonus: wb });
 }
}
