// Pure 3D vector and aircraft-basis math utilities (+X East, +Y Up, +Z North).
export const vec3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const clone3 = (a) => ({ x: a.x, y: a.y, z: a.z });
export const set3 = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
export const add3 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub3 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale3 = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const addScaled3 = (a, b, s) => ({ x: a.x + b.x * s, y: a.y + b.y * s, z: a.z + b.z * s });
export const dot3 = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross3 = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const lenSq3 = (a) => a.x * a.x + a.y * a.y + a.z * a.z;
export const len3 = (a) => Math.hypot(a.x, a.y, a.z);
export const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
export const clamp = (v, lo, hi) => (!Number.isFinite(v) ? lo : v < lo ? lo : v > hi ? hi : v);
export function norm3(a, fallback = { x: 0, y: 0, z: 1 }) {
 const l = Math.hypot(a.x, a.y, a.z);
 return l < 1e-8 || !Number.isFinite(l) ? { ...fallback } : { x: a.x / l, y: a.y / l, z: a.z / l };
}
export function clampLen3(v, maxLen) {
 const l = Math.hypot(v.x, v.y, v.z);
 if (!Number.isFinite(l)) return { x: 0, y: 0, z: 0 };
 if (l <= maxLen || l < 1e-8) return { x: v.x, y: v.y, z: v.z };
 const s = maxLen / l;
 return { x: v.x * s, y: v.y * s, z: v.z * s };
}
export function smoothstep(e0, e1, x) {
 const t = clamp((x - e0) / (e1 - e0), 0, 1);
 return t * t * (3 - 2 * t);
}
export function wrapAngle(rad) {
 let a = rad % (Math.PI * 2);
 if (a > Math.PI) a -= Math.PI * 2;
 if (a < -Math.PI) a += Math.PI * 2;
 return a;
}
export function eulerToBasis(yaw, pitch, roll) {
 const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), sr = Math.sin(roll), cr = Math.cos(roll);
 const forward = { x: sy * cp, y: sp, z: cy * cp };
 const right0 = { x: cy, y: 0, z: -sy };
 const up0 = { x: -sy * sp, y: cp, z: -cy * sp };
 return {
  forward,
  right: { x: right0.x * cr - up0.x * sr, y: right0.y * cr - up0.y * sr, z: right0.z * cr - up0.z * sr },
  up: { x: up0.x * cr + right0.x * sr, y: up0.y * cr + right0.y * sr, z: up0.z * cr + right0.z * sr },
 };
}
export function localToWorld(o, b, lx, ly, lz) {
 return {
  x: o.x + b.right.x * lx + b.up.x * ly + b.forward.x * lz,
  y: o.y + b.right.y * lx + b.up.y * ly + b.forward.y * lz,
  z: o.z + b.right.z * lx + b.up.z * ly + b.forward.z * lz,
 };
}
export function projectPointOnSegment(p, a, b) {
 const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
 const abSq = abx * abx + aby * aby + abz * abz;
 if (abSq < 1e-8) return { point: clone3(a), t: 0, dist: dist3(p, a) };
 const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / abSq, 0, 1);
 const point = { x: a.x + abx * t, y: a.y + aby * t, z: a.z + abz * t };
 return { point, t, dist: dist3(p, point) };
}
