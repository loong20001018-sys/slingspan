// Perspective projection and auto-framing chase camera solver keeping aircraft + cable + drogue in SAFE_FRAME.
import { SAFE_FRAME } from './physicsConstants.js';
import { add3, addScaled3, clamp, cross3, dot3, lerp, lerp3, norm3, sub3 } from './vec3.js';
export const CAMERA_MODES = ['CHASE', 'WIDE TETHER', 'WING SLING'];
export function createCameraState() {
 return { pos: { x: 0, y: 120, z: -260 }, target: { x: 0, y: 90, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, forward: { x: 0, y: 0, z: 1 }, fovDeg: 62, focal: 780, width: 1280, height: 800, near: 1.5, modeIndex: 0, pullback: 0, bankTilt: 0 };
}
export function buildCameraBasis(cam, w, h) {
 cam.width = w; cam.height = h;
 const f = norm3(sub3(cam.target, cam.pos), { x: 0, y: 0, z: 1 });
 const r = norm3(cross3({ x: Math.sin(cam.bankTilt) * 0.32, y: Math.cos(cam.bankTilt), z: 0 }, f), { x: 1, y: 0, z: 0 });
 cam.forward = f; cam.right = r; cam.up = norm3(cross3(f, r), { x: 0, y: 1, z: 0 });
 cam.focal = (h * 0.5) / Math.tan(((cam.fovDeg * Math.PI) / 180) * 0.5);
 return cam;
}
export function projectPoint(cam, p) {
 const dx = p.x - cam.pos.x, dy = p.y - cam.pos.y, dz = p.z - cam.pos.z;
 const cz = dx * cam.forward.x + dy * cam.forward.y + dz * cam.forward.z;
 if (cz <= cam.near) return { visible: false, sx: 0, sy: 0, cz, scale: 0 };
 const cx = dx * cam.right.x + dy * cam.right.y + dz * cam.right.z, cy = dx * cam.up.x + dy * cam.up.y + dz * cam.up.z, sc = cam.focal / cz;
 return { visible: true, sx: cam.width * 0.5 + cx * sc, sy: cam.height * 0.44 - cy * sc, cz, scale: sc, cx, cy };
}
export function projectWorldSegmentClipped(cam, a, b) {
 const za = (a.x - cam.pos.x) * cam.forward.x + (a.y - cam.pos.y) * cam.forward.y + (a.z - cam.pos.z) * cam.forward.z;
 const zb = (b.x - cam.pos.x) * cam.forward.x + (b.y - cam.pos.y) * cam.forward.y + (b.z - cam.pos.z) * cam.forward.z;
 if (za <= cam.near && zb <= cam.near) return null;
 const pa = za <= cam.near ? lerp3(a, b, clamp((cam.near + 0.05 - za) / (zb - za), 0, 1)) : a;
 const pb = zb <= cam.near ? lerp3(b, a, clamp((cam.near + 0.05 - zb) / (za - zb), 0, 1)) : b;
 const sa = projectPoint(cam, pa), sb = projectPoint(cam, pb);
 return sa.visible && sb.visible ? { a: sa, b: sb } : null;
}
export function updateAutoFramingCamera(cam, sim, dt, w, h, snap = false) {
 const { plane } = sim, dr = sim.tether.droguePos, nodes = sim.tether.nodes, fwd = plane.basis.forward, rt = plane.basis.right;
 const mode = CAMERA_MODES[cam.modeIndex % CAMERA_MODES.length], len = sim.tether.length;
 const bBack = mode === 'WIDE TETHER' ? 38 : mode === 'WING SLING' ? 24 : 29, bUp = mode === 'WIDE TETHER' ? 13 : mode === 'WING SLING' ? 8.5 : 10;
 const sOff = mode === 'WING SLING' ? 9 * Math.sign(plane.roll || 1) : 0;
 const rc = lerp3(plane.pos, dr, clamp(0.22 + len * 0.002, 0.2, 0.34));
 const arcOff = clamp(-dot3(sub3(dr, plane.pos), rt) * 0.15 + sOff, -15, 15);
 const hF = norm3({ x: fwd.x, y: fwd.y * 0.35, z: fwd.z }, { x: 0, y: 0, z: 1 }), hR = norm3({ x: rt.x, y: 0, z: rt.z }, { x: 1, y: 0, z: 0 });
 const dPos = add3(addScaled3(rc, hF, -(bBack + len * 0.56 + cam.pullback)), addScaled3({ x: 0, y: bUp + len * 0.11, z: 0 }, hR, arcOff));
 const gC = sim.sampleTerrain(dPos.x, dPos.z).height; if (dPos.y < gC + 10) dPos.y = gC + 10;
 const dTgt = add3(addScaled3(plane.pos, hF, 38), { x: (dr.x - plane.pos.x) * 0.18, y: -4 + (dr.y - plane.pos.y) * 0.14, z: (dr.z - plane.pos.z) * 0.18 });
 const sm = snap ? 1 : 1 - Math.exp(-dt * 6.5);
 cam.pos = lerp3(cam.pos, dPos, sm); cam.target = lerp3(cam.target, dTgt, sm);
 cam.bankTilt = lerp(cam.bankTilt, clamp(plane.roll * 0.16, -0.22, 0.22), sm); cam.fovDeg = mode === 'WIDE TETHER' ? 68 : 62;
 buildCameraBasis(cam, w, h);
 const pts = [plane.pos, addScaled3(plane.pos, rt, 14), addScaled3(plane.pos, rt, -14), dr, nodes[Math.floor(nodes.length * 0.35)], nodes[Math.floor(nodes.length * 0.7)]];
 let ex = 0;
 for (let pass = 0; pass < 5; pass++) {
  let oob = false;
  for (const pt of pts) {
   if (!pt) continue; const pr = projectPoint(cam, pt);
   if (!pr.visible || pr.cz < 10 || pr.sx < w * SAFE_FRAME.left || pr.sx > w * SAFE_FRAME.right || pr.sy < h * SAFE_FRAME.top || pr.sy > h * SAFE_FRAME.bottom) { oob = true; break; }
  }
  if (!oob) break;
  ex += 9; cam.pos = addScaled3(cam.pos, cam.forward, -9); cam.pos.y += 1.8;
  const g = sim.sampleTerrain(cam.pos.x, cam.pos.z).height; if (cam.pos.y < g + 8) cam.pos.y = g + 8;
  buildCameraBasis(cam, w, h);
 }
 cam.pullback = snap ? ex : lerp(cam.pullback, ex, 0.25);
 return cam;
}
