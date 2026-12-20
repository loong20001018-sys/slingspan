// Sky-pylon slingshot-chain course layout, anchor-collar catch detection, and orbital gate scoring.
import { sampleTerrain } from './terrainHeight.js';
import { clamp, dist3, projectPointOnSegment, wrapAngle } from './vec3.js';
const PYLON_LAYOUTS = {
 'valley-chain': [
  { id: 1, label: 'P1 WEST GATE', x: -112, z: -380, crownY: 112, catchRadius: 21, gateRadius: 68 },
  { id: 2, label: 'P2 SLING CROWN', x: 116, z: -145, crownY: 116, catchRadius: 22, gateRadius: 70 },
  { id: 3, label: 'P3 RIVER FLANK', x: -162, z: 165, crownY: 122, catchRadius: 22, gateRadius: 72 },
  { id: 4, label: 'P4 EAST RIDGE', x: 166, z: 455, crownY: 128, catchRadius: 22, gateRadius: 72 },
  { id: 5, label: 'P5 NORTH PIVOT', x: -18, z: 855, crownY: 134, catchRadius: 24, gateRadius: 78 },
 ],
 'canyon-slingshot': [
  { id: 1, label: 'P1 SHEAR SPIRE', x: -128, z: -360, crownY: 120, catchRadius: 20, gateRadius: 64 },
  { id: 2, label: 'P2 CROSSWIND', x: 124, z: -135, crownY: 122, catchRadius: 21, gateRadius: 66 },
  { id: 3, label: 'P3 GORGE POST', x: -180, z: 185, crownY: 132, catchRadius: 21, gateRadius: 68 },
  { id: 4, label: 'P4 CREST TOWER', x: 178, z: 470, crownY: 138, catchRadius: 21, gateRadius: 68 },
  { id: 5, label: 'P5 APEX HOOK', x: 16, z: 870, crownY: 142, catchRadius: 23, gateRadius: 74 },
 ],
};
export function createPylonField(layoutId) {
 const specs = PYLON_LAYOUTS[layoutId] || PYLON_LAYOUTS['valley-chain'];
 const pylons = specs.map((p) => {
  const baseY = sampleTerrain(p.x, p.z).height;
  return {
   ...p, baseY,
   collarPos: { x: p.x, y: Math.max(p.crownY, baseY + 58), z: p.z },
   cleared: false, pivotUsed: false, orbitRadAccum: 0, lastPlaneAngle: null, flashTimer: 0,
  };
 });
 return { layoutId, pylons, activeIndex: 0, allCleared: false, pivotsCompleted: 0, lastClearBanner: '', lastClearTimer: 0 };
}
export function getActivePylon(field) {
 return field.allCleared || field.activeIndex >= field.pylons.length ? null : field.pylons[field.activeIndex];
}
export function detectPylonCatch(field, tether, cooldownSec) {
 if (tether.anchor.active || cooldownSec > 0) return null;
 const nodes = tether.nodes;
 for (let pIdx = 0; pIdx < field.pylons.length; pIdx++) {
  const pylon = field.pylons[pIdx], collar = pylon.collarPos;
  for (let i = 1; i < nodes.length - 1; i++) {
   const hit = projectPointOnSegment(collar, nodes[i], nodes[i + 1]);
   if (hit.dist <= pylon.catchRadius) {
    return { pylonIndex: pIdx, pylon, nodeIndex: clamp(Math.round(i + hit.t), 2, nodes.length - 3), collarPos: { ...collar } };
   }
  }
 }
 return null;
}
export function updatePylonGates(field, plane, tether, dt, onGateCleared) {
 if (field.lastClearTimer > 0) field.lastClearTimer = Math.max(0, field.lastClearTimer - dt);
 for (const p of field.pylons) if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);
 if (field.allCleared) return;
 const active = field.pylons[field.activeIndex];
 const dx = plane.pos.x - active.collarPos.x, dz = plane.pos.z - active.collarPos.z;
 const horizDist = Math.hypot(dx, dz), altDiff = Math.abs(plane.pos.y - active.collarPos.y);
 const isAnchoredHere = tether.anchor.active && tether.anchor.pylonIndex === field.activeIndex;
 const angle = Math.atan2(dx, dz);
 if (horizDist <= active.gateRadius * 1.45 || isAnchoredHere) {
  if (active.lastPlaneAngle !== null) active.orbitRadAccum += Math.abs(wrapAngle(angle - active.lastPlaneAngle));
  active.lastPlaneAngle = angle;
  if (isAnchoredHere) active.pivotUsed = true;
 } else {
  active.lastPlaneAngle = null;
 }
 const anchoredClear = active.pivotUsed && active.orbitRadAccum >= 0.85;
 const closePassClear = horizDist <= active.gateRadius && altDiff <= 58 && dist3(plane.pos, active.collarPos) <= active.gateRadius + 16;
 if (anchoredClear || closePassClear) {
  active.cleared = true;
  active.flashTimer = 1.6;
  const usedPivot = active.pivotUsed || isAnchoredHere;
  if (usedPivot) field.pivotsCompleted += 1;
  const whipBonus = Math.round((usedPivot ? 450 : 200) + clamp(tether.tensionRatio, 0, 1.2) * 300 + clamp(tether.whipBoostMetric, 0, 1.5) * 280);
  field.activeIndex += 1;
  if (field.activeIndex >= field.pylons.length) {
   field.allCleared = true;
   field.lastClearBanner = `ALL PYLONS CLEARED · LAND ON RUNWAY (+${whipBonus})`;
  } else {
   field.lastClearBanner = `${active.label} ${usedPivot ? 'PIVOT SLINGSHOT' : 'WHIP PASS'} +${whipBonus}`;
  }
  field.lastClearTimer = 3.2;
  onGateCleared?.({ pylon: active, usedPivot, whipBonus });
 }
}
