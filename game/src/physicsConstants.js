// Core physical constants, solver limits, and shared visual thresholds for SLINGSPAN.
export const GRAVITY = 9.81;
export const AIR_DENSITY = 1.225;
export const SIM_FIXED_DT = 1 / 60;
export const SIM_SUBSTEPS = 6;
export const CABLE_SEGMENTS = 14;
export const MAX_SNAP_IMPULSE_NS = 14500;
export const MAX_NODE_SPEED = 240;
export const MAX_PLANE_SPEED = 145;
export const MIN_PLANE_SPEED = 18;
export const MAX_TENSION_KN = 32;
export const TENSION_SLACK_RATIO = 0.12;
export const TENSION_LOADED_RATIO = 0.52;
export const TENSION_OVERLOAD_RATIO = 0.80;
export const WATER_LEVEL = 0;
export const RUNWAY_ELEVATION = 14;
export const RUNWAY_CENTER_X = 0;
export const RUNWAY_START_Z = 100;
export const RUNWAY_END_Z = 720;
export const RUNWAY_HALF_WIDTH = 24;
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;
export const SAFE_FRAME = { left: 0.08, right: 0.92, top: 0.14, bottom: 0.76 };
export const TENSION_COLORS = { slack: '#38e8ff', loaded: '#ffae2b', overload: '#ff2d46' };
export function tensionRatioToColor(ratio) {
 if (ratio <= TENSION_SLACK_RATIO) return TENSION_COLORS.slack;
 if (ratio < TENSION_LOADED_RATIO) return mixHex(TENSION_COLORS.slack, TENSION_COLORS.loaded, (ratio - TENSION_SLACK_RATIO) / (TENSION_LOADED_RATIO - TENSION_SLACK_RATIO));
 if (ratio < TENSION_OVERLOAD_RATIO) return mixHex(TENSION_COLORS.loaded, TENSION_COLORS.overload, (ratio - TENSION_LOADED_RATIO) / (TENSION_OVERLOAD_RATIO - TENSION_LOADED_RATIO));
 return TENSION_COLORS.overload;
}
export function mixHex(hexA, hexB, t) {
 const c = Math.max(0, Math.min(1, t));
 const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
 const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * c);
 const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * c);
 const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * c);
 return `rgb(${r},${g},${bl})`;
}
