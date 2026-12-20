// Perspective projection and auto-framing chase camera solver.
import { SAFE_FRAME } from './physicsConstants.js';
import { add3, addScaled3, clamp, cross3, dot3, lerp, lerp3, norm3, sub3 } from './vec3.js';
export const CAMERA_MODES = ['CHASE', 'WIDE TETHER', 'WING SLING'];
export function createCameraState() {
 return {
  pos: { x: 0, y: 120, z: -260 }, target: { x: 0, y: 90, z: 0 },
  right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, forward: { x: 0, y: 0, z: 1 },
  fovDeg: 62, focal: 780, width: 1280, height: 800, near: 1.5, modeIndex: 0, pullback: 0, bankTilt: 0,
 };
}
export function buildCameraBasis(cam, width, height) {
 cam.width = width; cam.height = height;
 const forward = norm3(sub3(cam.target, cam.pos), { x: 0, y: 0, z: 1 });
 const right = norm3(cross3({ x: Math.sin(cam.bankTilt) * 0.32, y: Math.cos(cam.bankTilt), z: 0 }, forward), { x: 1, y: 0, z: 0 });
 cam.forward = forward; cam.right = right; cam.up = norm3(cross3(forward, right), { x: 0, y: 1, z: 0 });
 cam.focal = (height * 0.5) / Math.tan(((cam.fovDeg * Math.PI) / 180) * 0.5);
 return cam;
}
export function projectPoint(cam, p) {
 const dx = p.x - cam.pos.x, dy = p.y - cam.pos.y, dz = p.z - cam.pos.z;
 const cz = dx * cam.forward.x + dy * cam.forward.y + dz * cam.forward.z;
 if (cz <= cam.near) return { visible: false, sx: 0, sy: 0, cz, scale: 0 };
 const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z;
 const cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z;
 const scale = cam.focal / cz;
 return { visible: true, sx: cam.width * 0.5 + cx * scale, sy: cam.height * 0.44 - cy * scale, cz, scale, cx, cy };
}
export function projectWorldSegmentClipped(cam, a, b) {
 const za = (a.x - cam.pos.x) * cam.forward.x + (a.y - cam.pos.y) * cam.forward.y + (a.z - cam.pos.z) * cam.forward.z;
 const zb = (b.x - cam.pos.x) * cam.forward.x + (b.y - cam.pos.y) * cam.forward.y + (b.z - cam.pos.z) * cam.forward.z;
 if (za <= cam.near && zb <= cam.near) return null;
 let pa = a, pb = b;
 if (za <= cam.near) pa = lerp3(a, b, clamp((cam.near + 0.05 - za) / (zb - za), 0, 1));
 else if (zb <= cam.near) pb = lerp3(b, a, clamp((cam.near + 0.05 - zb) / (za - zb), 0, 1));
 const sa = projectPoint(cam, pa), sb = projectPoint(cam, pb);
 return sa.visible && sb.visible ? { a: sa, b: sb } : null;
}
export function updateAutoFramingCamera(cam, sim, dt, width, height, snapImmediate = false) {
 const { plane } = sim, drogue = sim.tether.droguePos, nodes = sim.tether.nodes;
 const fwd = plane.basis.forward, right = plane.basis.right, mode = CAMERA_MODES[cam.modeIndex % CAMERA_MODES.length];
 const baseBack = mode === 'WIDE TETHER' ? 38 : mode === 'WING SLING' ? 24 : 29;
 const baseUp = mode === 'WIDE TETHER' ? 15 : mode === 'WING SLING' ? 10 : 12.5;
 const sideOff = mode === 'WING SLING' ? 9 * Math.sign(plane.roll || 1) : 0;
 const cableLen = sim.tether.length;
 const rigCenter = lerp3(plane.pos, drogue, clamp(0.22 + cableLen * 0.002, 0.2, 0.34));
 const arcOff = clamp(-dot3(sub3(drogue, plane.pos), right) * 0.15 + sideOff, -15, 15);
 const hFwd = norm3({ x: fwd.x, y: fwd.y * 0.35, z: fwd.z }, { x: 0, y: 0, z: 1 });
 const hRight = norm3({ x: right.x, y: 0, z: right.z }, { x: 1, y: 0, z: 0 });
 const desiredPos = add3(addScaled3(rigCenter, hFwd, -(baseBack + cableLen * 0.56 + cam.pullback)), addScaled3({ x: 0, y: baseUp + cableLen * 0.12, z: 0 }, hRight, arcOff));
 const gCam = sim.sampleTerrain(desiredPos.x, desiredPos.z).height;
 if (desiredPos.y < gCam + 10) desiredPos.y = gCam + 10;
 const desiredTarget = add3(addScaled3(plane.pos, hFwd, 36), { x: (drogue.x - plane.pos.x) * 0.18, y: -3.5 + (drogue.y - plane.pos.y) * 0.14, z: (drogue.z - plane.pos.z) * 0.18 });
 const sm = snapImmediate ? 1 : 1 - Math.exp(-dt * 6.5);
 cam.pos = lerp3(cam.pos, desiredPos, sm);
 cam.target = lerp3(cam.target, desiredTarget, sm);
 cam.bankTilt = lerp(cam.bankTilt, clamp(plane.roll * 0.18, -0.25, 0.25), sm);
 cam.fovDeg = mode === 'WIDE TETHER' ? 68 : 62;
 buildCameraBasis(cam, width, height);
 const pts = [plane.pos, addScaled3(plane.pos, right, 13.5), addScaled3(plane.pos, right, -13.5), drogue, nodes[Math.floor(nodes.length * 0.35)], nodes[Math.floor(nodes.length * 0.7)]];
 let extraBack = 0;
 for (let pass = 0; pass < 5; pass++) {
  let oob = false;
  for (const pt of pts) {
   if (!pt) continue;
   const pr = projectPoint(cam, pt);
   if (!pr.visible || pr.cz < 10 || pr.sx < width * SAFE_FRAME.left || pr.sx > width * SAFE_FRAME.right || pr.sy < height * SAFE_FRAME.top || pr.sy > height * SAFE_FRAME.bottom) { oob = true; break; }
  }
  if (!oob) break;
  extraBack += 9;
  cam.pos = addScaled3(cam.pos, cam.forward, -9);
  cam.pos.y += 2.0;
  const g = sim.sampleTerrain(cam.pos.x, cam.pos.z).height;
  if (cam.pos.y < g + 8) cam.pos.y = g + 8;
  buildCameraBasis(cam, width, height);
 }
 cam.pullback = snapImmediate ? extraBack : lerp(cam.pullback, extraBack, 0.25);
 return cam;
}
